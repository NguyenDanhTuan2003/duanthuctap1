import { Controller, Headers } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import * as userInterface from '@app/commons/interfaces/user.interface';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern('auth.register')
  async register(
    @Payload() register: registerDto,
  ): Promise<{ success: boolean; message: string; data: userInterface.IUser }> {
    return await this.authService.register(register);
  }

  @MessagePattern('auth.login')
  async login(@Payload() data: { body: loginDto; deviceId: string }) {
    return await this.authService.login(data.body, data.deviceId);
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
}
