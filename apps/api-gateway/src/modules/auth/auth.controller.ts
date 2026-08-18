import {
  Body,
  Controller,
  Post,
  Res,
  Req,
  UseGuards,
  Headers,
  Patch,
  Param,
  Get,
} from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import express from 'express';

import * as userInterface from '@app/commons/interfaces/user.interface';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { RefreshTokenGuard } from '@app/commons/guards/refreshtoken.guard';
import { AppSocketGateway } from '../../socket/socket.gateway';
import { AccessTokenGuard, CurrentUser } from '@app/commons';
import { Admin_reject_dto } from '@app/commons/dto/aprovaldto/admin.reject.dto';
import { Admin_approved_dto } from '@app/commons/dto/aprovaldto/admin.aproved.dto';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';

@Controller('api')
export class AuthController {
  constructor(
    private readonly socketGateway: AppSocketGateway,
    private readonly natsClient: CustomNatsClient,
  ) {}

  @Post('auth/login')
  async login(
    @Body() body: loginDto,
    @Headers('x-device-id') deviceId: string,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.login', { body, deviceId }),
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
        accessToken: tokens.accessToken,
      },
    };
  }

  @Post('auth/logout')
  logout(@Headers('authorization') authHeader: string) {
    const token = authHeader?.split(' ')[1];
    return this.natsClient.send('auth.logout', { token });
  }

  @UseGuards(AccessTokenGuard) // 1. Chặn lại kiểm tra Token ở cổng bảo vệ
  @Patch('admin/:id/approval') // 2. Mở đường dẫn HTTP
  async approved(
    @Param('id') id: string,
    @Body() dto: Admin_approved_dto,
    @CurrentUser() user: userInterface.IUser, // 3. Lấy thông tin user từ Token
  ) {
    // 4. Gửi NATS và ép kiểu sang Promise bằng firstValueFrom
    const check = await firstValueFrom(
      this.natsClient.send<Record<string, unknown>>('admin.approve.request', {
        id,
        status: dto.status,
        user,
      }),
    );

    // 5. Trả kết quả về cho Client (Postman)
    return check;
  }
  @UseGuards(AccessTokenGuard) // 1. Chặn lại kiểm tra Token ở cổng bảo vệ
  @Patch('admin/:id/reject') // 2. Mở đường dẫn HTTP
  async reject(
    @Param('id') id: string,
    @Body() dto: Admin_reject_dto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    // 4. Gửi NATS và ép kiểu sang Promise bằng firstValueFrom
    const check = await firstValueFrom(
      this.natsClient.send<Record<string, unknown>>('admin.reject.request', {
        id,
        status: dto.status,
        user,
      }),
    );

    // 5. Trả kết quả về cho Client (Postman)
    return check;
  }
  @UseGuards(AccessTokenGuard)
  @Get('admin/getallaproval')
  async getallaproval(@CurrentUser() user: userInterface.IUser) {
    return await firstValueFrom(
      this.natsClient.send<Record<string, unknown>>(
        'admin.getall.aproval',
        user,
      ),
    );
  }
  @EventPattern('approval.timeout')
  aproval_timeout(
    @Payload()
    data: userInterface.IApprovedSuccessPayload & { message: string },
  ) {
    console.log(
      'Nats đã bắn dữ liệu cho gateway chuẩn bị bắn SOCKET cho:',
      data.deviceId,
    );
    this.socketGateway.server.to(data.deviceId).emit('login_timeout', data);
  }
}
