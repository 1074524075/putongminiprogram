export function normalizePublicBaseUrl(value?: string | null) {
  return (value || '').trim().replace(/\/+$/, '')
}

export function resolvePublicBaseUrl(params: {
  configured?: string | null
  protocol?: string | null
  host?: string | null
}) {
  const configured = normalizePublicBaseUrl(params.configured)
  if (configured) {
    return configured
  }

  const protocol = (params.protocol || 'https').trim()
  const host = (params.host || '').trim()
  if (!host) {
    return ''
  }

  return `${protocol}://${host}`.replace(/\/+$/, '')
}

export function buildPublicUrl(baseUrl: string, path: string) {
  if (!baseUrl) {
    return path.startsWith('/') ? path : `/${path}`
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${normalizedPath}`
}
