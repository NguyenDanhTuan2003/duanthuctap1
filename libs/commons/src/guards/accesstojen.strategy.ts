import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { IUser } from '../interfaces/user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'tuan2003',
    });
  }

  validate(payload: IUser) {
    if (!payload._id) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return {
      _id: payload._id,
      email: payload.email,
      role: payload.role,
      status: payload.status,
      fullname: payload.fullname,
    };
  }
}
