import { Controller, Headers, Inject } from '@nestjs/common';
import {
  ClientProxy,
  EventPattern,
  MessagePattern,
  Payload,
} from '@nestjs/microservices';
import * as crypto from 'crypto';
import { AuthService } from './auth.service';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import * as userInterface from '@app/commons/interfaces/user.interface';
import { REDIS_CLIENT } from '@app/commons/database/redis.module';
import Redis from 'ioredis';
import { firstValueFrom } from 'rxjs';

@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Inject('NATS_CLIENT') private readonly client: ClientProxy,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @MessagePattern('auth.register')
  async register(
    @Payload() register: registerDto,
  ): Promise<{ success: boolean; message: string; data: userInterface.IUser }> {
    return await this.authService.register(register);
  }

  @MessagePattern('auth.login')
  async login(@Payload() data: { body: loginDto; deviceId: string }) {
    return await this.authService.aproval_login(data.body, data.deviceId);
  }
  @MessagePattern('auth.tokens')
  async taotoken(@Payload() data: userInterface.IApprovedSuccessPayload) {
    return await this.authService.taotoken(data);
  }

  @MessagePattern('auth.refresh_token')
  async changeAccessToken(
    @Payload() data: { refreshToken: string; deviceId: string },
  ) {
    return await this.authService.change_accestoken(
      data.refreshToken,
      data.deviceId,
    );
  }

  @EventPattern('approval.response')
  async aproval_reponse(@Payload() data: userInterface.IApprovalUpdateData) {
    if (String(data.status) == 'APPROVED') {
      console.log('===> Đã chui vào nhánh IF (không bắn approval.timeout)');
      const newdata = data.payload as userInterface.IApprovedSuccessPayload;
      //tạo id lưu redis để client gửi về kèm id này
      const claimCode = crypto.randomUUID();
      // Lưu vào Redis, thời hạn 5 phút (300 giây)
      const claimKey = `claim_ticket:${newdata.email}:${newdata.deviceId}`;
      await this.redis.set(claimKey, claimCode, 'EX', 300);
      const payloadtoken = {
        email: newdata.email,
        deviceId: newdata.deviceId,
        role: newdata.role,
        fullname: newdata.fullname,
        status: newdata.status,
        claimCode,
      };

      await firstValueFrom(this.client.emit('approved.success', payloadtoken));
    } else if (String(data.status) === 'REJECTED') {
      console.log('===> Đã chui vào nhánh IF (không bắn approval.timeout)');
      const newdata = data.payload as userInterface.IApprovedSuccessPayload;
      await firstValueFrom(
        this.client.emit('approval.reject', {
          email: newdata.email,
          deviceId: newdata.deviceId,
          role: newdata.role,
          fullname: newdata.fullname,
          status: newdata.status,
          message: data.message,
        }),
      );
    } else {
      console.log(
        '===> Đã chui vào nhánh ELSE (chuẩn bị bắn approval.timeout sang Gateway)',
      );

      const newdata = data.payload as userInterface.IApprovedSuccessPayload;

      const timeoutPayload = {
        email: newdata.email,
        deviceId: newdata.deviceId,
        role: newdata.role,
        fullname: newdata.fullname,
        status: 'EXPIRED',
        message:
          data.message ||
          `Đơn duyệt này đã hết hạn từ ${data.expiresAt?.toString()}`,
      };

      await firstValueFrom(
        this.client.emit('approval.timeout', timeoutPayload),
      );

      console.log(
        '>>> Đã emit event approval.timeout sang NATS/Gateway thành công!',
      );
    }
  }
}
