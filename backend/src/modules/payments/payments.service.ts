import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../database/prisma.service'
import { InventoryService } from '../inventory/inventory.service'

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  private toDbBizType(bizType: 'store_order' | 'service_order') {
    return bizType === 'store_order' ? 'order' : 'service_order'
  }

  private isStoreBizType(bizType: string) {
    return bizType === 'order' || bizType === 'store_order'
  }

  private isUuid(value?: string | null) {
    if (!value) {
      return false
    }
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  private buildPayNo() {
    const now = new Date()
    const y = now.getFullYear()
    const m = `${now.getMonth() + 1}`.padStart(2, '0')
    const d = `${now.getDate()}`.padStart(2, '0')
    const hh = `${now.getHours()}`.padStart(2, '0')
    const mm = `${now.getMinutes()}`.padStart(2, '0')
    const ss = `${now.getSeconds()}`.padStart(2, '0')
    const rand = `${Math.floor(Math.random() * 1000000)}`.padStart(6, '0')
    return `PY${y}${m}${d}${hh}${mm}${ss}${rand}`
  }

  private async resolveBizOrder(
    tx: Prisma.TransactionClient,
    bizType: 'store_order' | 'service_order',
    bizOrderId: string,
    userId: string,
  ) {
    if (bizType === 'store_order') {
      const order = await tx.orders.findFirst({
        where: {
          id: bizOrderId,
          user_id: userId,
        },
      })
      if (!order) {
        throw new NotFoundException('订单不存在')
      }
      return {
        id: order.id,
        bizType,
        userId: order.user_id,
        amount: Number(order.payable_amount),
        status: order.status,
      }
    }

    const order = await tx.service_orders.findFirst({
      where: {
        id: bizOrderId,
        user_id: userId,
      },
    })
    if (!order) {
      throw new NotFoundException('服务订单不存在')
    }
    return {
      id: order.id,
      bizType,
      userId: order.user_id,
      amount: Number(order.fee_amount),
      status: order.status,
    }
  }

  async createPayment(
    bizType: 'store_order' | 'service_order',
    bizOrderId: string,
    userId: string,
  ) {
    const dbBizType = this.toDbBizType(bizType)

    const payment = await this.prisma.$transaction(async (tx) => {
      const bizOrder = await this.resolveBizOrder(tx, bizType, bizOrderId, userId)

      if (bizOrder.status === 'paid') {
        throw new BadRequestException('订单已支付，无需重复发起')
      }

      const existing = await tx.payments.findFirst({
        where: {
          biz_type: dbBizType,
          biz_order_id: bizOrderId,
          user_id: userId,
          status: 'pending',
        },
        orderBy: {
          created_at: 'desc',
        },
      })

      if (existing) {
        return existing
      }

      return tx.payments.create({
        data: {
          pay_no: this.buildPayNo(),
          biz_type: dbBizType,
          biz_order_id: bizOrderId,
          user_id: userId,
          pay_channel: 'wechat_pay',
          amount: bizOrder.amount,
          status: 'pending',
        },
      })
    })

    return {
      item: {
        id: payment.id,
        payNo: payment.pay_no,
        bizType: bizType,
        bizOrderId: payment.biz_order_id,
        amount: Number(payment.amount),
        status: payment.status,
        payChannel: payment.pay_channel,
        mockPaySupported: true,
      },
    }
  }

  async confirmMockPayment(paymentId: string, userId: string, thirdPartyTradeNo?: string) {
    const payment = await this.prisma.$transaction(async (tx) => {
      const current = await tx.payments.findFirst({
        where: {
          id: paymentId,
          user_id: userId,
        },
      })

      if (!current) {
        throw new NotFoundException('支付单不存在')
      }

      if (current.status === 'paid') {
        return current
      }

      const now = new Date()

      await tx.payments.update({
        where: { id: current.id },
        data: {
          status: 'paid',
          paid_at: now,
          third_party_trade_no: thirdPartyTradeNo?.trim() || `MOCK-${current.pay_no}`,
        },
      })

      if (this.isStoreBizType(current.biz_type)) {
        const order = await tx.orders.findFirst({
          where: {
            id: current.biz_order_id,
            user_id: userId,
          },
          include: {
            order_items: true,
          },
        })
        if (!order) {
          throw new NotFoundException('订单不存在')
        }
        if (order.status !== 'paid') {
          for (const item of order.order_items) {
            if (!item.sku_id) {
              throw new BadRequestException(`订单商品缺少 SKU，无法扣减库存: ${item.product_name}`)
            }

            const beforeSku = await tx.product_skus.findUnique({
              where: { id: item.sku_id },
            })
            if (!beforeSku) {
              throw new BadRequestException(`SKU 不存在，无法扣减库存: ${item.product_name}`)
            }

            const updated = await tx.product_skus.updateMany({
              where: {
                id: item.sku_id,
                stock: {
                  gte: item.quantity,
                },
              },
              data: {
                stock: {
                  decrement: item.quantity,
                },
              },
            })

            if (updated.count !== 1) {
              const latestSku = await tx.product_skus.findUnique({
                where: { id: item.sku_id },
              })
              const currentStock = latestSku?.stock ?? 0
              throw new BadRequestException(
                `${item.product_name} 库存不足，支付失败，当前仅剩 ${currentStock}`,
              )
            }

            await this.inventoryService.createLog(tx, {
              skuId: beforeSku.id,
              productId: beforeSku.product_id,
              bizType: 'payment_deduct',
              bizId: order.id,
              changeQty: -item.quantity,
              beforeStock: beforeSku.stock,
              afterStock: beforeSku.stock - item.quantity,
              operatorType: 'system',
              operatorId: userId,
              remark: `订单支付成功扣减库存：${item.product_name}`,
            })
          }

          await tx.orders.update({
            where: { id: order.id },
            data: {
              status: 'paid',
              paid_amount: order.payable_amount,
              paid_at: now,
            },
          })
          await tx.order_status_logs.create({
            data: {
              order_id: order.id,
              from_status: order.status,
              to_status: 'paid',
              operator_type: 'system',
              operator_id: this.isUuid(userId) ? userId : null,
              remark: '本地模拟支付成功',
            },
          })
        }
      } else {
        const order = await tx.service_orders.findFirst({
          where: {
            id: current.biz_order_id,
            user_id: userId,
          },
        })
        if (!order) {
          throw new NotFoundException('服务订单不存在')
        }
        if (order.status !== 'paid') {
          await tx.service_orders.update({
            where: { id: order.id },
            data: {
              status: 'paid',
              paid_amount: order.fee_amount,
              paid_at: now,
            },
          })
          await tx.service_order_status_logs.create({
            data: {
              service_order_id: order.id,
              from_status: order.status,
              to_status: 'paid',
              operator_type: 'system',
              operator_id: this.isUuid(userId) ? userId : null,
              remark: '本地模拟支付成功',
            },
          })
        }
      }

      return tx.payments.findUniqueOrThrow({
        where: { id: current.id },
      })
    })

    return {
      item: {
        id: payment.id,
        payNo: payment.pay_no,
        bizType: payment.biz_type,
        bizOrderId: payment.biz_order_id,
        amount: Number(payment.amount),
        status: payment.status,
        thirdPartyTradeNo: payment.third_party_trade_no || '',
        paidAt: payment.paid_at,
      },
    }
  }
}
