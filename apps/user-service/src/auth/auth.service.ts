import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { IUser, RfPayload } from '@app/commons/interfaces/user.interface';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async createAccessToken(payload: any): Promise<string> {
    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<number>('jwt.expiresInaccess'),
    });
  }

  async createRefreshToken(payload: any): Promise<string> {
    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<number>('jwt.expiresInrefresh'),
    });
  }

  async change_accestoken(rftoken: string) {
    if (!rftoken) {
      throw new RpcException({
        statusCode: 401,
        message: 'Không có Refresh Token. Vui lòng đăng nhập lại!',
      });
    }

    try {
      const verify = await this.jwtService.verifyAsync<RfPayload>(rftoken, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      const data = await this.userModel.findById(verify._id);
      if (!data || data.status !== 'ACTIVE') {
        throw new RpcException({
          statusCode: 401,
          message: 'Tài khoản không tồn tại hoặc đã bị khóa',
        });
      }

      const { _id, fullname, email, role, status } = data;
      const accessToken = await this.createAccessToken({
        _id,
        fullname,
        email,
        role,
        status,
      });

      return { accessToken };
    } catch (error) {
      if (error instanceof RpcException) throw error;
      throw new RpcException({
        statusCode: 401,
        message: 'Refresh Token không hợp lệ hoặc đã hết hạn',
      });
    }
  }

  async encodePassword(password: string): Promise<string> {
    const readenv = Number(this.configService.get<number>('bcrypt.saltRound'));
    return await bcrypt.hash(password, readenv);
  }

  async register(
    register: registerDto,
  ): Promise<{ success: boolean; message: string; data: IUser }> {
    const { email } = register;
    const checkemail = await this.userModel.findOne({ email });

    if (checkemail) {
      throw new RpcException({
        statusCode: 409,
        message: 'Email này đã tồn tại',
      });
    }

    const hashpassword = await this.encodePassword(register.password);
    const user = await this.userModel.create({
      ...register,
      password: hashpassword,
      status: 'ACTIVE',
      role: 'USER',
    });

    const userPlain = user.toObject();
    const { _id, fullname, role } = userPlain;

    const finalData = {
      _id: _id.toString(),
      email,
      fullname,
      role,
    };

    return {
      success: true,
      message: 'Đăng ký thành công',
      data: finalData as unknown as IUser,
    };
  }

  async checkPassword(
    password: string,
    checkPassword: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, checkPassword);
  }

  async login(body: loginDto) {
    const user = await this.userModel.findOne({ email: body.email });
    if (!user) {
      throw new RpcException({
        statusCode: 401,
        message: 'Tài khoản không tồn tại',
      });
    }

    const check = await this.checkPassword(body.password, user.password);
    if (!check) {
      throw new RpcException({
        statusCode: 401,
        message: 'Sai mật khẩu',
      });
    }

    const data_acesstoken = {
      _id: user._id,
      fullname: user.fullname,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    const payload = {
      _id: user._id,
      fullname: user.fullname,
      email: user.email,
    };

    const accessToken = await this.createAccessToken(data_acesstoken);
    const refreshToken = await this.createRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
    };
  }
}
