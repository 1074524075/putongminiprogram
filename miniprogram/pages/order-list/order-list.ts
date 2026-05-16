import { fetchOrders, type OrderSummary } from '../../utils/order'

type FilterId = 'all' | 'pending_payment' | 'processing' | 'refund_pending' | 'completed'

const POLL_INTERVAL = 15000

const FILTERS: Array<{ id: FilterId; name: string }> = [
  { id: 'all', name: '全部' },
  { id: 'pending_payment', name: '待支付' },
  { id: 'processing', name: '进行中' },
  { id: 'refund_pending', name: '退款中' },
  { id: 'completed', name: '已完成' },
]

Page({
  data: {
    loading: false,
    allItems: [] as OrderSummary[],
    items: [] as OrderSummary[],
    hasItems: false,
    filters: FILTERS,
    activeFilter: 'all' as FilterId,
  },
  pollTimer: null as ReturnType<typeof setInterval> | null,
  onLoad() {
    void this.loadOrders()
  },
  onShow() {
    void this.loadOrders()
    this.startPolling()
  },
  onHide() {
    this.stopPolling()
  },
  onUnload() {
    this.stopPolling()
  },
  async loadOrders() {
    this.setData({ loading: true })
    try {
      const items = await fetchOrders()
      this.setData({ allItems: items })
      this.applyFilter(this.data.activeFilter as FilterId)
    } catch (err) {
      const message = err instanceof Error ? err.message : '订单读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
      this.setData({
        items: [],
        hasItems: false,
      })
    } finally {
      this.setData({ loading: false })
    }
  },
  applyFilter(filterId: FilterId) {
    const allItems = this.data.allItems as OrderSummary[]
    const items = allItems.filter((item) => {
      if (filterId === 'all') {
        return true
      }
      if (filterId === 'pending_payment') {
        return item.status === 'pending_payment'
      }
      if (filterId === 'refund_pending') {
        return item.status === 'refund_pending' || item.status === 'refunded'
      }
      if (filterId === 'completed') {
        return item.status === 'completed'
      }
      if (filterId === 'processing') {
        return ['paid', 'accepted', 'processing', 'picking', 'delivering', 'delivered'].includes(item.status)
      }
      return true
    })

    this.setData({
      activeFilter: filterId,
      items,
      hasItems: items.length > 0,
    })
  },
  onFilterTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as FilterId
    if (!id) {
      return
    }
    this.applyFilter(id)
  },
  onOrderTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const bizType = e.currentTarget.dataset.bizType as 'store' | 'service'
    if (!id) {
      return
    }
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${encodeURIComponent(id)}&bizType=${encodeURIComponent(bizType || 'store')}`,
    })
  },
  startPolling() {
    this.stopPolling()
    this.pollTimer = setInterval(() => {
      void this.loadOrders()
    }, POLL_INTERVAL)
  },
  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },
})
