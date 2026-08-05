import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import Redis from 'ioredis';
import { IUser } from '../interfaces/user.interface';
import { REDIS_CLIENT } from '@app/commons/database/redis.module';

@Injectable()
export class RefreshtokenStrategy extends PassportStrategy(
  Strategy,
  'rftokenjwt',
) {
  constructor(
    private readonly config: ConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret') || 'tuan2003',
      passReqToCallback: true, // BẮT BUỘC: Cho phép truyền Request vào hàm validate
    });
  }

  async validate(req: Request, payload: IUser) {
    if (!payload._id) {
      throw new UnauthorizedException('Dữ liệu token không hợp lệ');
    }
    const userId = payload._id;
    const deviceId = req.headers['x-device-id'] as string;

    if (!deviceId) {
      throw new UnauthorizedException('Thiếu thiết bị');
    }

    const redisKey = `auth:session:${userId}:${deviceId}`;
    const redisKeySession = await this.redis.get(redisKey);
    if (!redisKeySession) {
      throw new UnauthorizedException('phiên đăng nhập hết hạn login lại đi');
    }

    const tokenFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    if (redisKeySession !== tokenFromRequest) {
      throw new UnauthorizedException('Invalid token');
    }

    return {
      _id: payload._id,
      email: payload.email,
      fullname: payload.fullname,
    };
  }
}
