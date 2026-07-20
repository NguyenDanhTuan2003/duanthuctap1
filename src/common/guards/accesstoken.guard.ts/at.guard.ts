import {
  Injectable,
  // ExecutionContext,
  // UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
// import { JwtService } from '@nestjs/jwt';
// import { ConfigService } from '@nestjs/config';
// import { Request, Response } from 'express';
// import { UserDbService } from '../../dbuser/dbuser.service';

// interface JwtPayload {
//   _id: string;
//   email: string;
//   fullname: string;
//   role: string;
//   status: string;
// }

// interface AuthenticatedRequest extends Request {
//   cookies: {
//     refreshToken?: string;
//     accessToken?: string;
//   };
//   user?: JwtPayload;
// }
//nhét 2 token bằng cookie vào trong req  để tránh báo lỗi any

@Injectable()
export class ATJwtGuard extends AuthGuard('atjwt') {
  // constructor(
  //   private readonly jwtService: JwtService,
  //   private readonly configService: ConfigService,
  //   private readonly userDbService: UserDbService,
  // ) {
  //   super();
  // }
  // override handleRequest<TUser = any>(
  //   err: unknown,
  //   user: TUser,
  //   info: unknown,
  // ): TUser {
  //   if (err || !user) {
  //     const errorDetail =
  //       info instanceof Error ? info : new Error('Xác thực thất bại');
  //     if (err instanceof Error) {
  //       throw err;
  //     }
  //     throw errorDetail;
  //   }
  //   return user;
  // }
  // override async canActivate(context: ExecutionContext): Promise<boolean> {
  //   const httpcontext = context.switchToHttp();
  //   const req = httpcontext.getRequest<AuthenticatedRequest>();
  //   const res = httpcontext.getResponse<Response>();
  //   try {
  //     const isValid = await super.canActivate(context);
  //     if (isValid) return true;
  //   } catch (err: unknown) {
  //     const error = err as { name?: string; message?: string } | null;
  //     // Nếu lỗi là do Access Token hết hạn
  //     if (error && error.name === 'TokenExpiredError') {
  //       const refreshToken = req.cookies?.refreshToken;
  //       if (!refreshToken) {
  //         throw new UnauthorizedException(
  //           'Access token hết hạn và không tìm thấy Refresh token. Vui lòng đăng nhập lại.',
  //         );
  //       }
  //       try {
  //         const payload = await this.jwtService.verifyAsync<JwtPayload>(
  //           refreshToken,
  //           {
  //             secret: this.configService.get<string>('jwt.refresh_secret'),
  //           },
  //         );
  //         const fullUserData = await this.userDbService.findMinimalUserByEmail(
  //           payload.email,
  //         );
  //         if (!fullUserData) {
  //           throw new UnauthorizedException('Người dùng không tồn tại.');
  //         }
  //         const customPayload: JwtPayload = {
  //           _id: fullUserData._id.toString(),
  //           email: fullUserData.email,
  //           fullname: fullUserData.fullname,
  //           role: fullUserData.role,
  //           status: fullUserData.status,
  //         };
  //         // Ký Access Token mới
  //         const newAccessToken = this.jwtService.sign(customPayload, {
  //           secret: this.configService.get<string>('jwt.secret'),
  //           expiresIn: Number(
  //             this.configService.get<number>('jwt.expiresInaccess'),
  //           ),
  //         });
  //         // Trả cookie mới về cho Client và gán user vào request
  //         res.cookie('accessToken', newAccessToken, {
  //           httpOnly: true,
  //           secure: true,
  //         });
  //         // Giờ đây req.user đã được định nghĩa kiểu dữ liệu nên sẽ không báo lỗi
  //         req.user = customPayload;
  //         return true; // Cho phép đi tiếp vào Controller
  //       } catch {
  //         throw new UnauthorizedException(
  //           'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  //         );
  //       }
  //     }
  //     // Ném các lỗi xác thực khác ra ngoài (Ví dụ: Token sai chữ ký, không đúng định dạng)
  //     throw new UnauthorizedException(
  //       error?.message || 'Xác thực không hợp lệ',
  //     );
  //   }
  //   return false;
  // }
}
