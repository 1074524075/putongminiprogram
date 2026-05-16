import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'

type CreateInventoryLogInput = {
  skuId: string
  productId: string
  bizType: 'payment_deduct' | 'refund_restore' | 'admin_adjust' | 'admin_create'
  bizId?: string | null
  changeQty: number
  beforeStock: number
  afterStock: number
  operatorType: 'system' | 'admin' | 'user'
  operatorId?: string | null
  remark?: string | null
}

@Injectable()
export class InventoryService {
  private isUuid(value?: string | null) {
    if (!value) {
      return false
    }
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  async createLog(tx: Prisma.TransactionClient, input: CreateInventoryLogInput) {
    await tx.inventory_logs.create({
      data: {
        sku_id: input.skuId,
        product_id: input.productId,
        biz_type: input.bizType,
        biz_id: input.bizId || null,
        change_qty: input.changeQty,
        before_stock: input.beforeStock,
        after_stock: input.afterStock,
        operator_type: input.operatorType,
        operator_id: this.isUuid(input.operatorId) ? input.operatorId : null,
        remark: input.remark?.trim() || null,
      },
    })
  }
}
