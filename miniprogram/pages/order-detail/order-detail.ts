import { createPayment, syncPaymentStatus } from '../../utils/payment'
import { applyOrderRefund, confirmOrderReceipt, fetchOrderDetail, type OrderDetail } from '../../utils/order'

const POLL_INTERVAL = 8000

Page({
  data: {
    loading: false,
    order: null as OrderDetail | null,
    paying: false,
    refunding: false,
    confirmingReceipt: false,
    orderId: '',
    bizType: 'store' as 'store' | 'service',
  },
  pollTimer: null as ReturnType<typeof setInterval> | null,
  onLoad(options: Record<string, string>) {
    const id = options.id ? decodeURIComponent(options.id) : ''
    const bizType = options.bizType === 'service' ? 'service' : 'store'
    if (!id) {
      wx.showToast({ title: '订单不存在', icon: 'none' })
      return
    }
    this.setData({
      orderId: id,
      bizType,
    })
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
      const order = await fetchOrderDetail(id, bizType)
      this.setData({ order })
    } catch (err) {
      const message = err instanceof Error ? err.message : '订单读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  async onMockPay() {
    const order = this.data.order
    if (!order || !order.canPay) {
      return
    }
    this.setData({ paying: true })
    try {
      const bizType = order.bizType === 'service' ? 'service_order' : 'store_order'
      const payment = await createPayment(bizType, order.id)
      await new Promise<void>((resolve, reject) => {
        wx.requestPayment({
          timeStamp: payment.requestPayment.timeStamp,
          nonceStr: payment.requestPayment.nonceStr,
          package: payment.requestPayment.package,
          signType: payment.requestPayment.signType,
          paySign: payment.requestPayment.paySign,
          success: async () => {
            try {
              await syncPaymentStatus(payment.item.id)
              resolve()
            } catch (error) {
              reject(error)
            }
          },
          fail: reject,
        })
      })
      await this.loadOrder(this.data.orderId as string, this.data.bizType as 'store' | 'service')
      wx.showToast({ title: '支付成功', icon: 'success' })
    } catch (err) {
      const message = err instanceof Error ? err.message : '支付失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ paying: false })
    }
  },
  async onApplyRefund() {
    const order = this.data.order
    if (!order || order.bizType !== 'store' || !order.canApplyRefund) {
      return
    }

    this.setData({ refunding: true })
    try {
      await applyOrderRefund(order.id, '用户在小程序端申请退款')
      await this.loadOrder(this.data.orderId as string, this.data.bizType as 'store' | 'service')
      wx.showToast({ title: '退款申请已提交', icon: 'success' })
    } catch (err) {
      const message = err instanceof Error ? err.message : '退款申请失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ refunding: false })
    }
  },
  async onConfirmReceipt() {
    const order = this.data.order
    if (!order || !order.canConfirmReceipt) {
      return
    }

    this.setData({ confirmingReceipt: true })
    try {
      await confirmOrderReceipt(order.id)
      await this.loadOrder(this.data.orderId as string, this.data.bizType as 'store' | 'service')
      wx.showToast({ title: '已确认收货', icon: 'success' })
    } catch (err) {
      const message = err instanceof Error ? err.message : '确认收货失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ confirmingReceipt: false })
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
