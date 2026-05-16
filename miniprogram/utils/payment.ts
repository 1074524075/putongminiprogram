import { request } from './request'

export async function createPayment(bizType: 'store_order' | 'service_order', bizOrderId: string) {
  return request<{
    item: {
      id: string
      payNo: string
      bizType: string
      bizOrderId: string
      amount: number
      status: string
      mockPaySupported: boolean
    }
  }>({
    path: '/payments',
    method: 'POST',
    data: {
      bizType,
      bizOrderId,
    },
  })
}

export async function confirmMockPayment(paymentId: string) {
  return request<{
    item: {
      id: string
      status: string
      paidAt: string
      thirdPartyTradeNo: string
    }
  }>({
    path: `/payments/${encodeURIComponent(paymentId)}/mock-confirm`,
    method: 'PATCH',
    data: {},
  })
}
