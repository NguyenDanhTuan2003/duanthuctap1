import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { RfPayload } from 'src/common/interfaces/user.interface';
import { Request } from 'express';

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const cookies = request?.cookies as
            Record<string, string | undefined> | undefined;
          return cookies?.refreshToken ?? null;
        },
      ]),

      ignoreExpiration: false,

      secretOrKey: configService.get<string>('jwt.secret') || 'tuan2003',
    });
  }

  validate(payload: RfPayload) {
    if (!payload) {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }
    const { _id, fullname, email } = payload;

    return { _id, fullname, email };
  }
}
