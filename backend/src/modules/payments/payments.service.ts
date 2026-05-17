import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Prisma } from '@prisma/client'
import { createDecipheriv, createSign, createVerify, randomBytes } from 'crypto'
import { PrismaService } from '../database/prisma.service'
import { InventoryService } from '../inventory/inventory.service'

type WechatPayConfig = {
  appId: string
  mchId: string
  mchSerialNo: string
  privateKey: string
  apiV3Key: string
  notifyUrl: string
  platformCert: string
  platformSerial: string
  apiBaseUrl: string
}

type WechatPrepayResponse = {
  prepay_id?: string
}

type WechatNotifyResource = {
  algorithm: string
  ciphertext: string
  nonce: string
  associated_data?: string
  original_type?: string
}

type WechatPayNotifyPayload = {
  id?: string
  create_time?: string
  event_type?: string
  resource_type?: string
  summary?: string
  resource?: WechatNotifyResource
}

type WechatTransaction = {
  appid?: string
  mchid?: string
  out_trade_no?: string
  transaction_id?: string
  trade_state?: string
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly configService: ConfigService,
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

  private readMultilineConfig(key: string) {
    return (this.configService.get<string>(key) || '').replace(/\\n/g, '\n').trim()
  }

  private getWechatPayConfig(): WechatPayConfig {
    const appId = (this.configService.get<string>('WECHAT_APP_ID') || '').trim()
    const mchId = (this.configService.get<string>('WECHAT_PAY_MCH_ID') || '').trim()
    const mchSerialNo = (this.configService.get<string>('WECHAT_PAY_MCH_SERIAL_NO') || '').trim()
    const privateKey = this.readMultilineConfig('WECHAT_PAY_PRIVATE_KEY')
    const apiV3Key = (this.configService.get<string>('WECHAT_PAY_API_V3_KEY') || '').trim()
    const notifyUrl = (this.configService.get<string>('WECHAT_PAY_NOTIFY_URL') || '').trim()
    const platformCert = this.readMultilineConfig('WECHAT_PAY_PLATFORM_CERT')
    const platformSerial = (this.configService.get<string>('WECHAT_PAY_PLATFORM_SERIAL') || '').trim()
    const apiBaseUrl = (this.configService.get<string>('WECHAT_PAY_API_BASE_URL') || 'https://api.mch.weixin.qq.com').trim()

    if (!appId) {
      throw new ServiceUnavailableException('WECHAT_APP_ID 未配置')
    }
    if (!mchId) {
      throw new ServiceUnavailableException('WECHAT_PAY_MCH_ID 未配置')
    }
    if (!mchSerialNo) {
      throw new ServiceUnavailableException('WECHAT_PAY_MCH_SERIAL_NO 未配置')
    }
    if (!privateKey) {
      throw new ServiceUnavailableException('WECHAT_PAY_PRIVATE_KEY 未配置')
    }
    if (!apiV3Key || apiV3Key.length !== 32) {
      throw new ServiceUnavailableException('WECHAT_PAY_API_V3_KEY 未配置或长度不是 32 位')
    }
    if (!notifyUrl) {
      throw new ServiceUnavailableException('WECHAT_PAY_NOTIFY_URL 未配置')
    }
    if (!platformCert) {
      throw new ServiceUnavailableException('WECHAT_PAY_PLATFORM_CERT 未配置')
    }
    if (!platformSerial) {
      throw new ServiceUnavailableException('WECHAT_PAY_PLATFORM_SERIAL 未配置')
    }

    return {
      appId,
      mchId,
      mchSerialNo,
      privateKey,
      apiV3Key,
      notifyUrl,
      platformCert,
      platformSerial,
      apiBaseUrl,
    }
  }

  private buildNonceStr(length = 32) {
    return randomBytes(Math.ceil(length / 2))
      .toString('hex')
      .slice(0, length)
  }

  private toFen(amount: number) {
    return Math.round(amount * 100)
  }

  private signMessage(message: string, privateKey: string) {
    const sign = createSign('RSA-SHA256')
    sign.update(message)
    sign.end()
    return sign.sign(privateKey, 'base64')
  }

  private createWechatPayAuthorization(
    method: string,
    pathnameWithSearch: string,
    body: string,
    config: WechatPayConfig,
  ) {
    const timestamp = `${Math.floor(Date.now() / 1000)}`
    const nonceStr = this.buildNonceStr()
    const message = `${method}\n${pathnameWithSearch}\n${timestamp}\n${nonceStr}\n${body}\n`
    const signature = this.signMessage(message, config.privateKey)
    const token =
      `mchid="${config.mchId}",` +
      `nonce_str="${nonceStr}",` +
      `timestamp="${timestamp}",` +
      `serial_no="${config.mchSerialNo}",` +
      `signature="${signature}"`

    return `WECHATPAY2-SHA256-RSA2048 ${token}`
  }

  private async callWechatPayJsapi(body: Record<string, unknown>) {
    const config = this.getWechatPayConfig()
    const url = new URL('/v3/pay/transactions/jsapi', config.apiBaseUrl)
    const payload = JSON.stringify(body)
    const authorization = this.createWechatPayAuthorization('POST', `${url.pathname}${url.search}`, payload, config)

    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: authorization,
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': 'putong-backend/1.0',
        },
        body: payload,
      })
    } catch (error) {
      throw new BadGatewayException(
        `调用微信支付下单接口失败: ${error instanceof Error ? error.message : 'network error'}`,
      )
    }

    const text = await response.text()
    let data: WechatPrepayResponse | Record<string, unknown> = {}
    if (text) {
      try {
        data = JSON.parse(text) as WechatPrepayResponse | Record<string, unknown>
      } catch (_) {
        throw new BadGatewayException(`微信支付下单接口返回了不可解析的响应: ${text.slice(0, 200)}`)
      }
    }

    if (!response.ok) {
      throw new BadGatewayException(`微信支付下单失败: HTTP ${response.status} ${text.slice(0, 200)}`)
    }

    if (!data.prepay_id || typeof data.prepay_id !== 'string') {
      throw new BadGatewayException('微信支付下单成功但未返回 prepay_id')
    }

    return {
      prepayId: data.prepay_id,
      config,
    }
  }

  private async queryWechatTransactionByOutTradeNo(payNo: string) {
    const config = this.getWechatPayConfig()
    const path = `/v3/pay/transactions/out-trade-no/${encodeURIComponent(payNo)}`
    const url = new URL(path, config.apiBaseUrl)
    url.searchParams.set('mchid', config.mchId)
    const pathnameWithSearch = `${url.pathname}${url.search}`
    const authorization = this.createWechatPayAuthorization('GET', pathnameWithSearch, '', config)

    let response: Response
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: authorization,
          Accept: 'application/json',
          'User-Agent': 'putong-backend/1.0',
        },
      })
    } catch (error) {
      throw new BadGatewayException(
        `调用微信支付查单接口失败: ${error instanceof Error ? error.message : 'network error'}`,
      )
    }

    const text = await response.text()
    let data: WechatTransaction | Record<string, unknown> = {}
    if (text) {
      try {
        data = JSON.parse(text) as WechatTransaction | Record<string, unknown>
      } catch (_) {
        throw new BadGatewayException(`微信支付查单接口返回了不可解析的响应: ${text.slice(0, 200)}`)
      }
    }

    if (!response.ok) {
      throw new BadGatewayException(`微信支付查单失败: HTTP ${response.status} ${text.slice(0, 200)}`)
    }

    return data as WechatTransaction
  }

  private buildMiniProgramPayParams(prepayId: string, appId: string, privateKey: string) {
    const timeStamp = `${Math.floor(Date.now() / 1000)}`
    const nonceStr = this.buildNonceStr()
    const pkg = `prepay_id=${prepayId}`
    const signType = 'RSA'
    const message = `${appId}\n${timeStamp}\n${nonceStr}\n${pkg}\n`
    const paySign = this.signMessage(message, privateKey)

    return {
      timeStamp,
      nonceStr,
      package: pkg,
      signType,
      paySign,
    }
  }

  private decryptWechatPayResource(resource: WechatNotifyResource, apiV3Key: string) {
    if (resource.algorithm !== 'AEAD_AES_256_GCM') {
      throw new BadRequestException(`不支持的微信支付回调加密算法: ${resource.algorithm}`)
    }

    const ciphertext = Buffer.from(resource.ciphertext, 'base64')
    const nonce = Buffer.from(resource.nonce, 'utf8')
    const associatedData = Buffer.from(resource.associated_data || '', 'utf8')
    const authTag = ciphertext.subarray(ciphertext.length - 16)
    const data = ciphertext.subarray(0, ciphertext.length - 16)
    const aes = createDecipheriv('aes-256-gcm', Buffer.from(apiV3Key, 'utf8'), nonce)
    aes.setAuthTag(authTag)
    if (associatedData.length > 0) {
      aes.setAAD(associatedData)
    }
    const plain = Buffer.concat([aes.update(data), aes.final()])
    return plain.toString('utf8')
  }

  private verifyWechatPaySignature(
    rawBody: string,
    headers: {
      serial?: string
      signature?: string
      timestamp?: string
      nonce?: string
    },
    config: WechatPayConfig,
  ) {
    if (!headers.serial || !headers.signature || !headers.timestamp || !headers.nonce) {
      throw new BadRequestException('微信支付回调请求头不完整')
    }

    if (headers.serial !== config.platformSerial) {
      throw new BadRequestException('微信支付平台证书序列号不匹配')
    }

    const message = `${headers.timestamp}\n${headers.nonce}\n${rawBody}\n`
    const verify = createVerify('RSA-SHA256')
    verify.update(message)
    verify.end()

    const ok = verify.verify(config.platformCert, headers.signature, 'base64')
    if (!ok) {
      throw new BadRequestException('微信支付回调验签失败')
    }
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
        include: {
          order_items: true,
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
        description: order.order_items[0]?.product_name
          ? `帮买订单-${order.order_items[0].product_name}`
          : `帮买订单-${order.order_no}`,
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
      description: `服务订单-${order.order_no}`,
    }
  }

  private async finalizePaidPayment(paymentId: string, thirdPartyTradeNo: string) {
    const payment = await this.prisma.$transaction(async (tx) => {
      const current = await tx.payments.findUnique({
        where: {
          id: paymentId,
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
          third_party_trade_no: thirdPartyTradeNo,
        },
      })

      if (this.isStoreBizType(current.biz_type)) {
        const order = await tx.orders.findFirst({
          where: {
            id: current.biz_order_id,
            user_id: current.user_id,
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
              operatorId: current.user_id,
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
              operator_id: this.isUuid(current.user_id) ? current.user_id : null,
              remark: '微信支付成功',
            },
          })
        }
      } else {
        const order = await tx.service_orders.findFirst({
          where: {
            id: current.biz_order_id,
            user_id: current.user_id,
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
              operator_id: this.isUuid(current.user_id) ? current.user_id : null,
              remark: '微信支付成功',
            },
          })
        }
      }

      return tx.payments.findUniqueOrThrow({
        where: { id: current.id },
      })
    })

    return payment
  }

  async createPayment(
    bizType: 'store_order' | 'service_order',
    bizOrderId: string,
    userId: string,
  ) {
    const dbBizType = this.toDbBizType(bizType)

    const [user, payment, payConfig] = await this.prisma.$transaction(async (tx) => {
      const bizOrder = await this.resolveBizOrder(tx, bizType, bizOrderId, userId)

      if (bizOrder.status === 'paid') {
        throw new BadRequestException('订单已支付，无需重复发起')
      }

      const userRecord = await tx.users.findUnique({
        where: { id: userId },
        select: {
          wx_openid: true,
        },
      })

      if (!userRecord?.wx_openid) {
        throw new BadRequestException('当前用户缺少微信 openid，请重新登录后再支付')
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

      const currentPayment =
        existing ||
        (await tx.payments.create({
          data: {
            pay_no: this.buildPayNo(),
            biz_type: dbBizType,
            biz_order_id: bizOrderId,
            user_id: userId,
            pay_channel: 'wechat_pay',
            amount: bizOrder.amount,
            status: 'pending',
          },
        }))

      return [
        {
          openId: userRecord.wx_openid,
          description: bizOrder.description,
          amount: bizOrder.amount,
        },
        currentPayment,
        this.getWechatPayConfig(),
      ] as const
    })

    const { prepayId, config } = await this.callWechatPayJsapi({
      appid: payConfig.appId,
      mchid: payConfig.mchId,
      description: user.description,
      out_trade_no: payment.pay_no,
      notify_url: payConfig.notifyUrl,
      amount: {
        total: this.toFen(user.amount),
        currency: 'CNY',
      },
      payer: {
        openid: user.openId,
      },
    })

    const payParams = this.buildMiniProgramPayParams(prepayId, config.appId, config.privateKey)

    return {
      item: {
        id: payment.id,
        payNo: payment.pay_no,
        bizType,
        bizOrderId: payment.biz_order_id,
        amount: Number(payment.amount),
        status: payment.status,
        payChannel: payment.pay_channel,
      },
      requestPayment: payParams,
    }
  }

  async confirmMockPayment(paymentId: string, userId: string, thirdPartyTradeNo?: string) {
    const current = await this.prisma.payments.findFirst({
      where: {
        id: paymentId,
        user_id: userId,
      },
    })

    if (!current) {
      throw new NotFoundException('支付单不存在')
    }

    const payment = await this.finalizePaidPayment(
      current.id,
      thirdPartyTradeNo?.trim() || `MOCK-${current.pay_no}`,
    )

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

  async syncPaymentStatus(paymentId: string, userId: string) {
    const current = await this.prisma.payments.findFirst({
      where: {
        id: paymentId,
        user_id: userId,
      },
    })

    if (!current) {
      throw new NotFoundException('支付单不存在')
    }

    let payment = current
    if (current.status !== 'paid') {
      const transaction = await this.queryWechatTransactionByOutTradeNo(current.pay_no)
      if (transaction.trade_state === 'SUCCESS') {
        payment = await this.finalizePaidPayment(
          current.id,
          transaction.transaction_id || transaction.out_trade_no || current.pay_no,
        )
      }
    }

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

  async handleWechatPayNotify(
    rawBody: string,
    headers: {
      serial?: string
      signature?: string
      timestamp?: string
      nonce?: string
    },
  ) {
    const config = this.getWechatPayConfig()
    this.verifyWechatPaySignature(rawBody, headers, config)

    let payload: WechatPayNotifyPayload
    try {
      payload = JSON.parse(rawBody) as WechatPayNotifyPayload
    } catch (_) {
      throw new BadRequestException('微信支付回调体不是合法 JSON')
    }

    if (!payload.resource) {
      throw new BadRequestException('微信支付回调缺少 resource')
    }

    const plainText = this.decryptWechatPayResource(payload.resource, config.apiV3Key)
    let transaction: WechatTransaction
    try {
      transaction = JSON.parse(plainText) as WechatTransaction
    } catch (_) {
      throw new BadRequestException('微信支付回调解密成功但内容不是合法 JSON')
    }

    if (transaction.appid !== config.appId) {
      throw new BadRequestException('微信支付回调 appid 不匹配')
    }
    if (transaction.mchid !== config.mchId) {
      throw new BadRequestException('微信支付回调 mchid 不匹配')
    }
    if (!transaction.out_trade_no) {
      throw new BadRequestException('微信支付回调缺少 out_trade_no')
    }

    if (transaction.trade_state === 'SUCCESS') {
      const payment = await this.prisma.payments.findUnique({
        where: {
          pay_no: transaction.out_trade_no,
        },
      })

      if (!payment) {
        throw new NotFoundException('支付单不存在')
      }

      await this.finalizePaidPayment(payment.id, transaction.transaction_id || transaction.out_trade_no)
    }

    return {
      code: 'SUCCESS',
      message: '成功',
    }
  }
}
