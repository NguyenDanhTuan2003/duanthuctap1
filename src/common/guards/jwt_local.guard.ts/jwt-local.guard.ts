import {
  // Injectable,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { loginDto } from 'src/auth/dto/login.dto';
import { Request } from 'express';

// 1. Giữ nguyên Interface mở rộng
interface RequestWithDto extends Request {
  loginDto: loginDto;
}

// @Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithDto>();

    const bodyData = request.body as Record<string, any>;
    //record vì thằng bên dưới cần biết nó duyệt qua key nào
    const objectDto = plainToInstance(loginDto, bodyData);
    //bình thường ở controller nest là tự gán dữ
    // liệu thô trong body thành class nên so sánh đc với dto
    const errors = await validate(objectDto);

    if (errors.length > 0) {
      throw new BadRequestException(
        errors.map((err) => Object.values(err.constraints || {})).flat(),
      );
    }

    request.loginDto = objectDto;

    return (await super.canActivate(context)) as boolean;
    //ghi dè thằng cha canactive nhưng vẫn muốn giữ lại các phương thức của thằng cha chứ k thay thế hoàn toàn
  }
}
