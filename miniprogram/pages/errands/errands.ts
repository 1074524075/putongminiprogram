import { createServiceOrder } from '../../utils/serviceOrder'

type ServiceType = 'express' | 'food' | 'trash'

const TITLES: Record<ServiceType, string> = {
  express: '帮取快递',
  food: '帮取外卖',
  trash: '帮扔垃圾',
}

const DEFAULT_FORM = {
  community: '',
  building: '',
  pickupPoint: '',
  pickupCode: '',
  dropoffHint: '',
  orderInfo: '',
  trashType: '',
  timeSlot: '',
  contactPhone: '',
  remark: '',
}

function normalizeType(raw?: string): ServiceType {
  if (raw === 'food' || raw === 'trash') {
    return raw
  }
  return 'express'
}

Page({
  data: {
    serviceType: 'express' as ServiceType,
    currentTitle: TITLES.express,
    form: { ...DEFAULT_FORM },
    submitting: false,
  },
  onLoad(options: Record<string, string>) {
      const serviceType = normalizeType(options.type)
      this.setData({
        serviceType,
        currentTitle: TITLES[serviceType],
        form: { ...DEFAULT_FORM },
      })
  },
  onTypeChange(e: WechatMiniprogram.TouchEvent) {
      const serviceType = normalizeType(e.currentTarget.dataset.type as string | undefined)
      this.setData({
        serviceType,
        currentTitle: TITLES[serviceType],
      })
  },
  onFieldInput(e: WechatMiniprogram.Input) {
      const field = e.currentTarget.dataset.field as string
      if (!field) {
        return
      }
      this.setData({
        [`form.${field}`]: e.detail.value,
      })
  },
  async onSubmit() {
      const { form, serviceType } = this.data
      const community = (form.community || '').trim()
      const phone = (form.contactPhone || '').trim()
      if (!community || !phone) {
        wx.showToast({ title: '请填写小区地址与联系电话', icon: 'none' })
        return
      }
      if (serviceType === 'express') {
        if (!(form.pickupPoint || '').trim() || !(form.pickupCode || '').trim()) {
          wx.showToast({ title: '请填写取件位置与取件码', icon: 'none' })
          return
        }
      }
      if (serviceType === 'food') {
        if (!(form.building || '').trim() || !(form.dropoffHint || '').trim()) {
          wx.showToast({ title: '请填写楼栋与外卖放置位置', icon: 'none' })
          return
        }
      }
      if (serviceType === 'trash') {
        if (!(form.trashType || '').trim() || !(form.timeSlot || '').trim()) {
          wx.showToast({ title: '请填写垃圾类型与上门时段', icon: 'none' })
          return
        }
      }
      this.setData({ submitting: true })
      try {
        const result = await createServiceOrder({
          serviceTypeCode: serviceType,
          community,
          building: (form.building || '').trim(),
          pickupPoint: (form.pickupPoint || '').trim(),
          pickupCode: (form.pickupCode || '').trim(),
          dropoffHint: (form.dropoffHint || '').trim(),
          orderInfo: (form.orderInfo || '').trim(),
          trashType: (form.trashType || '').trim(),
          timeSlot: (form.timeSlot || '').trim(),
          contactPhone: phone,
          remark: (form.remark || '').trim(),
        })
        wx.showToast({ title: '已提交服务订单', icon: 'success' })
        this.setData({ form: { ...DEFAULT_FORM } })
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/order-detail/order-detail?id=${encodeURIComponent(result.item.id)}&bizType=service`,
          })
        }, 400)
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交失败'
        wx.showToast({ title: message.slice(0, 20), icon: 'none' })
      } finally {
        this.setData({ submitting: false })
      }
  },
})
