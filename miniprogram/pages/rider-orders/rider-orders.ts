import { fetchRiderOrders, type RiderOrderSummary } from '../../utils/rider'

type FilterId = 'all' | 'pending' | 'processing' | 'completed'

const POLL_INTERVAL = 10000

const FILTERS: Array<{ id: FilterId; name: string }> = [
  { id: 'all', name: '全部' },
  { id: 'pending', name: '待接单' },
  { id: 'processing', name: '进行中' },
  { id: 'completed', name: '已完成' },
]

Page({
  data: {
    loading: false,
    allItems: [] as RiderOrderSummary[],
    items: [] as RiderOrderSummary[],
    filters: FILTERS,
    activeFilter: 'all' as FilterId,
    hasItems: false,
    filterTip: '',
    emptyText: '当前筛选下还没有配送单',
  },
  pollTimer: null as ReturnType<typeof setInterval> | null,
  onLoad(options: Record<string, string>) {
    const initial = (options.filter as FilterId) || 'all'
    this.setData({ activeFilter: initial })
    void this.loadOrders(initial)
  },
  onShow() {
    void this.loadOrders(this.data.activeFilter as FilterId)
    this.startPolling()
  },
  onHide() {
    this.stopPolling()
  },
  onUnload() {
    this.stopPolling()
  },
  async loadOrders(filterId: FilterId) {
    this.setData({ loading: true })
    try {
      const items = await fetchRiderOrders()
      this.setData({ allItems: items })
      this.applyFilter(filterId)
    } catch (err) {
      const message = err instanceof Error ? err.message : '订单读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
      this.setData({ allItems: [], items: [], hasItems: false })
    } finally {
      this.setData({ loading: false })
    }
  },
  applyFilter(filterId: FilterId) {
    const allItems = this.data.allItems as RiderOrderSummary[]
    const items = allItems.filter((item) => {
      if (filterId === 'all') return true
      if (filterId === 'pending') return item.status === 'paid'
      if (filterId === 'processing') return ['accepted', 'delivering', 'processing'].includes(item.status)
      if (filterId === 'completed') return ['delivered', 'completed'].includes(item.status)
      return true
    })
    this.setData({
      activeFilter: filterId,
      items,
      hasItems: items.length > 0,
      filterTip: this.getFilterTip(filterId),
      emptyText: this.getEmptyText(filterId),
    })
  },
  getFilterTip(filterId: FilterId) {
    if (filterId === 'pending') {
      return '这里只显示后台已经派给你，但你还没有确认接单的已支付订单。'
    }
    if (filterId === 'processing') {
      return '这里显示你已经接单、正在配送或正在服务中的任务。'
    }
    if (filterId === 'completed') {
      return '这里显示你已送达或已经完成的历史任务。'
    }
    return '帮买和服务任务会统一汇总在这里，按状态筛选查看。'
  },
  getEmptyText(filterId: FilterId) {
    if (filterId === 'pending') {
      return '当前没有后台派给你的待接单订单'
    }
    if (filterId === 'processing') {
      return '当前没有进行中的配送或服务任务'
    }
    if (filterId === 'completed') {
      return '当前还没有已送达或已完成的历史任务'
    }
    return '当前还没有配送单'
  },
  onFilterTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as FilterId
    if (!id) return
    this.applyFilter(id)
  },
  onOrderTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const bizType = e.currentTarget.dataset.bizType as 'store' | 'service'
    if (!id) return
    wx.navigateTo({
      url: `/pages/rider-order-detail/rider-order-detail?id=${encodeURIComponent(id)}&bizType=${bizType}`,
    })
  },
  startPolling() {
    this.stopPolling()
    this.pollTimer = setInterval(() => {
      void this.loadOrders(this.data.activeFilter as FilterId)
    }, POLL_INTERVAL)
  },
  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },
})
