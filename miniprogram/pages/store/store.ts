import {
  fetchStoreCatalog,
  readCartDraft,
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
    sections: [] as Section[],
    goods: [] as Array<Section['goods'][number]>,
    totalCount: 0,
    totalAmount: '0.00',
    cartPreview: '选中的商品会在这里汇总',
    searchKeyword: '',
    activeFilter: 'all' as FilterId,
    filters: FILTERS,
    baseSections: [] as Section[],
    currentCategoryName: '真实商品',
    pageHint: '当前页面只展示已落库的真实商品数据',
    detailVisible: false,
    detailGoods: null as Section['goods'][number] | null,
  },
  async onLoad(options: Record<string, string>) {
    await this.loadCatalog(options)
  },
  onShow() {
    this.restoreCartState()
  },
  async loadCatalog(options?: Record<string, string>) {
    try {
      const catalog = await fetchStoreCatalog()
      const baseSections = cloneSections(catalog)
      const firstSection = baseSections[0] || null
      this.setData({
        baseSections,
        sections: cloneSections(baseSections),
        goods: firstSection ? firstSection.goods : [],
        currentCategoryName: firstSection ? firstSection.name : '真实商品',
        pageHint: firstSection ? firstSection.desc : '当前页面只展示已落库的真实商品数据',
      })
      this.restoreCartState()

      const raw = options ? options.highlight : ''
      if (!raw) {
        return
      }
      const id = decodeURIComponent(raw)
      const targetSection = baseSections.find((section) => section.goods.some((item) => item.id === id))
      if (!targetSection) {
        return
      }
      this.setData({
        goods: targetSection.goods,
        currentCategoryName: targetSection.name,
        pageHint: targetSection.desc,
      })
    } catch (_) {
      wx.showToast({ title: '商品读取失败', icon: 'none' })
    }
  },
  restoreCartState() {
    const saved = readCartDraft()
    const countMap = ((saved && saved.items) || {}) as Record<string, number>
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
      const currentCategoryName = this.data.currentCategoryName as string
      const currentSection =
        nextSections.find((section) => section.name === currentCategoryName) ||
        nextSections[0] ||
        null
      const detailGoods = this.data.detailGoods as Section['goods'][number] | null
      const detailGoodsId = detailGoods ? detailGoods.id : ''
      const nextDetailGoods =
        detailGoodsId && currentSection
          ? currentSection.goods.find((item) => item.id === detailGoodsId) || null
          : null
      this.setData({
        sections: nextSections,
        goods: currentSection ? currentSection.goods : [],
        currentCategoryName: currentSection ? currentSection.name : '真实商品',
        pageHint: currentSection ? currentSection.desc : '当前页面只展示已落库的真实商品数据',
        totalCount,
        totalAmount: totalAmount.toFixed(2),
        cartPreview: selected.length > 2 ? `${cartPreview} 等 ${selected.length} 件商品` : cartPreview,
        detailGoods: nextDetailGoods,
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

      const currentSection = nextSections[0] || null
      this.setData({
        sections: nextSections,
        goods: currentSection ? currentSection.goods : [],
        currentCategoryName: currentSection ? currentSection.name : '真实商品',
        pageHint: currentSection ? currentSection.desc : '当前筛选条件下暂无真实商品',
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
  onGoodsTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string
      const goods = this.data.goods as Array<Section['goods'][number]>
      const target = goods.find((item) => item.id === id) || null
      if (!target) {
        return
      }
      this.setData({
        detailVisible: true,
        detailGoods: target,
      })
  },
  onCloseDetail() {
      this.setData({
        detailVisible: false,
      })
  },
  onAddCartFromDetail() {
      const target = this.data.detailGoods as Section['goods'][number] | null
      if (!target) {
        return
      }
      this.updateGoodsCount(target.id, 1)
      const goods = this.data.goods as Array<Section['goods'][number]>
      const nextTarget = goods.find((item) => item.id === target.id) || null
      this.setData({
        detailGoods: nextTarget,
      })
  },
  onIncreaseFromDetail() {
      const target = this.data.detailGoods as Section['goods'][number] | null
      if (!target) {
        return
      }
      this.updateGoodsCount(target.id, 1)
      const goods = this.data.goods as Array<Section['goods'][number]>
      const nextTarget = goods.find((item) => item.id === target.id) || null
      this.setData({
        detailGoods: nextTarget,
      })
  },
  onDecreaseFromDetail() {
      const target = this.data.detailGoods as Section['goods'][number] | null
      if (!target) {
        return
      }
      this.updateGoodsCount(target.id, -1)
      const goods = this.data.goods as Array<Section['goods'][number]>
      const nextTarget = goods.find((item) => item.id === target.id) || null
      this.setData({
        detailGoods: nextTarget,
      })
  },
  noop() {
      // prevent mask click from closing when tapping sheet content
  },
  goCheckout() {
      if (!(this.data.totalCount as number)) {
        wx.showToast({ title: '请先选择商品', icon: 'none' })
        return
      }
      wx.navigateTo({ url: '/pages/store-checkout/store-checkout' })
  },
})
