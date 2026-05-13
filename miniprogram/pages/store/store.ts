import {
  fetchStoreCatalog,
  readCartDraft,
  type GoodsItem,
  type GoodsTag,
  type StoreSection as Section,
  writeCartDraft,
} from '../../utils/store'

type FilterId = 'all' | 'hot' | 'promo' | 'new'

const CART_STORAGE_KEY = 'storeCartDraft'

const FILTERS: Array<{ id: FilterId; name: string }> = [
  { id: 'all', name: '全部' },
  { id: 'hot', name: '常买' },
  { id: 'promo', name: '促销' },
  { id: 'new', name: '新品' },
]

let sectionTops: Array<{ id: string; top: number }> = []

function cloneSections(sections: Section[]) {
  return sections.map((section) => ({
    ...section,
    goods: section.goods.map((good) => ({ ...good })),
  }))
}

Page({
  data: {
    categories: [] as Array<{ id: string; name: string; hint: string }>,
    sections: [] as Section[],
    activeCatId: '',
    scrollIntoView: '',
    catScrollIntoView: '',
    totalCount: 0,
    totalAmount: '0.00',
    cartPreview: '选中的商品会在这里汇总',
    searchKeyword: '',
    activeFilter: 'all' as FilterId,
    filters: FILTERS,
    baseSections: [] as Section[],
  },
  async onLoad(options: Record<string, string>) {
    await this.loadCatalog(options)
  },
  async loadCatalog(options?: Record<string, string>) {
    try {
      const catalog = await fetchStoreCatalog()
      const baseSections = cloneSections(catalog)
      const firstId = baseSections[0]?.id || ''
      sectionTops = this.buildSectionTops(baseSections)
      this.setData({
        baseSections,
        categories: baseSections.map(({ id, name, hint }) => ({ id, name, hint })),
        sections: cloneSections(baseSections),
        activeCatId: firstId,
        catScrollIntoView: firstId ? `cat-${firstId}` : '',
      })
      this.restoreCartState()

      const raw = options?.highlight
      if (!raw) {
        return
      }
      const id = decodeURIComponent(raw)
      const targetSection = baseSections.find((section) => section.goods.some((item) => item.id === id))
      if (!targetSection) {
        return
      }
      this.setData({
        activeCatId: targetSection.id,
        scrollIntoView: targetSection.anchor,
        catScrollIntoView: `cat-${targetSection.id}`,
      })
    } catch (_) {
      wx.showToast({ title: '商品读取失败', icon: 'none' })
    }
  },
  restoreCartState() {
    const saved = readCartDraft()
    if (!saved || !saved.items) {
      return
    }
    const countMap = saved.items as Record<string, number>
    const nextSections = (this.data.sections as Section[]).map((section) => ({
      ...section,
      goods: section.goods.map((good) => ({
        ...good,
        count: countMap[good.id] || 0,
      })),
    }))
    this.syncCartState(nextSections)
  },
  buildSectionTops(sections: Section[]) {
      const tops: Array<{ id: string; top: number }> = []
      let current = 0
      for (const section of sections) {
        tops.push({ id: section.id, top: current })
        current += 92 + section.goods.length * 270
      }
      return tops
  },
  persistCart(nextSections: Section[]) {
      const payload: Record<string, number> = {}
      const summaryItems: Array<{ id: string; skuId?: string; name: string; spec: string; count: number; price: string; amount: string }> = []
      for (const section of nextSections) {
        for (const good of section.goods) {
          if (good.count) {
            payload[good.id] = good.count
            const unitPrice = Number(good.price.replace('¥', ''))
            summaryItems.push({
              id: good.id,
              skuId: good.skuId,
              name: good.name,
              spec: good.spec,
              count: good.count,
              price: good.price,
              amount: (unitPrice * good.count).toFixed(2),
            })
          }
        }
      }
      writeCartDraft(payload, summaryItems)
  },
  syncCartState(nextSections: Section[]) {
      const selected: Array<{ id: string; name: string; count: number; price: string }> = []
      let totalCount = 0
      let totalAmount = 0
      for (const section of nextSections) {
        for (const good of section.goods) {
          const count = good.count || 0
          if (!count) {
            continue
          }
          const price = Number(good.price.replace('¥', ''))
          totalCount += count
          totalAmount += price * count
          selected.push({ id: good.id, name: good.name, count, price: good.price })
        }
      }
      const cartPreview = selected.length
        ? selected
            .slice(0, 2)
            .map((item) => `${item.name} x${item.count}`)
            .join(' · ')
        : '选中的商品会在这里汇总'
      this.persistCart(nextSections)
      this.setData({
        sections: nextSections,
        totalCount,
        totalAmount: totalAmount.toFixed(2),
        cartPreview: selected.length > 2 ? `${cartPreview} 等 ${selected.length} 件商品` : cartPreview,
      })
  },
  applyViewState() {
      const keyword = (this.data.searchKeyword as string).trim().toLowerCase()
      const activeFilter = this.data.activeFilter as FilterId
      const currentSections = this.data.baseSections as Section[]
      const countMap = new Map<string, number>()
      for (const section of this.data.sections as Section[]) {
        for (const good of section.goods) {
          countMap.set(good.id, good.count || 0)
        }
      }
      const nextSections = cloneSections(currentSections)
        .map((section) => ({
          ...section,
          goods: section.goods
            .map((good) => ({
              ...good,
              count: countMap.get(good.id) || 0,
            }))
            .filter((good) => {
              const matchKeyword = !keyword || `${good.name} ${good.spec} ${good.desc}`.toLowerCase().includes(keyword)
              const matchFilter = activeFilter === 'all' || good.tags.includes(activeFilter)
              return matchKeyword && matchFilter
            }),
        }))
        .filter((section) => section.goods.length > 0)

      const categories = nextSections.map(({ id, name, hint }) => ({ id, name, hint }))
      const fallbackId = nextSections[0]?.id || ''
      const activeCatId = categories.some((item) => item.id === this.data.activeCatId)
        ? (this.data.activeCatId as string)
        : fallbackId
      sectionTops = this.buildSectionTops(nextSections)
      this.setData({
        categories,
        sections: nextSections,
        activeCatId,
        catScrollIntoView: activeCatId ? `cat-${activeCatId}` : '',
      })
  },
  updateGoodsCount(id: string, delta: number) {
      const nextSections = (this.data.sections as Section[]).map((section) => ({
        ...section,
        goods: section.goods.map((good) => {
          if (good.id !== id) {
            return good
          }
          return {
            ...good,
            count: Math.max(0, (good.count || 0) + delta),
          }
        }),
      }))
      this.syncCartState(nextSections)
  },
  onGoodsScroll(e: WechatMiniprogram.ScrollViewScroll) {
      const scrollTop = e.detail.scrollTop
      let currentId = this.data.activeCatId as string
      for (const item of sectionTops) {
        if (scrollTop + 24 >= item.top) {
          currentId = item.id
        } else {
          break
        }
      }
      if (currentId && currentId !== this.data.activeCatId) {
        this.setData({
          activeCatId: currentId,
          catScrollIntoView: `cat-${currentId}`,
        })
      }
  },
  onCatTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      const targetSection = (this.data.sections as Section[]).find((item) => item.id === id)
      if (!targetSection) {
        return
      }
      this.setData({
        activeCatId: targetSection.id,
        scrollIntoView: targetSection.anchor,
        catScrollIntoView: `cat-${targetSection.id}`,
      })
  },
  onSearchInput(e: WechatMiniprogram.Input) {
      this.setData({ searchKeyword: e.detail.value })
      this.applyViewState()
  },
  onFilterTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as FilterId
      this.setData({ activeFilter: id })
      this.applyViewState()
  },
  onAddCart(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      this.updateGoodsCount(id, 1)
  },
  onIncrease(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      this.updateGoodsCount(id, 1)
  },
  onDecrease(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      this.updateGoodsCount(id, -1)
  },
  goCheckout() {
      if (!(this.data.totalCount as number)) {
        wx.showToast({ title: '请先选择商品', icon: 'none' })
        return
      }
      wx.navigateTo({ url: '/pages/store-checkout/store-checkout' })
  },
})
