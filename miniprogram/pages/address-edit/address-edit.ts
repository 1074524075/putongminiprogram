import {
  createDeliveryAddress,
  fetchDeliveryAddressById,
  type DeliveryAddress,
  updateDeliveryAddress,
} from '../../utils/deliveryAddress'

const emptyForm: DeliveryAddress = {
  contactName: '',
  phone: '',
  region: '',
  detail: '',
  tag: '家',
  isDefault: false,
}

Page({
  data: {
    addressId: '',
    form: { ...emptyForm },
    tagOptions: ['家', '公司', '学校', '其他'],
    tagIndex: 0,
    loading: false,
    isEditMode: false,
  },
  onLoad(options: Record<string, string>) {
    void this.initPage(options)
  },
  async initPage(options: Record<string, string>) {
    const addressId = options.id ? decodeURIComponent(options.id) : ''
    if (!addressId) {
      this.setData({
        addressId: '',
        form: { ...emptyForm },
        tagIndex: 0,
        isEditMode: false,
      })
      return
    }

    this.setData({ loading: true, addressId, isEditMode: true })
    try {
      const saved = await fetchDeliveryAddressById(addressId)
      if (!saved) {
        wx.showToast({ title: '地址不存在', icon: 'none' })
        return
      }
      const idx = this.data.tagOptions.indexOf(saved.tag)
      this.setData({
        form: { ...saved },
        tagIndex: idx >= 0 ? idx : 0,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '地址读取失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
  onFieldInput(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as string
    if (!field) {
      return
    }
    this.setData({ [`form.${field}`]: e.detail.value })
  },
  onTagChange(e: WechatMiniprogram.PickerChange) {
    const index = Number(e.detail.value)
    const tag = this.data.tagOptions[index] || '家'
    this.setData({
      tagIndex: Number.isNaN(index) ? 0 : index,
      'form.tag': tag,
    })
  },
  onDefaultChange(e: WechatMiniprogram.SwitchChange) {
    this.setData({
      'form.isDefault': !!e.detail.value,
    })
  },
  async onSave() {
    const form = this.data.form as DeliveryAddress
    const phone = (form.phone || '').trim()
    const detail = (form.detail || '').trim()
    if (!phone) {
      wx.showToast({ title: '请填写手机号', icon: 'none' })
      return
    }
    if (!detail) {
      wx.showToast({ title: '请填写详细地址', icon: 'none' })
      return
    }
    const payload: DeliveryAddress = {
      contactName: (form.contactName || '').trim(),
      phone,
      region: (form.region || '').trim(),
      detail,
      tag: (form.tag || '家').trim() || '家',
      isDefault: !!form.isDefault,
    }
    this.setData({ loading: true })
    try {
      if (this.data.addressId) {
        await updateDeliveryAddress(this.data.addressId, payload)
      } else {
        const created = await createDeliveryAddress(payload)
        this.setData({ addressId: created.id || '', isEditMode: true })
      }
      wx.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 400)
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      wx.showToast({ title: message.slice(0, 20), icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
})
