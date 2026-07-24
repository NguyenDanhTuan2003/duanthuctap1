import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import { JwtPayload } from '@app/commons/interfaces/user.interface';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly configService: ConfigService) {}

  use(req: Request, res: Response, next: NextFunction) {
    delete req.headers['x-user-id'];
    delete req.headers['x-user-role'];
    delete req.headers['x-user-status'];
    delete req.headers['x-user-fullname'];
    delete req.headers['x-user-email'];

    if (
      req.path.startsWith('user/login') ||
      req.path.startsWith('user/register')
    ) {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Không tìm thấy Access Token');
    }

    const token = authHeader.split(' ')[1];

    try {
      const secret = this.configService.get<string>('JWT_SECRET');
      if (!secret) {
        throw new Error('JWT_SECRET chưa được cấu hình trong biến môi trường');
      }

      const decoded = jwt.verify(token, secret) as JwtPayload;

      req.headers['x-user-id'] = decoded.id.toString();
      req.headers['x-user-role'] = decoded.role;
      req.headers['x-user-status'] = decoded.status;
      req.headers['x-user-fullname'] = decoded.fullname;
      req.headers['x-user-email'] = decoded.email;

      next();
    } catch {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
    }
  }
}
