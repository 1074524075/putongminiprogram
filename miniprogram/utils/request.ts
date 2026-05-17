import {
  API_BASE_URL,
  API_RUNTIME_MODE,
  CLOUD_API_PATH,
  CLOUD_ENV_ID,
  CLOUD_SERVICE,
} from '../config/env'

type RequestMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

const PROFILE_STORAGE_KEY = 'profileCenterState'

type RequestOptions = {
  path: string
  method?: RequestMethod
  data?: Record<string, unknown>
  header?: Record<string, string>
}

function getAuthHeader() {
  try {
    const raw = wx.getStorageSync(PROFILE_STORAGE_KEY)
    const token = raw && typeof raw.token === 'string' ? raw.token : ''
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch (_) {
    return {}
  }
}

function readErrorMessage(statusCode: number, payload: unknown) {
  const data = (payload || {}) as {
    message?: string | string[]
    error?: string
  }

  if (Array.isArray(data.message) && data.message.length > 0) {
    return data.message.join('; ')
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message.trim()
  }
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error.trim()
  }
  return `Request failed with status ${statusCode}`
}

function ensureLeadingSlash(path: string) {
  return path.startsWith('/') ? path : `/${path}`
}

function buildContainerPath(path: string) {
  const normalizedPath = ensureLeadingSlash(path)
  if (!CLOUD_API_PATH || CLOUD_API_PATH === '/') {
    return normalizedPath
  }
  return `${CLOUD_API_PATH}${normalizedPath}`
}

function requestByHttp<T>(options: RequestOptions) {
  const normalizedPath = ensureLeadingSlash(options.path)
  return new Promise<T>((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${normalizedPath}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        ...(options.header || {}),
        ...getAuthHeader(),
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
          return
        }
        reject(new Error(readErrorMessage(res.statusCode, res.data)))
      },
      fail: (err) => {
        reject(new Error(err && typeof err.errMsg === 'string' ? err.errMsg : 'unknown request error'))
      },
    })
  })
}

function requestByCloud<T>(options: RequestOptions) {
  if (!wx.cloud) {
    return Promise.reject(new Error('当前基础库不支持云能力，请升级微信开发者工具或基础库'))
  }

  const service = CLOUD_SERVICE.trim()
  if (!service) {
    return Promise.reject(new Error('未配置云托管服务名称 putongCloudService'))
  }

  return new Promise<T>((resolve, reject) => {
    wx.cloud.callContainer({
      config: CLOUD_ENV_ID ? { env: CLOUD_ENV_ID } : undefined,
      path: buildContainerPath(options.path),
      method: options.method || 'GET',
      header: {
        ...(options.header || {}),
        ...getAuthHeader(),
      },
      data: options.data,
      containerConfig: {
        service,
      },
      success: (res) => {
        const statusCode = Number((res && res.statusCode) || 0)
        if (statusCode >= 200 && statusCode < 300) {
          resolve((((res && res.data) || {}) as T))
          return
        }
        reject(new Error(readErrorMessage(statusCode || 500, res && res.data)))
      },
      fail: (err) => {
        reject(new Error(err && typeof err.errMsg === 'string' ? err.errMsg : 'cloud call failed'))
      },
    })
  })
}

export function request<T>(options: RequestOptions) {
  if (API_RUNTIME_MODE === 'cloud') {
    return requestByCloud<T>(options)
  }
  return requestByHttp<T>(options)
}
