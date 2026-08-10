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

  @MessagePattern('auth.logout')
  async logout(@Payload() data: { token: string }) {
    return await this.authService.logout(data.token);
  }

  @MessagePattern('auth.aproval_login')
  async aproval_login(@Payload() data: loginDto & { deviceId: string }) {
    return await this.authService.login(data);
  }

  @EventPattern('approval.response')
  async aproval_reponse(@Payload() data: userInterface.IApprovalUpdateData) {
    if (String(data.status) == 'APPROVED') {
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

      this.client.emit('approved.success', payloadtoken);
    } else if (String(data.status) === 'REJECTED') {
      const newdata = data.payload as userInterface.IApprovedSuccessPayload;
      this.client.emit('approval.reject', {
        email: newdata.email,
        deviceId: newdata.deviceId,
        role: newdata.role,
        fullname: newdata.fullname,
        status: newdata.status,
        message: 'Yêu cầu đăng nhập của bạn đã bị từ chối!',
      });
    }
  }
}
