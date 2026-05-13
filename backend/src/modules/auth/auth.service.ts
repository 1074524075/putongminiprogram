import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { WechatLoginDto } from './dto/wechat-login.dto'

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async loginWithWechat(dto: WechatLoginDto) {
    const normalizedCode = dto.code.trim()
    const devOpenId = `dev_wx_${normalizedCode.slice(0, 24)}`
    const nickname = `用户${normalizedCode.slice(-4).padStart(4, '0')}`

    const user = await this.prisma.users.upsert({
      where: { wx_openid: devOpenId },
      update: {
        last_login_at: new Date(),
      },
      create: {
        wx_openid: devOpenId,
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
      token: `dev-token:${user.id}`,
      mode: 'mock_wechat_login',
    }
  }
}
