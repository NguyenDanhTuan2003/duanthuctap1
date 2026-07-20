import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { IUser } from 'src/common/interfaces/user.interface';

@Injectable()
export class AccessTokenStrategy extends PassportStrategy(Strategy, 'atjwt') {
  constructor(configService: ConfigService) {
    //configmodule là global nên k phải khai báo passpost module ở module này
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const cookies = request?.cookies as
            Record<string, string | undefined> | undefined;
          return cookies?.accessToken ?? null;
        },
      ]),
      //bản chất req.cookie được định nghĩa kiểu type là any mà any thì lại k đc chấm cái gì đó nên phải định nghĩa lại kiểu dữ liệu cho nó

      ignoreExpiration: false,

      secretOrKey: configService.get<string>('jwt.secret') || 'tuan2003',
    });
  }

  validate(payload: IUser) {
    if (!payload) {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }
    const { _id, fullname, email, role, status } = payload;
    return { _id, fullname, email, role, status };
  }
}
