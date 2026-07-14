import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { loginDto } from '../dto/login.dto';
import { Request } from 'express';
import { IUser } from 'src/common/interfaces/user.interface';

interface RequestWithDto extends Request {
  loginDto: loginDto; // Định nghĩa rõ ràng loginDto phải là kiểu class loginDto
}

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    //thằng super này sẽ là thằng truyền giá trị vào trong thằng cha là  PassportStrategy chứa các sự lựa trọn giá
    // trị mà tôi muốn truyền vào và ở đây super tôi trọn email và pass và thằng cha đã có dữ loieeuj sẵn nhận từ req
    super({
      usernameField: 'email',
      passwordField: 'password',
      passReqToCallback: true,
    });
  }
  // bản chất thằng validate này được gọi bởi thằng this trong thằng cha PassportStrategy
  // bên trong hàm cha sẻ có hàm return this.validate và được gán giá trị bởi super thông qua strategy này
  // và thằng passpost strategy được gọi bới thằng auth thông qua controller gọi guard
  //luồng sẽ là guard nhận giá trị từ controller kích hoạt nó -> guard sẽ gọi passport nhưng nó k
  // có giá trị truyền vào phải có thằng startegy truyền giá trị tham số cho nó

  async validate(req: RequestWithDto): Promise<IUser> {
    const dto = req.loginDto;

    const user = await this.authService.validateUser(dto);
    if (!user) throw new UnauthorizedException();

    return user;
  }
}
