import {
  deleteDeliveryAddress,
  fetchDeliveryAddresses,
  setDefaultDeliveryAddress,
  type DeliveryAddress,
} from '../../utils/deliveryAddress'

Page({
  data: {
    items: [] as DeliveryAddress[],
    loading: false,
  },
  onShow() {
    void this.loadAddresses()
  },
  async loadAddresses() {
    this.setData({ loading: true })
    try {
      const items = await fetchDeliveryAddresses()
      this.setData({ items })
    } catch (err) {
      const message = err instanceof Error ? err.message : '地址读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  goCreate() {
    wx.navigateTo({ url: '/pages/address-edit/address-edit' })
  },
  goEdit(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    if (!id) {
      return
    }
    wx.navigateTo({ url: `/pages/address-edit/address-edit?id=${encodeURIComponent(id)}` })
  },
  async onSetDefault(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    if (!id) {
      return
    }
    try {
      await setDefaultDeliveryAddress(id)
      wx.showToast({ title: '已设为默认', icon: 'success' })
      await this.loadAddresses()
    } catch (err) {
      const message = err instanceof Error ? err.message : '设置失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    }
  },
  async onDelete(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    if (!id) {
      return
    }
    try {
      await deleteDeliveryAddress(id)
      wx.showToast({ title: '已删除', icon: 'success' })
      await this.loadAddresses()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    }
  },
})
