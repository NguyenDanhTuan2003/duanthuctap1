import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';
import { registerDto } from '@app/commons/dto/authdto/register.dto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { IUser, RfPayload } from '@app/commons/interfaces/user.interface';
import { loginDto } from '@app/commons/dto/authdto/login.dto';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { REDIS_CLIENT } from '@app/commons/database/redis.module';
import Redis from 'ioredis';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @Inject('NATS_CLIENT') private readonly client: ClientProxy,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  // Helper throw RpcException chuẩn hóa giúp Gateway parse 100% chính xác
  private createRpcError(
    statusCode: number,
    message: string | string[],
  ): RpcException {
    return new RpcException({
      statusCode,
      message,
      error: {
        statusCode,
        message,
      },
    });
  }

  async createAccessToken(payload: Record<string, unknown>): Promise<string> {
    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<number>('jwt.expiresInaccess'),
    });
  }

  async createRefreshToken(payload: Record<string, unknown>): Promise<string> {
    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<number>('jwt.expiresInrefresh'),
    });
  }

  async change_accestoken(rftoken: string, deviceId: string) {
    try {
      const verify = await this.jwtService.verifyAsync<RfPayload>(rftoken, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      const data = await this.userModel.findById(verify._id);
      if (!data || data.status !== 'ACTIVE') {
        throw this.createRpcError(
          401,
          'Tài khoản không tồn tại hoặc đã bị khóa',
        );
      }

      const { _id, fullname, email, role, status } = data;
      const accessToken = await this.createAccessToken({
        _id: _id.toString(),
        fullname,
        email,
        role,
        status,
        deviceId,
      });

      return { accessToken };
    } catch (error) {
      if (error instanceof RpcException) throw error;
      throw this.createRpcError(
        401,
        'Refresh Token không hợp lệ hoặc đã hết hạn',
      );
    }
  }

  async encodePassword(password: string): Promise<string> {
    const readenv = Number(
      this.configService.get<number>('bcrypt.saltRound') ?? 10,
    );
    return await bcrypt.hash(password, readenv);
  }

  async register(
    register: registerDto,
  ): Promise<{ success: boolean; message: string; data: IUser }> {
    const { email } = register;
    const checkemail = await this.userModel.findOne({ email });

    if (checkemail) {
      throw this.createRpcError(409, 'Email này đã tồn tại');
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

    const finalData: IUser = {
      _id: _id.toString(),
      email,
      fullname,
      role,
    } as IUser;

    return {
      success: true,
      message: 'Đăng ký thành công',
      data: finalData,
    };
  }
  async checkPassword(
    password: string,
    checkPassword: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, checkPassword);
  }

  async login(body: loginDto & { deviceId: string }) {
    const { deviceId } = body;
    const user = await this.userModel.findOne({ email: body.email });
    if (!user) {
      throw this.createRpcError(401, 'Tài khoản không tồn tại');
    }

    const check = await this.checkPassword(body.password, user.password);
    if (!check) {
      throw this.createRpcError(401, 'Mật khẩu không chính xác');
    }

    const userIdStr = user._id.toString();

    const data_accesstoken = {
      _id: userIdStr,
      fullname: user.fullname,
      email: user.email,
      role: user.role,
      status: user.status,
      deviceId,
    };

    const payload = {
      _id: userIdStr,
      fullname: user.fullname,
      email: user.email,
      deviceId,
    };

    const accessToken = await this.createAccessToken(data_accesstoken);
    const refreshToken = await this.createRefreshToken(payload);

    const redisKey = `auth:session:${userIdStr}:${deviceId}`;
    const REFRESH_TOKEN_EXPIRATION = 7 * 24 * 60 * 60; // 7 ngày

    await this.redis.set(
      redisKey,
      refreshToken,
      'EX',
      REFRESH_TOKEN_EXPIRATION,
    );

    return {
      accessToken,
      refreshToken,
    };
  }

  async aproval_login(body: loginDto, deviceId: string) {
    const user = await this.userModel.findOne({ email: body.email });

    if (!user) {
      throw this.createRpcError(404, 'Người dùng không tồn tại');
    }

    const payload = {
      fullname: user.fullname,
      deviceId,
      ...body,
    };

    const isPendingApproval = this.check_aproval(payload, 'đăng nhập');

    if (isPendingApproval) {
      return {
        message: 'Đang chờ phê duyệt',
      };
    }

    return this.login(payload);
  }

  check_aproval(
    data: loginDto & { fullname: string; deviceId: string },
    action: string,
  ): boolean {
    if (action === 'đăng nhập') {
      const payload = {
        fullname: data.fullname,
        deviceId: data.deviceId,
        action,
        data: {
          ...data,
          deviceId: data.deviceId,
        },
        expiresAt: data.expiresAt,
      };
      this.client.emit('approval.request', payload);
      return true;
    }

    return false;
  }

  async logout(rawtoken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{
        _id: string;
        exp: number;
        iat: number;
        [key: string]: unknown;
      }>(rawtoken, {
        secret: this.configService.get<string>('jwt.secret'),
      });

      const nowInSeconds = Math.floor(Date.now() / 1000);
      const ttlInSeconds = payload.exp - nowInSeconds;

      if (ttlInSeconds > 0) {
        const redisKey = `auth:blacklist:${rawtoken}`;
        await this.redis.set(redisKey, '1', 'EX', ttlInSeconds);
      }

      return {
        success: true,
        message: 'Đăng xuất thành công',
      };
    } catch {
      throw this.createRpcError(
        401,
        'Access Token không hợp lệ hoặc đã hết hạn',
      );
    }
  }
}
