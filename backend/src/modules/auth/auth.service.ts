import { BadGatewayException, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../database/prisma.service'
import { AuthTokenService } from './auth-token.service'
import { WechatLoginDto } from './dto/wechat-login.dto'

type Code2SessionResponse = {
  openid?: string
  session_key?: string
  unionid?: string
  errcode?: number
  errmsg?: string
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  private getWechatConfig() {
    const appId = (this.configService.get<string>('WECHAT_APP_ID') || '').trim()
    const appSecret = (this.configService.get<string>('WECHAT_APP_SECRET') || '').trim()

    if (!appId || !appSecret || appId === 'your_wechat_appid' || appSecret === 'your_wechat_app_secret') {
      throw new ServiceUnavailableException('WECHAT_APP_ID / WECHAT_APP_SECRET 未配置')
    }

    return { appId, appSecret }
  }

  private async exchangeCodeForSession(code: string) {
    const { appId, appSecret } = this.getWechatConfig()
    const url = new URL('https://api.weixin.qq.com/sns/jscode2session')
    url.searchParams.set('appid', appId)
    url.searchParams.set('secret', appSecret)
    url.searchParams.set('js_code', code)
    url.searchParams.set('grant_type', 'authorization_code')

    let response: Response
    try {
      response = await fetch(url)
    } catch (error) {
      throw new BadGatewayException(
        `调用微信登录接口失败: ${error instanceof Error ? error.message : 'network error'}`,
      )
    }

    let data: Code2SessionResponse
    try {
      data = (await response.json()) as Code2SessionResponse
    } catch (_) {
      throw new BadGatewayException('微信登录接口返回了不可解析的响应')
    }

    if (!response.ok) {
      throw new BadGatewayException(`微信登录接口异常: HTTP ${response.status}`)
    }

    if (!data.openid || !data.session_key) {
      const msg = data.errmsg || '未获取到 openid / session_key'
      throw new UnauthorizedException(`微信登录失败: ${msg}`)
    }

    return data
  }

  async loginWithWechat(dto: WechatLoginDto) {
    const normalizedCode = dto.code.trim()
    const session = await this.exchangeCodeForSession(normalizedCode)
    const openId = session.openid as string
    const nickname = `微信用户${openId.slice(-4).padStart(4, '0')}`

    const user = await this.prisma.users.upsert({
      where: { wx_openid: openId },
      update: {
        wx_unionid: session.unionid || undefined,
        last_login_at: new Date(),
      },
      create: {
        wx_openid: openId,
        wx_unionid: session.unionid || null,
        source: 'wechat_miniprogram',
        status: 'active',
        last_login_at: new Date(),
      },
      select: {
        id: true,
        wx_openid: true,
        created_at: true,
        last_login_at: true,
      },
    })

    await this.prisma.user_profiles.upsert({
      where: { user_id: user.id },
      update: {
        nickname,
      },
      create: {
        user_id: user.id,
        nickname,
        gender: 0,
      },
    })

    const profile = await this.prisma.users.findUnique({
      where: { id: user.id },
      include: {
        user_profiles: true,
      },
    })

    return {
      item: {
        userId: profile?.id || user.id,
        openId: profile?.wx_openid || user.wx_openid,
        nickname: profile?.user_profiles?.nickname || nickname,
        avatarUrl: profile?.user_profiles?.avatar_url || '',
        loginAt: profile?.last_login_at || user.last_login_at,
        createdAt: profile?.created_at || user.created_at,
      },
      token: this.authTokenService.sign(user.id),
      mode: 'wechat_code2session',
    }
  }
}
