import { request } from './request'

export type ServiceOrderPayload = {
  serviceTypeCode: 'express' | 'food' | 'trash'
  community: string
  building?: string
  pickupPoint?: string
  pickupCode?: string
  dropoffHint?: string
  orderInfo?: string
  trashType?: string
  timeSlot?: string
  contactPhone: string
  remark?: string
}

export async function createServiceOrder(payload: ServiceOrderPayload) {
  return request<{ item: { id: string; orderNo: string; status: string; feeAmount: number } }>({
    path: '/service-orders',
    method: 'POST',
    data: payload as unknown as Record<string, unknown>,
  })
}
