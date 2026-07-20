import { Controller, Get, Post, UseGuards, Body, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { ATJwtGuard } from 'src/common/guards/accesstoken.guard.ts/at.guard';
import { CurrentUser } from 'src/common/decorators/change-pass.decorator';
import type { IUser } from 'src/common/interfaces/user.interface';
import express from 'express';
import { updateProfileDto } from './dto/updateprofile.dto';
import { updatePasswordDto } from './dto/updatepassword.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @Get('profile')
  @UseGuards(ATJwtGuard)
  checkProfile(@CurrentUser() user: IUser, @Req() request: express.Request) {
    console.log('cookie nhận được: ', request.cookies);
    return this.usersService.checkprofile(user);
  }
  @Post('profile')
  @UseGuards(ATJwtGuard)
  updateProfile(
    @CurrentUser() user: IUser,
    @Body('fullname') fullname: updateProfileDto,
  ) {
    return this.usersService.Updateprofile(user, fullname);
  }
  @Post('change-password')
  @UseGuards(ATJwtGuard)
  changePassword(@CurrentUser() user: IUser, @Body() body: updatePasswordDto) {
    return this.usersService.changePassword(user, body);
  }
}
