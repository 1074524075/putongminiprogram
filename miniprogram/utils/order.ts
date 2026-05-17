import { request } from './request'

export type OrderSummary = {
  id: string
  bizType: 'store' | 'service'
  orderNo: string
  title: string
  status: string
  statusText: string
  itemCount: number
  payableAmount: number
  createdAt: string
  createdAtText: string
  canPay: boolean
  canRefund: boolean
}

export type OrderDetail = {
  id: string
  bizType: 'store' | 'service'
  orderNo: string
  title: string
  status: string
  statusText: string
  goodsAmount: number
  deliveryFee: number
  payableAmount: number
  createdAt: string
  createdAtText: string
  addressText: string
  contactPhone: string
  remark: string
  canPay: boolean
  canConfirmReceipt: boolean
  canApplyRefund: boolean
  bizActionText: string
  refund: null | {
    id: string
    refundNo: string
    status: string
    statusText: string
    reason: string
    refundAmount: number
    appliedAt: string
    appliedAtText: string
    completedAt: string
    completedAtText: string
  }
  items: Array<{
    id: string
    productName: string
    skuName: string
    unitPrice: number
    quantity: number
    totalAmount: number
  }>
}

function formatDate(iso: string) {
  const date = new Date(iso)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  return `${month}-${day} ${hour}:${minute}`
}

function formatStatus(status: string) {
  if (status === 'pending_payment') {
    return '待支付'
  }
  if (status === 'paid') {
    return '待处理'
  }
  if (status === 'accepted') {
    return '已接单'
  }
  if (status === 'pending_accept') {
    return '待接单'
  }
  if (status === 'processing' || status === 'picking') {
    return status === 'picking' ? '采购中' : '处理中'
  }
  if (status === 'delivering') {
    return '配送中'
  }
  if (status === 'delivered') {
    return '待收货'
  }
  if (status === 'completed') {
    return '已完成'
  }
  if (status === 'cancelled') {
    return '已取消'
  }
  if (status === 'refund_pending') {
    return '退款处理中'
  }
  if (status === 'refunded') {
    return '已退款'
  }
  return status || '未知状态'
}

function formatRefundStatus(status: string) {
  if (status === 'pending') {
    return '退款申请已提交'
  }
  if (status === 'approved') {
    return '退款审核通过'
  }
  if (status === 'rejected') {
    return '退款已拒绝'
  }
  if (status === 'completed') {
    return '退款已完成'
  }
  return status || '未知状态'
}

function normalizeSummary(item: Record<string, unknown>): OrderSummary {
  const createdAt = String(item.createdAt || new Date().toISOString())
  const status = String(item.status || '')
  const amount = item.payableAmount != null ? item.payableAmount : item.feeAmount != null ? item.feeAmount : 0
  return {
    id: String(item.id || ''),
    bizType: item.bizType === 'service' ? 'service' : 'store',
    orderNo: String(item.orderNo || ''),
    title: String(item.title || '订单'),
    status,
    statusText: formatStatus(status),
    itemCount: Number(item.itemCount || 0),
    payableAmount: Number(amount || 0),
    createdAt,
    createdAtText: String(item.createdAtText || formatDate(createdAt)),
    canPay: status === 'pending_payment',
    canRefund: ['paid', 'accepted', 'processing', 'picking', 'delivering', 'delivered', 'completed'].includes(status),
  }
}

export async function fetchOrders(): Promise<OrderSummary[]> {
  const [storeRes, serviceRes] = await Promise.all([
    request<{ items: Array<Record<string, unknown>> }>({ path: '/orders/store' }),
    request<{ items: Array<Record<string, unknown>> }>({ path: '/service-orders' }),
  ])

  const items = [...(storeRes.items || []), ...(serviceRes.items || [])]
    .map(normalizeSummary)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return items
}

