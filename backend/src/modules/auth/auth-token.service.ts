import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createHmac, timingSafeEqual } from 'crypto'

export type AuthTokenPayload = {
  userId: string
  exp: number
}

@Injectable()
export class AuthTokenService {
  constructor(private readonly configService: ConfigService) {}

  private getSecret() {
    const secret = (this.configService.get<string>('JWT_SECRET') || '').trim()
    if (!secret || secret === 'replace_with_a_real_secret') {
      throw new ServiceUnavailableException('JWT_SECRET 未配置')
    }
    return secret
  }

  sign(userId: string) {
    const payload: AuthTokenPayload = {
      userId,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    }
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
    const sign = createHmac('sha256', this.getSecret()).update(encoded).digest('base64url')
    return `${encoded}.${sign}`
  }

  verify(token: string) {
    const parts = token.split('.')
    if (parts.length !== 2) {
      throw new UnauthorizedException('登录态无效')
    }

    const [encoded, signature] = parts
    const expected = createHmac('sha256', this.getSecret()).update(encoded).digest('base64url')

    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      throw new UnauthorizedException('登录态校验失败')
    }

    let payload: AuthTokenPayload
    try {
      payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload
    } catch (_) {
      throw new UnauthorizedException('登录态解析失败')
    }

    if (!payload.userId || !payload.exp) {
      throw new UnauthorizedException('登录态缺少必要字段')
    }

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('登录态已过期')
    }

    return payload
  }
}
