import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateStoreOrderDto } from './dto/create-store-order.dto'

const DEV_USER_OPENID = 'dev_putong_user'

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private isUuid(value?: string | null) {
    if (!value) {
      return false
    }
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  private async resolveUserId(userId?: string) {
    if (userId?.trim()) {
      return userId.trim()
    }

    const user = await this.prisma.users.upsert({
      where: { wx_openid: DEV_USER_OPENID },
      update: {
        last_login_at: new Date(),
      },
      create: {
        wx_openid: DEV_USER_OPENID,
        source: 'wechat_miniprogram',
        status: 'active',
        last_login_at: new Date(),
      },
      select: { id: true },
    })

    return user.id
  }

  private buildOrderNo() {
    const now = new Date()
    const y = now.getFullYear()
    const m = `${now.getMonth() + 1}`.padStart(2, '0')
    const d = `${now.getDate()}`.padStart(2, '0')
    const hh = `${now.getHours()}`.padStart(2, '0')
    const mm = `${now.getMinutes()}`.padStart(2, '0')
    const ss = `${now.getSeconds()}`.padStart(2, '0')
    const rand = `${Math.floor(Math.random() * 1000000)}`.padStart(6, '0')
    return `BM${y}${m}${d}${hh}${mm}${ss}${rand}`
  }

  private formatOrder(order: {
    id: string
    order_no: string
    status: string
    goods_amount: unknown
    delivery_fee: unknown
    payable_amount: unknown
    created_at: Date
  }) {
    return {
      id: order.id,
      orderNo: order.order_no,
      status: order.status,
      goodsAmount: Number(order.goods_amount),
      deliveryFee: Number(order.delivery_fee),
      payableAmount: Number(order.payable_amount),
      createdAt: order.created_at,
    }
  }

  async list(userId?: string) {
    const resolvedUserId = await this.resolveUserId(userId)
    const items = await this.prisma.orders.findMany({
      where: { user_id: resolvedUserId },
      orderBy: { created_at: 'desc' },
      include: {
        order_items: true,
      },
      take: 20,
    })

    return {
      items: items.map((item) => ({
        ...this.formatOrder(item),
        title: item.order_items[0]?.product_name ? `帮买 · ${item.order_items[0].product_name}` : '帮买订单',
        itemCount: item.order_items.reduce((sum, row) => sum + row.quantity, 0),
      })),
    }
  }

  async findOne(id: string, userId?: string) {
    const resolvedUserId = await this.resolveUserId(userId)
    const item = await this.prisma.orders.findFirst({
      where: {
        id,
        user_id: resolvedUserId,
      },
      include: {
        order_items: true,
        user_addresses: true,
      },
    })

    if (!item) {
      throw new NotFoundException('订单不存在')
    }

    return {
      item: {
        ...this.formatOrder(item),
        address: item.user_addresses
          ? {
              id: item.user_addresses.id,
              contactName: item.user_addresses.contact_name,
              phone: item.user_addresses.mobile,
              region: item.user_addresses.region_text || '',
              detail: item.user_addresses.address_detail,
            }
          : null,
        items: item.order_items.map((row) => ({
          id: row.id,
          productId: row.product_id || '',
          skuId: row.sku_id || '',
          productName: row.product_name,
          skuName: row.sku_name || '',
          unitPrice: Number(row.unit_price),
          quantity: row.quantity,
          totalAmount: Number(row.total_amount),
        })),
      },
    }
  }

  async createStoreOrder(dto: CreateStoreOrderDto) {
    const resolvedUserId = await this.resolveUserId(dto.userId)
    const address = await this.prisma.user_addresses.findFirst({
      where: {
        id: dto.addressId,
        user_id: resolvedUserId,
        status: 'active',
      },
    })

    if (!address) {
      throw new NotFoundException('配送地址不存在')
    }

    const normalizedItems = dto.items.map((item) => {
      const unitPrice = Number(item.unitPrice)
      const quantity = Number(item.quantity || 0)
      return {
        productId: item.productId,
        skuId: item.skuId || null,
        productName: item.productName.trim(),
        skuName: item.skuName.trim(),
        unitPrice,
        quantity,
        totalAmount: Number((unitPrice * quantity).toFixed(2)),
      }
    })

    const goodsAmount = Number(
      normalizedItems.reduce((sum, item) => sum + item.totalAmount, 0).toFixed(2),
    )
    const deliveryFee = goodsAmount > 0 ? 4 : 0
    const payableAmount = Number((goodsAmount + deliveryFee).toFixed(2))
    const status = dto.submitAsPaid ? 'paid' : 'pending_payment'

    const created = await this.prisma.$transaction(async (tx) => {
      const order = await tx.orders.create({
        data: {
          order_no: this.buildOrderNo(),
          user_id: resolvedUserId,
          address_id: address.id,
          status,
          goods_amount: goodsAmount,
          delivery_fee: deliveryFee,
          discount_amount: 0,
          payable_amount: payableAmount,
          paid_amount: dto.submitAsPaid ? payableAmount : 0,
          paid_at: dto.submitAsPaid ? new Date() : null,
          remark: dto.remark?.trim() || null,
        },
      })

      for (const item of normalizedItems) {
        await tx.order_items.create({
          data: {
            order_id: order.id,
            product_id: this.isUuid(item.productId) ? item.productId : null,
            sku_id: this.isUuid(item.skuId) ? item.skuId : null,
            product_name: item.productName,
            sku_name: item.skuName || '默认规格',
            unit_price: item.unitPrice,
            quantity: item.quantity,
            total_amount: item.totalAmount,
          },
        })
      }

      await tx.order_status_logs.create({
        data: {
          order_id: order.id,
          from_status: null,
          to_status: status,
          operator_type: 'user',
          operator_id: this.isUuid(resolvedUserId) ? resolvedUserId : null,
          remark: '用户提交帮买订单',
        },
      })

      return order
    })

    return {
      item: {
        ...this.formatOrder(created),
        addressId: address.id,
      },
    }
  }
}
