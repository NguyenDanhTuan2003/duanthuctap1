import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';
import { registerDto } from './dto/register.dto';
import { ConfigService } from '@nestjs/config';
import { loginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import { IUser, RfPayload } from 'src/common/interfaces/user.interface';
import express from 'express';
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
  async change_accestoken(req: express.Request): Promise<string> {
    const rftoken: string = req.cookies['refresh_token'] as string;
    if (!rftoken) {
      throw new UnauthorizedException(
        'Không có Refresh Token. Vui lòng đăng nhập lại!',
      );
    }
    const verify = await this.jwtService.verifyAsync<RfPayload>(rftoken, {
      secret: this.configService.get<string>('jwt.secret'),
    });
    if (!verify) {
      throw new UnauthorizedException(
        'Refresh Token không hợp lệ hoặc đã hết hạn',
      );
    }
    const data = await this.userModel.findById(verify._id);
    if (!data || data.status !== 'ACTIVE') {
      throw new UnauthorizedException(
        'Tài khoản không tồn tại hoặc đã bị khóa',
      );
    }
    const { _id, fullname, email, role, status } = data;
    return this.createAccessToken({ _id, fullname, email, role, status });
  }

  async encodePassword(password: string): Promise<string> {
    const readenv = Number(this.configService.get<number>('bcrypt.saltRound'));
    return await bcrypt.hash(password, readenv);
  }
  //hàm dùng để đăng ký
  async register(
    register: registerDto,
  ): Promise<{ success: boolean; message: string; data: IUser }> {
    const { email } = register;
    const checkemail = await this.userModel.findOne({ email });
    if (checkemail) {
      throw new ConflictException('Email này đã tồn tại');
    } else {
      const hashpassword = await this.encodePassword(register.password);
      const user = await this.userModel.create({
        ...register,
        password: hashpassword,
        status: 'ACTIVE',
        role: 'USER',
      });
      const userPlain = user.toObject();

      // Ép kiểu sang any tạm thời để xử lý hoặc xử lý trực tiếp khi destructuring
      const { _id, email, fullname, role } = userPlain;

      // Ép kiểu và ghi đè trường _id thành string an toàn
      const finalData = {
        _id: _id.toString(), // Tiện tay ép kiểu sang string ở đây luôn để khớp IUser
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
  }
  //hàm dùng để check mk
  async checkPassword(
    password: string,
    checkPassword: string,
  ): Promise<boolean> {
    const decode = await bcrypt.compare(password, checkPassword);
    return decode;
  }
  //hàm dùng để đăng nhập
  async login(login: IUser) {
    const payload = {
      _id: login._id,
      fullname: login.fullname,
      email: login.email,
    };
    const accessToken = await this.createAccessToken(login);
    const refreshToken = await this.createRefreshToken(payload);
    return {
      accessToken,
      refreshToken,
    };
  }
  async validateUser(login: loginDto): Promise<IUser> {
    const { email, password } = login;
    const user = await this.userModel.findOne({ email });
    if (!user) {
      throw new ConflictException('Email không tồn tại');
    }
    if (user.status !== 'ACTIVE') {
      throw new ConflictException(
        'Tài khoản phải là active mới được đăng nhập',
      );
    }
    const checkmk = await this.checkPassword(password, user.password);
    if (!checkmk) {
      throw new ConflictException('Mật khẩu không đúng');
    }
    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role || 'USER',
      status: user.status || 'ACTIVE',
      fullname: user.fullname,
    };
  }
  async findOneByEmail(email: string): Promise<IUser | null> {
    const user = await this.userModel.findOne({ email }).lean();
    if (!user) {
      return null;
    }
    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      status: user.status,
      fullname: user.fullname,
    };
  }
}
