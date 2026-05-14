const API_BASE_URL = 'http://localhost:3000/api'
const CART_STORAGE_KEY = 'storeCartDraft'

export type GoodsTag = 'new' | 'hot' | 'promo' | 'regular'

export type GoodsItem = {
  id: string
  skuId?: string
  name: string
  spec: string
  desc: string
  price: string
  badge: string
  cover: string
  tags: GoodsTag[]
  count?: number
}

export type StoreSection = {
  id: string
  name: string
  hint: string
  desc: string
  anchor: string
  goods: GoodsItem[]
}

export type CheckoutCartItem = {
  id: string
  skuId?: string
  name: string
  spec: string
  count: number
  price: string
  amount: string
}

function request<T>(options: WechatMiniprogram.RequestOption) {
  return new Promise<T>((resolve, reject) => {
    wx.request({
      ...options,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
          return
        }
        const data = (res.data || {}) as {
          message?: string | string[]
          error?: string
          statusCode?: number
        }
        let message = `Request failed with status ${res.statusCode}`
        if (Array.isArray(data.message) && data.message.length) {
          message = data.message.join('; ')
        } else if (typeof data.message === 'string' && data.message.trim()) {
          message = data.message.trim()
        } else if (typeof data.error === 'string' && data.error.trim()) {
          message = data.error.trim()
        }
        reject(new Error(message))
      },
      fail: (err) => {
        const detail = typeof err?.errMsg === 'string' ? err.errMsg : 'unknown request error'
        reject(new Error(detail))
      },
    })
  })
}

export async function fetchStoreCatalog(): Promise<StoreSection[]> {
  const res = await request<{ items: StoreSection[] }>({
    url: `${API_BASE_URL}/store/catalog`,
    method: 'GET',
  })

  return Array.isArray(res.items) ? res.items : []
}

export function readCartDraft() {
  try {
    const raw = wx.getStorageSync(CART_STORAGE_KEY) || null
    if (!raw?.summaryItems || !Array.isArray(raw.summaryItems)) {
      return raw
    }
    return {
      ...raw,
      summaryItems: raw.summaryItems.map((item: Partial<CheckoutCartItem>) => ({
        id: String(item.id || ''),
        skuId: item.skuId,
        name: String(item.name || ''),
        spec: String(item.spec || '默认规格'),
        count: Number(item.count || 0),
        price: String(item.price || '¥0'),
        amount: String(item.amount || '0.00'),
      })),
    }
  } catch (_) {
    return null
  }
}

export function writeCartDraft(items: Record<string, number>, summaryItems: CheckoutCartItem[]) {
  try {
    wx.setStorageSync(CART_STORAGE_KEY, { items, summaryItems, savedAt: Date.now() })
  } catch (_) {
    // ignore
  }
}

export function clearCartDraft() {
  try {
    wx.removeStorageSync(CART_STORAGE_KEY)
  } catch (_) {
    // ignore
  }
}

export async function createStoreOrder(payload: {
  addressId: string
  remark?: string
  items: CheckoutCartItem[]
}) {
  const items = payload.items.map((item) => {
    const nextItem: {
      productId: string
      productName: string
      skuName: string
      unitPrice: string
      quantity: number
      skuId?: string
    } = {
      productId: item.id,
      productName: item.name,
      skuName: item.spec || '默认规格',
      unitPrice: item.price.replace('¥', ''),
      quantity: item.count,
    }

    if (item.skuId) {
      nextItem.skuId = item.skuId
    }

    return nextItem
  })

  const data: {
    addressId: string
    items: typeof items
    remark?: string
  } = {
    addressId: payload.addressId,
    items,
  }

  if (payload.remark?.trim()) {
    data.remark = payload.remark.trim()
  }

  const res = await request<{ item: { id: string; orderNo: string; status: string } }>({
    url: `${API_BASE_URL}/orders/store`,
    method: 'POST',
    data,
  })

  return res.item
}
