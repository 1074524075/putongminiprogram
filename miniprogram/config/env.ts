const DEFAULT_LOCAL_API_BASE_URL = 'http://localhost:3000/api'
const DEFAULT_CLOUDBASE_SERVICE = 'putong-backend'
const DEFAULT_CLOUDBASE_PATH = '/api'

type RuntimeMode = 'cloud' | 'http'

function normalizeBaseUrl(value?: string) {
  const raw = (value || '').trim()
  if (!raw) {
    return DEFAULT_LOCAL_API_BASE_URL
  }
  return raw.replace(/\/+$/, '')
}

function readAccountEnvVersion() {
  try {
    const getAccountInfoSync = wx.getAccountInfoSync
    if (typeof getAccountInfoSync !== 'function') {
      return 'develop'
    }
    const accountInfo = getAccountInfoSync()
    return accountInfo && accountInfo.miniProgram && accountInfo.miniProgram.envVersion
      ? accountInfo.miniProgram.envVersion
      : 'develop'
  } catch (_) {
    return 'develop'
  }
}

function readStorageString(key: string) {
  try {
    const value = wx.getStorageSync(key)
    return typeof value === 'string' ? value.trim() : ''
  } catch (_) {
    return ''
  }
}

function readCustomApiBaseUrl() {
  const envVersion = readAccountEnvVersion()
  if (envVersion === 'release') {
    return ''
  }
  return readStorageString('putongApiBaseUrl')
}

function readCloudEnabled() {
  const envVersion = readAccountEnvVersion()
  if (envVersion === 'release') {
    return true
  }
  const custom = readStorageString('putongUseCloud')
  if (!custom) {
    return true
  }
  return custom !== 'false' && custom !== '0' && custom !== 'off'
}

function readCloudEnvId() {
  return readStorageString('putongCloudEnvId')
}

function readCloudService() {
  return readStorageString('putongCloudService') || DEFAULT_CLOUDBASE_SERVICE
}

function readCloudApiPath() {
  const value = readStorageString('putongCloudApiPath') || DEFAULT_CLOUDBASE_PATH
  return value.startsWith('/') ? value.replace(/\/+$/, '') || '/' : `/${value.replace(/\/+$/, '')}`
}

export const CLOUD_ENABLED = readCloudEnabled()
export const CLOUD_ENV_ID = readCloudEnvId()
export const CLOUD_SERVICE = readCloudService()
export const CLOUD_API_PATH = readCloudApiPath()
export const API_BASE_URL = normalizeBaseUrl(readCustomApiBaseUrl())
export const API_RUNTIME_MODE: RuntimeMode = CLOUD_ENABLED ? 'cloud' : 'http'
export const API_ENV_HINT = API_RUNTIME_MODE === 'cloud'
  ? `cloud://${CLOUD_ENV_ID || '未配置环境'}/${CLOUD_SERVICE}${CLOUD_API_PATH}`
  : API_BASE_URL
