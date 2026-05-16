import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../database/prisma.service'
import { buildPublicUrl, normalizePublicBaseUrl } from '../../common/url.helper'

type GoodsTag = 'new' | 'hot' | 'promo' | 'regular'

type CatalogSection = {
  id: string
  name: string
  hint: string
  desc: string
  anchor: string
  goods: Array<{
    id: string
    name: string
    spec: string
    desc: string
    price: string
    badge: string
    cover: string
    coverUrl?: string
    tags: GoodsTag[]
    skuId?: string
  }>
}

@Injectable()
export class StoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private normalizeCoverUrl(raw?: string | null) {
    const value = (raw || '').trim()
    if (!value) {
      return ''
    }
    if (/^https?:\/\//i.test(value)) {
      return value
    }
    const publicBaseUrl = normalizePublicBaseUrl(this.configService.get<string>('PUBLIC_BASE_URL'))
    if (!publicBaseUrl) {
      return value.startsWith('/') ? value : `/${value.replace(/^\/+/, '')}`
    }
    return buildPublicUrl(publicBaseUrl, value)
  }

  private async ensureTestCatalog() {
    const existingCount = await this.prisma.products.count()
    if (existingCount > 0) {
      return
    }

    const category = await this.prisma.product_categories.upsert({
      where: {
        id: '11111111-1111-4111-8111-111111111111',
      },
      update: {
        name: '测试分类',
        status: 'enabled',
        sort_order: 1,
      },
      create: {
        id: '11111111-1111-4111-8111-111111111111',
        name: '测试分类',
        status: 'enabled',
        sort_order: 1,
      },
    })

    const product = await this.prisma.products.upsert({
      where: {
        id: '22222222-2222-4222-8222-222222222222',
      },
      update: {
        category_id: category.id,
        name: '测试商品',
        subtitle: '当前帮买页使用的真实测试商品',
        description: '用于联调下单链路，确保 order_items.product_id 不为 null。',
        unit: '件',
        status: 'on_sale',
        sort_order: 1,
      },
      create: {
        id: '22222222-2222-4222-8222-222222222222',
        category_id: category.id,
        name: '测试商品',
        subtitle: '当前帮买页使用的真实测试商品',
        description: '用于联调下单链路，确保 order_items.product_id 不为 null。',
        unit: '件',
        status: 'on_sale',
        sort_order: 1,
      },
    })

    await this.prisma.product_skus.upsert({
      where: {
        id: '33333333-3333-4333-8333-333333333333',
      },
      update: {
        product_id: product.id,
        sku_name: '默认规格',
        price: 8.9,
        original_price: 9.9,
        stock: 9999,
        status: 'enabled',
      },
      create: {
        id: '33333333-3333-4333-8333-333333333333',
        product_id: product.id,
        sku_name: '默认规格',
        price: 8.9,
        original_price: 9.9,
        stock: 9999,
        status: 'enabled',
      },
    })
  }

  async getCatalog() {
    await this.ensureTestCatalog()

    const categories = await this.prisma.product_categories.findMany({
      where: {
        status: 'enabled',
      },
      orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
      include: {
        products: {
          where: {
            status: 'on_sale',
          },
          orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
          include: {
            product_skus: {
              where: {
                status: 'enabled',
              },
              orderBy: [{ created_at: 'asc' }],
              take: 1,
            },
          },
        },
      },
    })

    const sections = categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        hint: '真实商品',
        desc: `当前分类已接入数据库商品，可继续在后台扩充 ${category.name} 商品。`,
        anchor: `section-${category.id}`,
        goods: category.products
          .map((product) => {
            const sku = product.product_skus[0]
            if (!sku) {
              return null
            }
            return {
              id: product.id,
              skuId: sku.id,
              name: product.name,
              spec: sku.sku_name || product.unit || '默认规格',
              desc: product.subtitle || product.description || '已接入数据库商品',
              price: `¥${Number(sku.price).toFixed(2).replace(/\.00$/, '')}`,
              badge: product.unit || category.name,
              cover: product.cover_url || 'linear-gradient(135deg, #e7ebdf 0%, #f6f4ec 100%)',
              coverUrl: this.normalizeCoverUrl(product.cover_url),
              tags: ['regular'] as GoodsTag[],
            }
          })
          .filter(Boolean),
      }))
      .filter((section) => section.goods.length > 0) as CatalogSection[]

    return {
      items: sections,
      source: 'database',
    }
  }
}
