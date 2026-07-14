import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../dbuser/schemas/user.schema';
import { IUser } from 'src/common/interfaces/user.interface';
import * as bcrypt from 'bcrypt';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { updateProfileDto } from './dto/updateprofile.dto';
import { updatePasswordDto } from './dto/updatepassword.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly usermodel: Model<UserDocument>,
    private readonly configService: ConfigService,
  ) {}
  async checkprofile(user: IUser) {
    const data = await this.usermodel.findOne({
      _id: user._id,
      email: user.email,
      role: user.role,
      status: user.status,
      fullname: user.fullname,
    });
    if (!data) {
      throw new NotFoundException('Người dùng không tồn tại');
    }
    const { _id, email, fullname, role } = data;
    return { _id, email, fullname, role };
  }
  async checkPassword(
    password: string,
    checkPassword: string,
  ): Promise<boolean> {
    const decode = await bcrypt.compare(password, checkPassword);
    return decode;
  }
  async encodePassword(password: string): Promise<string> {
    const readenv = Number(this.configService.get<number>('bcrypt.saltRound'));
    return await bcrypt.hash(password, readenv);
  }
  async Updateprofile(user: IUser, fullname: updateProfileDto) {
    const { _id, email } = user;
    const data = await this.usermodel.findOneAndUpdate(
      { _id, email },
      { fullname: fullname },
      { new: true },
    );
    if (!data) {
      throw new NotFoundException(
        'tài khoản đã bị xóa hoặc gặp vấn đề hay liện hệ 0981556175',
      );
    }
    return data;
  }
  async changePassword(user: IUser, body: updatePasswordDto) {
    const { _id, email } = user;
    const data = await this.usermodel.findOne({ _id, email });
    if (!data) {
      throw new NotFoundException(
        'tài khoản đã bị xóa hoặc gặp vấn đề hay liện hệ 0981556175',
      );
    }

    const { oldPassword, newPassword } = body;
    const isMatch = await this.checkPassword(oldPassword, data.password);
    if (!isMatch) {
      throw new UnauthorizedException('Mật khẩu cũ không đúng');
    }
    const hashPassword = await this.encodePassword(newPassword);
    data.password = hashPassword;
    await data.save();
    return data;
  }
}
