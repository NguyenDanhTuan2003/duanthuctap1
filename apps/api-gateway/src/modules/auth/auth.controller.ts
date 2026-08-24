import {
  Body,
  Controller,
  Post,
  Res,
  Req,
  UseGuards,
  Headers,
} from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import express from 'express';

import * as userInterface from '@app/commons/interfaces/user.interface';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { RefreshTokenGuard } from '@app/commons/guards/refreshtoken.guard';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly natsClient: CustomNatsClient) {}

  @Post('login')
  async login(
    @Body() body: loginDto,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.login', body),
    );

    response.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      // Khi deploy (HTTPS), secure BẮT BUỘC = true, sameSite BẮT BUỘC = 'none'
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });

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
    return this.natsClient.send('auth.register', body);
  }

  @UseGuards(RefreshTokenGuard)
  @Post('refresh')
  async changeAccessToken(
    @Req() req: express.Request,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const refreshToken = cookies?.refreshToken ?? '';

    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.refresh_token', { refreshToken }),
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

  @UseGuards(AccessTokenGuard)
  @Post('logout')
  logout(
    @Req() req: express.Request,
    @Headers('authorization') authHeader: string,
    @CurrentUser() user: userInterface.IUser,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const refreshToken = cookies?.refreshToken ?? '';
    const token = authHeader?.split(' ')[1];
    const payload = {
      _id: user._id,
      email: user.email,
      fullname: user.fullname,
      status: user.status,
      role: user.role,
    };
    return this.natsClient.send('auth.logout', {
      token,
      payload,
      refreshToken,
    });
  }
}
