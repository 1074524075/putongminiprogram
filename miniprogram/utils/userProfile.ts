import { request } from './request'
const PROFILE_STORAGE_KEY = 'profileCenterState'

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

export type UserRoles = {
  userId: string
  roles: string[]
  isRider: boolean
  riderProfile: null | {
    id: string
    name: string
    mobile: string
    status: string
    vehicleType: string
  }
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
  const res = await request<{ item: LoginUser; token: string; mode: string }>({
    path: '/auth/wechat-login',
    method: 'POST',
    data: { code },
  })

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
  const res = await request<{ item: ProfileSummary }>({
    path: '/users/profile-summary',
    method: 'GET',
  })
  return res.item
}

export async function fetchUserRoles(): Promise<UserRoles> {
  const res = await request<{ item: UserRoles }>({
    path: '/users/me/roles',
    method: 'GET',
  })
  return res.item
}