export async function fetchOrderDetail(id: string, bizType: 'store' | 'service'): Promise<OrderDetail> {
  const path = bizType === 'service' ? `/service-orders/${encodeURIComponent(id)}` : `/orders/${encodeURIComponent(id)}`
  const res = await request<{ item: Record<string, unknown> }>({ path })
  const item = res.item || {}
  const address = (item.address || {}) as Record<string, unknown>
  const rows = Array.isArray(item.items) ? item.items as Array<Record<string, unknown>> : []
  const firstRow = rows[0] || null
  const createdAt = String(item.createdAt || new Date().toISOString())
  const isService = bizType === 'service'
  const status = String(item.status || '')
  const refundRaw = (item.refund || null) as Record<string, unknown> | null

  return {
    id: String(item.id || ''),
    bizType,
    orderNo: String(item.orderNo || ''),
    title: String(item.title || (firstRow && firstRow.productName ? `帮买 · ${String(firstRow.productName)}` : '订单')),
    status,
    statusText: formatStatus(status),
    goodsAmount: Number(item.goodsAmount || item.feeAmount || 0),
    deliveryFee: Number(item.deliveryFee || 0),
    payableAmount: Number(item.payableAmount || item.feeAmount || 0),
    createdAt,
    createdAtText: String(item.createdAtText || formatDate(createdAt)),
    canPay: status === 'pending_payment',
    canConfirmReceipt: !isService && Boolean(item.canConfirmReceipt),
    canApplyRefund: !isService && Boolean(item.canApplyRefund),
    bizActionText: isService
      ? status === 'accepted'
        ? '服务人员已接单'
        : status === 'processing'
          ? '服务处理中'
          : status === 'completed'
            ? '服务已完成'
            : status === 'cancelled'
              ? '订单已取消'
              : status === 'pending_payment'
                ? '等待支付后进入服务流程'
                : status === 'paid'
                  ? '待后台接单'
                  : status === 'refund_pending'
                    ? '退款申请处理中'
                    : status === 'refunded'
                      ? '订单已退款'
                      : ''
      : status === 'accepted'
        ? '商家已接单'
        : status === 'delivering'
          ? '商品配送中'
          : status === 'delivered'
            ? '商品已送达，请确认收货'
          : status === 'completed'
            ? '订单已完成'
            : status === 'cancelled'
              ? '订单已取消'
              : status === 'pending_payment'
                ? '等待支付后进入履约流程'
                : status === 'paid'
                  ? '待后台接单'
                  : status === 'refund_pending'
                    ? '退款申请处理中'
                    : status === 'refunded'
                      ? '订单已退款'
                      : '',
    addressText: isService
      ? [String(item.community || ''), String(item.building || ''), String(item.dropoffHint || '')]
          .filter(Boolean)
          .join(' ')
      : address.id
        ? `${String(address.region || '')} ${String(address.detail || '')}`.trim()
        : '暂无配送地址',
    contactPhone: String(item.contactPhone || ''),
    remark: String(item.remark || ''),
    refund: refundRaw
      ? {
          id: String(refundRaw.id || ''),
          refundNo: String(refundRaw.refundNo || ''),
          status: String(refundRaw.status || ''),
          statusText: formatRefundStatus(String(refundRaw.status || '')),
          reason: String(refundRaw.reason || ''),
          refundAmount: Number(refundRaw.refundAmount || 0),
          appliedAt: String(refundRaw.appliedAt || ''),
          appliedAtText: refundRaw.appliedAt ? formatDate(String(refundRaw.appliedAt)) : '',
          completedAt: String(refundRaw.completedAt || ''),
          completedAtText: refundRaw.completedAt ? formatDate(String(refundRaw.completedAt)) : '',
        }
      : null,
    items: isService
      ? [
          {
            id: String(item.id || ''),
            productName: String(item.title || '服务订单'),
            skuName: [
              String(item.pickupPoint || ''),
              String(item.pickupCode || ''),
              String(item.timeSlot || ''),
              String(item.trashType || ''),
            ]
              .filter(Boolean)
              .join(' · ') || '服务内容待处理',
            unitPrice: Number(item.feeAmount || 0),
            quantity: 1,
            totalAmount: Number(item.feeAmount || 0),
          },
        ]
      : rows.map((row) => ({
          id: String(row.id || ''),
          productName: String(row.productName || ''),
          skuName: String(row.skuName || '默认规格'),
          unitPrice: Number(row.unitPrice || 0),
          quantity: Number(row.quantity || 0),
          totalAmount: Number(row.totalAmount || 0),
        })),
  }
}

export async function applyOrderRefund(id: string, reason: string) {
  const res = await request<{
    item: {
      orderId: string
      orderStatus: string
      reused: boolean
      refund: {
        id: string
        refundNo: string
        status: string
        reason: string
        refundAmount: number
        appliedAt: string
        completedAt: string
      }
    }
  }>({
    path: `/orders/${encodeURIComponent(id)}/refund`,
    method: 'POST',
    data: { reason },
  })

  return res.item
}

export async function confirmOrderReceipt(id: string) {
  const res = await request<{
    item: {
      id: string
      orderNo: string
      status: string
    }
  }>({
    path: `/orders/${encodeURIComponent(id)}/confirm-receipt`,
    method: 'PATCH',
    data: {},
  })

  return res.item
}
