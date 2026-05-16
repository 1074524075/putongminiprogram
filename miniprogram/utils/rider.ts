import { request } from './request'

export type RiderProfile = {
  id: string
  name: string
  mobile: string
  status: string
  vehicleType: string
  notes: string
}

export type RiderOrderSummary = {
  id: string
  bizType: 'store' | 'service'
  orderNo: string
  title: string
  status: string
  statusText: string
  statusHint: string
  contactName: string
  contactPhone: string
  addressText: string
  createdAt: string
  createdAtText: string
}

export type RiderOrderDetail = {
  id: string
  bizType: 'store' | 'service'
  orderNo: string
  title: string
  status: string
  statusText: string
  contactName: string
  contactPhone: string
  addressText: string
  remark: string
  createdAtText: string
  items: Array<{ id: string; productName: string; skuName: string; quantity: number }>
  actionLabel: string
  nextStatus: '' | 'accepted' | 'delivering' | 'delivered' | 'processing' | 'completed'
}

function formatStatus(status: string) {
  if (status === 'pending_payment') return '待支付'
  if (status === 'paid') return '待接单'
  if (status === 'accepted') return '已接单'
  if (status === 'delivering') return '配送中'
  if (status === 'delivered') return '已送达'
  if (status === 'processing') return '服务中'
  if (status === 'completed') return '已完成'
  if (status === 'cancelled') return '已取消'
  if (status === 'refund_pending') return '退款处理中'
  if (status === 'refunded') return '已退款'
  return status || '未知状态'
}

function buildAction(status: string, bizType: 'store' | 'service') {
  if (bizType === 'store') {
    if (status === 'paid') return { label: '确认接单', nextStatus: 'accepted' as const }
    if (status === 'accepted') return { label: '开始配送', nextStatus: 'delivering' as const }
    if (status === 'delivering') return { label: '已送达', nextStatus: 'delivered' as const }
  } else {
    if (status === 'paid') return { label: '确认接单', nextStatus: 'accepted' as const }
    if (status === 'accepted') return { label: '开始服务', nextStatus: 'processing' as const }
    if (status === 'processing') return { label: '完成服务', nextStatus: 'completed' as const }
  }
  return { label: '', nextStatus: '' as const }
}

function buildStatusHint(status: string, bizType: 'store' | 'service') {
  if (bizType === 'store') {
    if (status === 'paid') return '后台已经把这单派给你，等待你确认接单。'
    if (status === 'accepted') return '你已确认接单，下一步应开始配送。'
    if (status === 'delivering') return '商品正在配送途中，到达后请点击“已送达”。'
    if (status === 'delivered') return '你已确认送达，等待用户确认收货。'
    if (status === 'completed') return '用户已确认收货，订单已完成。'
  } else {
    if (status === 'paid') return '后台已经把这单派给你，等待你确认接单。'
    if (status === 'accepted') return '你已确认接单，下一步应开始服务。'
    if (status === 'processing') return '服务进行中，完成后请提交完结。'
    if (status === 'completed') return '服务已完成。'
  }
  return ''
}

export async function fetchRiderProfile(): Promise<RiderProfile> {
  const res = await request<{ item: RiderProfile }>({ path: '/rider/profile' })
  return res.item
}

export async function fetchRiderOrders(): Promise<RiderOrderSummary[]> {
  const [storeRes, serviceRes] = await Promise.all([
    request<{ items: Array<Record<string, unknown>> }>({ path: '/rider/orders' }),
    request<{ items: Array<Record<string, unknown>> }>({ path: '/rider/service-orders' }),
  ])

  const normalize = (item: Record<string, unknown>, bizType: 'store' | 'service'): RiderOrderSummary => {
    const createdAt = String(item.createdAt || new Date().toISOString())
    return {
      id: String(item.id || ''),
      bizType,
      orderNo: String(item.orderNo || ''),
      title: String(item.title || '订单'),
      status: String(item.status || ''),
      statusText: formatStatus(String(item.status || '')),
      statusHint: buildStatusHint(String(item.status || ''), bizType),
      contactName: String(item.contactName || ''),
      contactPhone: String(item.contactPhone || ''),
      addressText: String(item.addressText || ''),
      createdAt,
      createdAtText: String(item.createdAtText || ''),
    }
  }

  return [
    ...(storeRes.items || []).map((item) => normalize(item, 'store')),
    ...(serviceRes.items || []).map((item) => normalize(item, 'service')),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function fetchRiderOrderDetail(id: string, bizType: 'store' | 'service'): Promise<RiderOrderDetail> {
  const path = bizType === 'store' ? `/rider/orders/${encodeURIComponent(id)}` : `/rider/service-orders/${encodeURIComponent(id)}`
  const res = await request<{ item: Record<string, unknown> }>({ path })
  const item = res.item || {}
  const status = String(item.status || '')
  const action = buildAction(status, bizType)
  const items = Array.isArray(item.items) ? item.items as Array<Record<string, unknown>> : []

  return {
    id: String(item.id || ''),
    bizType,
    orderNo: String(item.orderNo || ''),
    title: String(item.title || '订单'),
    status,
    statusText: formatStatus(status),
    contactName: String(item.contactName || ''),
    contactPhone: String(item.contactPhone || ''),
    addressText: String(item.addressText || ''),
    remark: String(item.remark || ''),
    createdAtText: String(item.createdAtText || ''),
    items: bizType === 'store'
      ? items.map((row) => ({
          id: String(row.id || ''),
          productName: String(row.productName || ''),
          skuName: String(row.skuName || ''),
          quantity: Number(row.quantity || 0),
        }))
      : [
          {
            id: String(item.id || ''),
            productName: String(item.title || '服务订单'),
            skuName: String(item.addressText || ''),
            quantity: 1,
          },
        ],
    actionLabel: action.label,
    nextStatus: action.nextStatus,
  }
}

export async function updateRiderOrderStatus(
  id: string,
  bizType: 'store' | 'service',
  nextStatus: 'accepted' | 'delivering' | 'delivered' | 'processing' | 'completed',
) {
  const path = bizType === 'store' ? `/rider/orders/${encodeURIComponent(id)}/status` : `/rider/service-orders/${encodeURIComponent(id)}/status`
  return request<{ item: { id: string; orderNo: string; status: string } }>({
    path,
    method: 'PATCH',
    data: { nextStatus },
  })
}
