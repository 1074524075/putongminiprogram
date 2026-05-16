import { fetchDefaultDeliveryAddress, formatAddressSummary } from '../../utils/deliveryAddress'

Component({
  data: {
    addressSummary: '点击设置配送地址',
    banners: [
      { id: 'b1', tag: '活动', title: '新邻见面礼', sub: '首单帮买立减 5 元', color: '#5d7052' },
      { id: 'b2', tag: '跑腿', title: '加急配送', sub: '指定时段上门取送', color: '#c18c5d' },
      { id: 'b3', tag: '公告', title: '周末照常接单', sub: '提前下单优先安排', color: '#6b7564' },
    ],
    featured: [
      { id: '1', name: '本地小番茄 500g', price: '¥8.9', label: '生鲜', emoji: '🍅', cover: 'rgba(93,112,82,0.15)' },
      { id: '2', name: '鲜牛奶 950ml', price: '¥14.5', label: '乳品', emoji: '🥛', cover: 'rgba(193,140,93,0.18)' },
      { id: '3', name: '抽纸 8 包', price: '¥19.9', label: '日用', emoji: '🧻', cover: 'rgba(120,120,108,0.12)' },
      { id: '4', name: '气泡水 6 瓶', price: '¥22', label: '饮品', emoji: '🥤', cover: 'rgba(93,112,82,0.12)' },
      { id: '5', name: '混合坚果', price: '¥28', label: '零食', emoji: '🥜', cover: 'rgba(193,140,93,0.12)' },
    ],
  },
  lifetimes: {
    attached() {
      this.refreshAddressBar()
    },
  },
  methods: {
    onShow() {
      this.refreshAddressBar()
    },
    async refreshAddressBar() {
      try {
        const addr = await fetchDefaultDeliveryAddress()
        this.setData({ addressSummary: formatAddressSummary(addr) })
      } catch (_) {
        this.setData({ addressSummary: '点击设置配送地址' })
      }
    },
    goAddressEdit() {
      wx.navigateTo({ url: '/pages/address-book/address-book' })
    },
    goStore() {
      wx.navigateTo({ url: '/pages/store/store' })
    },
    goErrands() {
      wx.navigateTo({ url: '/pages/errands/errands' })
    },
    goProfile() {
      wx.navigateTo({ url: '/pages/profile/profile' })
    },
    onFeaturedTap(e: WechatMiniprogram.TouchEvent) {
      const id = e.currentTarget.dataset.id as string | undefined
      wx.navigateTo({
        url: id ? `/pages/store/store?highlight=${encodeURIComponent(id)}` : '/pages/store/store',
      })
    },
  },
})
