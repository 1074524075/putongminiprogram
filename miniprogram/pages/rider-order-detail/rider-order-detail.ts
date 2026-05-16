import { fetchRiderOrderDetail, type RiderOrderDetail, updateRiderOrderStatus } from '../../utils/rider'

const POLL_INTERVAL = 8000

Page({
  data: {
    loading: false,
    submitting: false,
    orderId: '',
    bizType: 'store' as 'store' | 'service',
    order: null as RiderOrderDetail | null,
  },
  pollTimer: null as ReturnType<typeof setInterval> | null,
  onLoad(options: Record<string, string>) {
    const id = options.id ? decodeURIComponent(options.id) : ''
    const bizType = options.bizType === 'service' ? 'service' : 'store'
    if (!id) {
      wx.showToast({ title: '订单不存在', icon: 'none' })
      return
    }
    this.setData({ orderId: id, bizType })
    void this.loadOrder(id, bizType)
  },
  onShow() {
    this.startPolling()
  },
  onHide() {
    this.stopPolling()
  },
  onUnload() {
    this.stopPolling()
  },
  async loadOrder(id: string, bizType: 'store' | 'service') {
    this.setData({ loading: true })
    try {
      const order = await fetchRiderOrderDetail(id, bizType)
      this.setData({ order })
    } catch (err) {
      const message = err instanceof Error ? err.message : '订单读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  async onActionTap() {
    const order = this.data.order
    if (!order || !order.nextStatus) {
      return
    }
    this.setData({ submitting: true })
    try {
      await updateRiderOrderStatus(order.id, order.bizType, order.nextStatus)
      await this.loadOrder(this.data.orderId as string, this.data.bizType as 'store' | 'service')
      wx.showToast({ title: '状态已更新', icon: 'success' })
    } catch (err) {
      const message = err instanceof Error ? err.message : '更新失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },
  startPolling() {
    this.stopPolling()
    this.pollTimer = setInterval(() => {
      const orderId = this.data.orderId as string
      const bizType = this.data.bizType as 'store' | 'service'
      if (!orderId) {
        return
      }
      void this.loadOrder(orderId, bizType)
    }, POLL_INTERVAL)
  },
  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },
})
