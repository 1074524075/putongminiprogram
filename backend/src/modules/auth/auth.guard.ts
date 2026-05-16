import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { AuthTokenService } from './auth-token.service'

type RequestWithUser = {
  headers: Record<string, string | string[] | undefined>
  user?: {
    userId: string
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authTokenService: AuthTokenService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const authorization = request.headers.authorization

    if (!authorization || typeof authorization !== 'string') {
      throw new UnauthorizedException('缺少 Authorization')
    }

    const [scheme, token] = authorization.split(' ')
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Authorization 格式错误')
    }

    const payload = this.authTokenService.verify(token)
    request.user = {
      userId: payload.userId,
    }

    return true
  }
}
