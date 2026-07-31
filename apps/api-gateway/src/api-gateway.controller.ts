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
  Headers,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { firstValueFrom } from 'rxjs';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';
import express from 'express';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import { RefreshTokenGuard } from '@app/commons/guards/refreshtoken.guard';

@Controller('api')
export class ApiGatewayController {
  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
  ) {}

  @Post('auth/login')
  async login(
    @Body() body: loginDto,
    @Headers('x-device-id') deviceId: string,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    // Đóng gói { body, deviceId } khớp chính xác với DTO Microservice đang chờ
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.login', { body, deviceId }),
    );

    const isProduction = process.env.NODE_ENV === 'production';

    response.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      // Khi deploy (HTTPS), secure BẮT BUỘC = true, sameSite BẮT BUỘC = 'none'
      secure: isProduction ? true : false,
      sameSite: isProduction ? 'none' : 'lax',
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

  @Post('auth/register')
  register(@Body() body: registerDto) {
    return this.natsClient.send('auth.register', body);
  }

  @UseGuards(RefreshTokenGuard)
  @Post('auth/refresh')
  async changeAccessToken(
    @Headers('x-device-id') deviceId: string,
    @Req() req: express.Request,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const cookies = req.cookies as Record<string, string> | undefined;
    const refreshToken = cookies?.refreshToken ?? '';

    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.refresh_token', { refreshToken, deviceId }),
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
  @Get('users/profile')
  checkprofile(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('users.profile', user);
  }

  @UseGuards(AccessTokenGuard)
  @Put('users/profile')
  updateprofile(
    @Body() body: updateProfileDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.updateprofile', { body, user });
  }

  @UseGuards(AccessTokenGuard)
  @Post('users/change-password')
  updatepassword(
    @Body() body: updatePasswordDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.change-password', { body, user });
  }

  @UseGuards(AccessTokenGuard)
  @Get('kho')
  getkho(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('kho.get', user);
  }

  @UseGuards(AccessTokenGuard)
  @Post('kho')
  createkho(
    @Body() body: create_khoDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('kho.create', { body, user });
  }

  @Post('auth/logout')
  logout(@Headers('authorization') authHeader: string) {
    const token = authHeader.split(' ')[1];
    return this.natsClient.send('auth.logout', { token });
  }
}
