import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common'

type RequestWithUser = {
  user?: {
    userId: string
  }
}

export const CurrentUserId = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<RequestWithUser>()
  if (!request.user?.userId) {
    throw new UnauthorizedException('未获取到当前登录用户')
  }
  return request.user.userId
})
