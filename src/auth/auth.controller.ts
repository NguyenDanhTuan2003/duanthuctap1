import { Controller, UseGuards, Post, Body, Res, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { registerDto } from './dto/register.dto';
import { LocalAuthGuard } from 'src/common/guards/jwt_local.guard.ts/jwt-local.guard';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import express from 'express';
import * as userInterface from 'src/common/interfaces/user.interface';
// import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
// import { ChangePasswordDto } from './dto/changepassword.dto';
// import { CurrentUser } from 'src/common/decorators/change-pass.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/register')
  async register(
    @Body() register: registerDto,
  ): Promise<{ success: boolean; message: string; data: userInterface.IUser }> {
    return await this.authService.register(register);
  }

  //dường như mọi guard đều móc dữ liệu từ body ra để làm trước
  // nên cần phải khai báo body ở đây trước trừ th chỉ check jwwt hay ip
  @UseGuards(LocalAuthGuard)
  @Post('/login')
  async login(
    @GetUser() user: userInterface.IUser,
    @Res({ passthrough: true }) response: express.Response,
  ) {
    const tokens = await this.authService.login(user);
    response.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return {
      success: true,
      message: 'Đăng nhập thành công!',
      data: {
        accesstoken: tokens.accessToken,
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
      },
    };
  }
  @Post('refresh')
  async changeAccessToken(@Req() req: express.Request) {
    return this.authService.change_accestoken(req);
  }
}
