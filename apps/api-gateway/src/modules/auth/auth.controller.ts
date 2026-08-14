import {
  Body,
  Controller,
  Inject,
  Post,
  Res,
  Req,
  UseGuards,
  Headers,
  Patch,
  Param,
  Get,
} from '@nestjs/common';
import { ClientProxy, EventPattern, Payload } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import express from 'express';

import * as userInterface from '@app/commons/interfaces/user.interface';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { RefreshTokenGuard } from '@app/commons/guards/refreshtoken.guard';
import { AppSocketGateway } from '../../socket/socket.gateway';
import { AccessTokenGuard, CurrentUser } from '@app/commons';
import { Approval_login_dto } from '@app/commons/dto/aprovaldto/aproval_login.dto';
import { Admin_reject_dto } from '@app/commons/dto/aprovaldto/admin.reject.dto';
import { Admin_approved_dto } from '@app/commons/dto/aprovaldto/admin.aproved.dto';

@Controller('api')
export class AuthController {
  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
    private readonly socketGateway: AppSocketGateway,
  ) {}

  //   private setRefreshTokenCookie(
  //     response: express.Response,
  //     refreshToken: string,
  //   ) {
  //     const isProduction = process.env.NODE_ENV === 'production';
  //     response.cookie('refreshToken', refreshToken, {
  //       httpOnly: true,
  //       secure: isProduction,
  //       sameSite: isProduction ? 'none' : 'lax',
  //       maxAge: 60 * 60 * 24 * 7 * 1000,
  //     });
  //   }

  @Post('auth/login')
  async login(
    @Body() body: loginDto,
    @Headers('x-device-id') deviceId: string,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.login', { body, deviceId }),
    );

    // const isProduction = process.env.NODE_ENV === 'production';
    if (tokens.message) {
      return {
        success: true,
        message: tokens.message,
      };
    }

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

  @Post('auth/client_login')
  async clientlogin(
    @Body() body: Approval_login_dto,
    // tự gửi message về cho client chứ k cần custom thủ công
    @Res({ passthrough: true }) response: express.Response,
  ) {
    //dữ liệu chờ k phải promise mà là observable
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.tokens', body),
    );
    if (tokens.message) {
      return {
        success: true,
        message: tokens.message,
      };
    }
    response.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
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

  @EventPattern('approved.success')
  pushSocketToClient(@Payload() data: userInterface.IApprovedSuccessPayload) {
    // Tìm đúng cái Room hoặc SocketID của thiết bị đó để gửi tin nhắn
    // Giả sử bạn đang gom người dùng vào các room dựa trên deviceId
    console.log(
      'NATS ĐÃ GỌI TỚI GATEWAY APROVED, CHUẨN BỊ BẮN SOCKET CHO:',
      data.deviceId,
    );
    this.socketGateway.server.to(data.deviceId).emit('login_approved', {
      message: 'Đăng nhập của bạn đã được phê duyệt!',
      ...data,
    });
  }
  @EventPattern('approval.reject')
  pushSocketToClientReject(
    @Payload() data: userInterface.IApprovedSuccessPayload,
  ) {
    console.log(
      'NATS ĐÃ GỌI TỚI GATEWAY REJECT, CHUẨN BỊ BẮN SOCKET CHO:',
      data.deviceId,
    );
    this.socketGateway.server.to(data.deviceId).emit('login_reject', {
      ...data,
    });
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

  @Post('auth/claim-token')
  async claimToken(
    @Body() body: loginDto,
    @Headers('x-device-id') deviceId: string,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens: userInterface.AuthTokensResponse = await firstValueFrom(
      this.natsClient.send('auth.claim-token', { body, deviceId }),
    );

    // 2. Set Cookie (y hệt như luồng Login cũ)
    const isProduction = process.env.NODE_ENV === 'production';

    response.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: isProduction ? true : false,
      sameSite: isProduction ? 'none' : 'lax',
      maxAge: 60 * 60 * 24 * 7 * 1000,
    });

    // 3. Trả về Access Token cho Frontend
    return {
      success: true,
      message: 'Lấy Token thành công!',
      data: {
        accesstoken: tokens.accessToken,
      },
    };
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
