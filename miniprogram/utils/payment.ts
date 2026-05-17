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
      payChannel: string
    }
    requestPayment: {
      timeStamp: string
      nonceStr: string
      package: string
      signType: 'RSA'
      paySign: string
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

export async function syncPaymentStatus(paymentId: string) {
  return request<{
    item: {
      id: string
      payNo: string
      bizType: string
      bizOrderId: string
      amount: number
      status: string
      thirdPartyTradeNo: string
      paidAt: string
    }
  }>({
    path: `/payments/${encodeURIComponent(paymentId)}/sync`,
    method: 'POST',
    data: {},
  })
}
