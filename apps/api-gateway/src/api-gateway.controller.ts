import {
  Body,
  Controller,
  Inject,
  Post,
  Res,
  Req,
  UseGuards,
  Get,
  Put,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from '@app/commons/guards/checkheader-guard';
import { firstValueFrom } from 'rxjs';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';
import express from 'express';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';

@Controller()
export class ApiGatewayController {
  constructor(
    @Inject('NATS_CLIENT') private readonly mathService: ClientProxy,
  ) {}

  @Post('login')
  async login(
    @Body() body: loginDto,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.mathService.send('auth.login', body),
    );

    if (tokens?.refreshToken) {
      response.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7 * 1000,
      });
    }

    return {
      success: true,
      message: 'Đăng nhập thành công!',
      data: {
        accesstoken: tokens.accessToken,
      },
    };
  }

  @Post('register')
  register(@Body() body: registerDto) {
    return this.mathService.send('auth.register', body);
  }

  @Post('refresh')
  async changeAccessToken(
    @Req() req: express.Request,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const refreshToken = cookies?.refreshToken ?? '';

    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.mathService.send('auth.refresh_token', { refreshToken }),
    );

    if (tokens?.refreshToken) {
      response.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7 * 1000,
      });
    }

    return {
      success: true,
      message: 'Cấp lại Access Token thành công!',
      data: {
        accesstoken: tokens.accessToken,
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  checkprofile(@CurrentUser() user: userInterface.IUser) {
    return this.mathService.send('users.profile', user);
  }

  @UseGuards(JwtAuthGuard)
  @Put('profile')
  updateprofile(
    @Body() body: updateProfileDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.mathService.send('users.updateprofile', { body, user });
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  updatepassword(
    @Body() body: updatePasswordDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.mathService.send('users.change-password', { body, user });
  }

  @UseGuards(JwtAuthGuard)
  @Get('kho')
  getkho(@CurrentUser() user: userInterface.IUser) {
    return this.mathService.send('kho.get', user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('kho')
  createkho(
    @Body() body: create_khoDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.mathService.send('kho.create', { body, user });
  }
}
