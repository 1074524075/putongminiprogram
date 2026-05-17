import { fetchDefaultDeliveryAddress, formatAddressSummary } from '../../utils/deliveryAddress'
import { fetchProfileSummary, fetchUserRoles, getStoredProfileState, loginWithWechatCode } from '../../utils/userProfile'

type MenuAction = 'orders' | 'history' | 'address' | 'support' | 'coupon' | 'notice' | 'invoice' | 'rider'

function formatLoginTime(ts: number) {
  const date = new Date(ts)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  return `${month}-${day} ${hour}:${minute}`
}

Page({
  data: {
    isLoggedIn: false,
    nickName: '邻里用户',
    avatarText: '邻',
    loginHint: '未登录微信账号',
    loginButtonText: '微信登录',
    recentAddress: '暂未设置配送地址',
    loading: false,
    hasRecentOrders: false,
    hasHistoryGoods: false,
    isRider: false,
    riderName: '',
    stats: [
      { label: '待处理', value: '0' },
      { label: '配送中', value: '0' },
      { label: '待评价', value: '0' },
      { label: '售后中', value: '0' },
    ],
    recentOrders: [] as Array<{ id: string; title: string; status: string; meta: string }>,
    historyGoods: [] as Array<{ id: string; name: string; extra: string }>,
    menus: [
      { id: 'm1', title: '我的订单', desc: '查看帮买与服务订单进度', action: 'orders' as MenuAction },
      { id: 'm2', title: '历史购买', desc: '常买商品与近期下单记录', action: 'history' as MenuAction },
      { id: 'm3', title: '收货地址', desc: '修改配送地址与联系人', action: 'address' as MenuAction },
      { id: 'm4', title: '优惠与活动', desc: '首单券、满减券、邻里活动', action: 'coupon' as MenuAction },
      { id: 'm5', title: '发票与报销', desc: '企业采购和服务记录留存', action: 'invoice' as MenuAction },
      { id: 'm6', title: '消息通知', desc: '接单提醒、派送通知、活动消息', action: 'notice' as MenuAction },
      { id: 'm7', title: '联系客服', desc: '咨询售后、改单、异常反馈', action: 'support' as MenuAction },
    ],
  },
  onLoad() {
    void this.refreshPageState()
  },
  onShow() {
    void this.refreshPageState()
  },
  async refreshPageState() {
      let profile = { nickName: '邻里用户', loginAt: 0, isLoggedIn: false }
      const raw = getStoredProfileState()
      if (raw) {
        profile = {
          nickName: raw.nickName || '邻里用户',
          loginAt: Number(raw.loginAt) || 0,
          isLoggedIn: !!raw.isLoggedIn,
        }
      }

      let addressSummary = '点击设置配送地址'
      try {
        const address = await fetchDefaultDeliveryAddress()
        addressSummary = formatAddressSummary(address)
      } catch (_) {
        // ignore
      }

      this.setData({
        loading: true,
        isLoggedIn: profile.isLoggedIn,
        nickName: profile.nickName,
        avatarText: (profile.nickName || '邻').slice(0, 1),
        loginButtonText: profile.isLoggedIn ? '刷新登录' : '微信登录',
        loginHint: profile.isLoggedIn && profile.loginAt ? `微信登录凭证已更新 · ${formatLoginTime(profile.loginAt)}` : '未登录微信账号',
        recentAddress: addressSummary,
      })

      try {
        const summary = await fetchProfileSummary()
        let roleInfo = null as null | { isRider: boolean; riderProfile: null | { name: string } }
        try {
          roleInfo = await fetchUserRoles()
        } catch (_) {
          roleInfo = null
        }
        const isRider = !!(roleInfo && roleInfo.isRider)
        const riderName = roleInfo && roleInfo.riderProfile ? roleInfo.riderProfile.name || '' : ''
        this.setData({
          nickName: summary.user.nickname || profile.nickName,
          avatarText: (summary.user.nickname || profile.nickName || '邻').slice(0, 1),
          loginHint: profile.isLoggedIn && profile.loginAt
            ? `微信登录凭证已更新 · ${formatLoginTime(profile.loginAt)}`
            : summary.user.loginHint,
          stats: Array.isArray(summary.stats) && summary.stats.length ? summary.stats : this.data.stats,
          recentOrders: summary.recentOrders || [],
          historyGoods: summary.historyGoods || [],
          hasRecentOrders: Array.isArray(summary.recentOrders) && summary.recentOrders.length > 0,
          hasHistoryGoods: Array.isArray(summary.historyGoods) && summary.historyGoods.length > 0,
          isRider,
          riderName,
          menus: [
            { id: 'm1', title: '我的订单', desc: '查看帮买与服务订单进度', action: 'orders' as MenuAction },
            { id: 'm2', title: '历史购买', desc: '常买商品与近期下单记录', action: 'history' as MenuAction },
            { id: 'm3', title: '收货地址', desc: '修改配送地址与联系人', action: 'address' as MenuAction },
            ...(isRider
              ? [{ id: 'm-rider', title: '配送工作台', desc: '查看分配给我的订单与履约任务', action: 'rider' as MenuAction }]
              : []),
            { id: 'm4', title: '优惠与活动', desc: '首单券、满减券、邻里活动', action: 'coupon' as MenuAction },
            { id: 'm5', title: '发票与报销', desc: '企业采购和服务记录留存', action: 'invoice' as MenuAction },
            { id: 'm6', title: '消息通知', desc: '接单提醒、派送通知、活动消息', action: 'notice' as MenuAction },
            { id: 'm7', title: '联系客服', desc: '咨询售后、改单、异常反馈', action: 'support' as MenuAction },
          ],
        })
      } catch (_) {
        this.setData({
          hasRecentOrders: false,
          hasHistoryGoods: false,
          isRider: false,
          riderName: '',
        })
      } finally {
        this.setData({ loading: false })
      }
  },
  onWechatLogin() {
    wx.login({
      success: async (res) => {
        if (!res.code) {
          wx.showToast({ title: '登录失败，请重试', icon: 'none' })
          return
        }
        try {
          const user = await loginWithWechatCode(res.code)
          this.setData({
            isLoggedIn: true,
            nickName: user.nickname || '邻里用户',
            avatarText: (user.nickname || '邻').slice(0, 1),
            loginButtonText: '刷新登录',
          })
          await this.refreshPageState()
          wx.showToast({ title: '登录已同步后端', icon: 'none' })
        } catch (_) {
          wx.showToast({ title: '登录接口调用失败', icon: 'none' })
        }
      },
      fail: () => {
        wx.showToast({ title: '未获取到登录凭证', icon: 'none' })
      },
    })
  },
  onProfileNote() {
    wx.showModal({
      title: '账号说明',
      content: '当前演示版已接入微信登录凭证获取。真实头像、昵称、订单和会员信息需要后端完成账号体系后再联调。',
      showCancel: false,
    })
  },
  onStatTap(e: WechatMiniprogram.TouchEvent) {
    const label = e.currentTarget.dataset.label as string
    wx.showToast({ title: `${label}列表待接入`, icon: 'none' })
  },
  onOrderTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    if (!id) {
      return
    }
    wx.navigateTo({ url: `/pages/order-detail/order-detail?id=${encodeURIComponent(id)}` })
  },
  onHistoryTap(e: WechatMiniprogram.TouchEvent) {
    const name = e.currentTarget.dataset.name as string
    wx.showToast({ title: `常买：${name}`, icon: 'none' })
  },
  onMenuTap(e: WechatMiniprogram.TouchEvent) {
    const action = e.currentTarget.dataset.action as MenuAction
    if (action === 'address') {
      wx.navigateTo({ url: '/pages/address-book/address-book' })
      return
    }
    if (action === 'orders') {
      wx.navigateTo({ url: '/pages/order-list/order-list' })
      return
    }
    if (action === 'rider') {
      wx.navigateTo({ url: '/pages/rider-home/rider-home' })
      return
    }
    if (action === 'support') {
      wx.showModal({
        title: '联系客服',
        content: '这里适合接入微信客服、客服电话或售后工单。',
        showCancel: false,
      })
      return
    }
    wx.showToast({ title: '该功能待接入', icon: 'none' })
  },
})
