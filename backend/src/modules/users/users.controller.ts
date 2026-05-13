import { Controller, Get, Param, Query } from '@nestjs/common'
import { UsersService } from './users.service'

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@Query('userId') userId?: string) {
    return this.usersService.getMe(userId)
  }

  @Get('profile-summary')
  getProfileSummary(@Query('userId') userId?: string) {
    return this.usersService.getProfileSummary(userId)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id)
  }
}
