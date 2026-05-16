import { Controller, Get, Param, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { CurrentUserId } from '../auth/current-user.decorator'
import { UsersService } from './users.service'

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUserId() userId: string) {
    return this.usersService.getMe(userId)
  }

  @Get('profile-summary')
  getProfileSummary(@CurrentUserId() userId: string) {
    return this.usersService.getProfileSummary(userId)
  }

  @Get('me/roles')
  getRoles(@CurrentUserId() userId: string) {
    return this.usersService.getRoles(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id)
  }
}
