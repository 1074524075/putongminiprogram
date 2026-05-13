const API_BASE_URL = 'http://localhost:3000/api'
const CART_STORAGE_KEY = 'storeCartDraft'
const PROFILE_STORAGE_KEY = 'profileCenterState'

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
        reject(new Error(`Request failed with status ${res.statusCode}`))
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
    return wx.getStorageSync(CART_STORAGE_KEY) || null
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

function getCurrentUserId() {
  try {
    const raw = wx.getStorageSync(PROFILE_STORAGE_KEY)
    return typeof raw?.userId === 'string' ? raw.userId : ''
  } catch (_) {
    return ''
  }
}

export async function createStoreOrder(payload: {
  addressId: string
  remark?: string
  items: CheckoutCartItem[]
}) {
  const userId = getCurrentUserId()
  const res = await request<{ item: { id: string; orderNo: string; status: string } }>({
    url: `${API_BASE_URL}/orders/store`,
    method: 'POST',
    data: {
      userId: userId || undefined,
      addressId: payload.addressId,
      remark: payload.remark || '',
      items: payload.items.map((item) => ({
        productId: item.id,
        skuId: item.skuId || '',
        productName: item.name,
        skuName: item.spec,
        unitPrice: item.price.replace('¥', ''),
        quantity: item.count,
      })),
    },
  })

  return res.item
}
