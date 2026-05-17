import { fetchDefaultDeliveryAddress, formatAddressSummary } from '../../utils/deliveryAddress'
import { clearCartDraft, createStoreOrder, readCartDraft } from '../../utils/store'

Page({
  data: {
    items: [] as Array<{ id: string; skuId?: string; name: string; spec: string; count: number; price: string; amount: string }>,
    totalCount: 0,
    goodsAmount: '0.00',
    deliveryFee: '4.00',
    payableAmount: '0.00',
    addressSummary: '请先设置配送地址',
    addressId: '',
    submitting: false,
  },
  onLoad() {
    void this.loadCheckout()
  },
  onShow() {
    void this.loadCheckout()
  },
  async loadCheckout() {
      let items: Array<{ id: string; skuId?: string; name: string; spec: string; count: number; price: string; amount: string }> = []
      const saved = readCartDraft()
      if (saved && saved.summaryItems) {
        items = saved.summaryItems
      }
      let totalCount = 0
      let goodsAmount = 0
      for (const item of items) {
        totalCount += item.count
        goodsAmount += Number(item.amount)
      }
      const deliveryFee = totalCount ? 4 : 0
      let addressSummary = '请先设置配送地址'
      let addressId = ''
      try {
        const address = await fetchDefaultDeliveryAddress()
        addressSummary = formatAddressSummary(address)
        addressId = address && address.id ? address.id : ''
      } catch (_) {
        // ignore
      }
      this.setData({
        items,
        totalCount,
        goodsAmount: goodsAmount.toFixed(2),
        deliveryFee: deliveryFee.toFixed(2),
        payableAmount: (goodsAmount + deliveryFee).toFixed(2),
        addressSummary,
        addressId,
      })
  },
  goAddress() {
      wx.navigateTo({ url: '/pages/address-book/address-book' })
  },
  async onSubmitOrder() {
      if (!this.data.totalCount) {
        wx.showToast({ title: '请先选择商品', icon: 'none' })
        return
      }
      if (!this.data.addressId) {
        wx.showToast({ title: '请先设置配送地址', icon: 'none' })
        return
      }
      this.setData({ submitting: true })
      try {
        const order = await createStoreOrder({
          addressId: this.data.addressId as string,
          items: this.data.items as Array<{ id: string; skuId?: string; name: string; spec: string; count: number; price: string; amount: string }>,
        })
        clearCartDraft()
        wx.showToast({ title: '订单已提交', icon: 'success' })
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/order-detail/order-detail?id=${encodeURIComponent(order.id)}&bizType=store`,
          })
        }, 400)
        return order
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交订单失败'
        wx.showToast({ title: message.slice(0, 20), icon: 'none' })
      } finally {
        this.setData({ submitting: false })
      }
  },
})
