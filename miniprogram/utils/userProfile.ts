const API_BASE_URL = 'http://localhost:3000/api'
const PROFILE_STORAGE_KEY = 'profileCenterState'

type RequestMethod = 'GET' | 'POST'

export type LoginUser = {
  userId: string
  openId: string
  nickname: string
  avatarUrl: string
  loginAt: string
  createdAt: string
}

export type ProfileSummary = {
  user: {
    id: string
    nickname: string
    avatarUrl: string
    loginHint: string
  }
  stats: Array<{ label: string; value: string }>
  recentOrders: Array<{ id: string; title: string; status: string; meta: string }>
  historyGoods: Array<{ id: string; name: string; extra: string }>
}

function request<T>(method: RequestMethod, path: string, data?: Record<string, unknown>) {
  return new Promise<T>((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${path}`,
      method,
      data,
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

export function getStoredProfileState() {
  try {
    return wx.getStorageSync(PROFILE_STORAGE_KEY) || null
  } catch (_) {
    return null
  }
}

export function saveStoredProfileState(nextState: Record<string, unknown>) {
  try {
    wx.setStorageSync(PROFILE_STORAGE_KEY, nextState)
  } catch (_) {
    // ignore
  }
}

export async function loginWithWechatCode(code: string): Promise<LoginUser> {
  const res = await request<{ item: LoginUser; token: string; mode: string }>('POST', '/auth/wechat-login', { code })

  saveStoredProfileState({
    isLoggedIn: true,
    loginAt: Date.now(),
    nickName: res.item.nickname,
    userId: res.item.userId,
    openId: res.item.openId,
    token: res.token,
    mode: res.mode,
  })

  return res.item
}

export async function fetchProfileSummary(): Promise<ProfileSummary> {
  const profile = getStoredProfileState()
  const userId = typeof profile?.userId === 'string' ? profile.userId : ''
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
  const res = await request<{ item: ProfileSummary }>('GET', `/users/profile-summary${query}`)
  return res.item
}
