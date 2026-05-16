import { fetchRiderOrders, fetchRiderProfile } from '../../utils/rider'

const POLL_INTERVAL = 10000

Page({
  data: {
    riderName: '配送员',
    mobile: '',
    pendingCount: 0,
    processingCount: 0,
    completedCount: 0,
  },
  pollTimer: null as ReturnType<typeof setInterval> | null,
  onLoad() {
    void this.loadData()
  },
  onShow() {
    void this.loadData()
    this.startPolling()
  },
  onHide() {
    this.stopPolling()
  },
  onUnload() {
    this.stopPolling()
  },
  async loadData() {
    try {
      const [profile, orders] = await Promise.all([fetchRiderProfile(), fetchRiderOrders()])
      this.setData({
        riderName: profile.name || '配送员',
        mobile: profile.mobile || '',
        pendingCount: orders.filter((item) => item.status === 'paid').length,
        processingCount: orders.filter((item) => ['accepted', 'delivering', 'processing'].includes(item.status)).length,
        completedCount: orders.filter((item) => ['delivered', 'completed'].includes(item.status)).length,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '配送数据读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    }
  },
  openOrders(filter: 'pending' | 'processing' | 'completed') {
    wx.navigateTo({
      url: `/pages/rider-orders/rider-orders?filter=${encodeURIComponent(filter)}`,
    })
  },
  onPendingTap() {
    this.openOrders('pending')
  },
  onProcessingTap() {
    this.openOrders('processing')
  },
  onCompletedTap() {
    this.openOrders('completed')
  },
  startPolling() {
    this.stopPolling()
    this.pollTimer = setInterval(() => {
      void this.loadData()
    }, POLL_INTERVAL)
  },
  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },
})
