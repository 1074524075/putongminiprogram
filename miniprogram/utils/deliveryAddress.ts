export type DeliveryAddress = {
  id?: string
  contactName: string
  phone: string
  region: string
  detail: string
  tag: string
  isDefault?: boolean
}

const API_BASE_URL = 'http://localhost:3000/api'

function request<T>(options: WechatMiniprogram.RequestOption) {
  return new Promise<T>((resolve, reject) => {
    wx.request({
      ...options,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
          return
        }
        reject(new Error(`Request failed with status ${res.statusCode}`))
      },
      fail: (err) => {
        const detail = typeof err?.errMsg === 'string' ? err.errMsg : 'unknown request error'
        reject(new Error(detail))
      },
    })
  })
}

function mapAddress(item: Record<string, unknown>): DeliveryAddress {
  return {
    id: String(item.id ?? ''),
    contactName: String(item.contactName ?? ''),
    phone: String(item.phone ?? ''),
    region: String(item.region ?? ''),
    detail: String(item.detail ?? ''),
    tag: String(item.tag ?? ''),
    isDefault: Boolean(item.isDefault),
  }
}

export async function fetchDeliveryAddresses(): Promise<DeliveryAddress[]> {
  const res = await request<{ items: Array<Record<string, unknown>> }>({
    url: `${API_BASE_URL}/addresses`,
    method: 'GET',
  })

  return (res.items || []).map(mapAddress)
}

export async function fetchDeliveryAddressById(id: string): Promise<DeliveryAddress | null> {
  const res = await request<{ item: Record<string, unknown> }>({
    url: `${API_BASE_URL}/addresses/${encodeURIComponent(id)}`,
    method: 'GET',
  })

  return res.item ? mapAddress(res.item) : null
}

export async function fetchDefaultDeliveryAddress(): Promise<DeliveryAddress | null> {
  const list = await fetchDeliveryAddresses()
  return list.find((item) => item.isDefault) || list[0] || null
}

export async function createDeliveryAddress(addr: DeliveryAddress): Promise<DeliveryAddress> {
  const res = await request<{ item: Record<string, unknown> }>({
    url: `${API_BASE_URL}/addresses`,
    method: 'POST',
    data: {
      contactName: addr.contactName,
      mobile: addr.phone,
      regionText: addr.region,
      addressDetail: addr.detail,
      tag: addr.tag,
      isDefault: addr.isDefault ?? false,
    },
  })

  return mapAddress(res.item)
}

export async function updateDeliveryAddress(id: string, addr: DeliveryAddress): Promise<DeliveryAddress> {
  const res = await request<{ item: Record<string, unknown> }>({
    url: `${API_BASE_URL}/addresses/${encodeURIComponent(id)}`,
    method: 'PATCH',
    data: {
      contactName: addr.contactName,
      mobile: addr.phone,
      regionText: addr.region,
      addressDetail: addr.detail,
      tag: addr.tag,
      isDefault: addr.isDefault ?? false,
    },
  })

  return mapAddress(res.item)
}

export async function setDefaultDeliveryAddress(id: string): Promise<void> {
  await request({
    url: `${API_BASE_URL}/addresses/${encodeURIComponent(id)}/default`,
    method: 'PATCH',
  })
}

export async function deleteDeliveryAddress(id: string): Promise<void> {
  await request({
    url: `${API_BASE_URL}/addresses/${encodeURIComponent(id)}`,
    method: 'DELETE',
  })
}

export function formatAddressSummary(addr: DeliveryAddress | null): string {
  if (!addr) {
    return '点击设置配送地址'
  }
  const parts = [addr.region, addr.detail].map((s) => s.trim()).filter(Boolean)
  if (parts.length === 0) {
    return '点击设置配送地址'
  }
  const line = parts.join(' ')
  if (line.length <= 36) {
    return line
  }
  return `${line.slice(0, 36)}…`
}
