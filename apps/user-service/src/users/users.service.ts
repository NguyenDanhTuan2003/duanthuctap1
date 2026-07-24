import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { IUser } from '@app/commons/interfaces/user.interface';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly usermodel: Model<UserDocument>,
    private readonly configService: ConfigService,
  ) {}

  async checkprofile(user: IUser) {
    const data = await this.usermodel.findById(user._id).lean().exec();

    if (!data) {
      throw new RpcException({
        statusCode: 404,
        message: 'Người dùng không tồn tại',
      });
    }

    const { _id, email, fullname, role, status } = data;
    return { _id, email, fullname, role, status };
  }

  async checkPassword(
    password: string,
    checkPassword: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, checkPassword);
  }

  async encodePassword(password: string): Promise<string> {
    const readenv = Number(this.configService.get<number>('bcrypt.saltRound'));
    return await bcrypt.hash(password, readenv);
  }

  async Updateprofile(user: IUser, dto: updateProfileDto) {
    const { _id, email } = user;
    const data = await this.usermodel
      .findOneAndUpdate(
        { _id, email },
        { fullname: dto.fullname },
        { new: true },
      )
      .select('-password')
      .lean()
      .exec();

    if (!data) {
      throw new RpcException({
        statusCode: 404,
        message:
          'Tài khoản không tồn tại hoặc đã bị xóa. Vui lòng liên hệ hỗ trợ!',
      });
    }

    return data;
  }

  async changePassword(user: IUser, body: updatePasswordDto) {
    const { _id, email } = user;
    const data = await this.usermodel.findOne({ _id, email });

    if (!data) {
      throw new RpcException({
        statusCode: 404,
        message:
          'Tài khoản không tồn tại hoặc đã bị xóa. Vui lòng liên hệ hỗ trợ!',
      });
    }

    const { oldPassword, newPassword } = body;
    const isMatch = await this.checkPassword(oldPassword, data.password);
    if (!isMatch) {
      throw new RpcException({
        statusCode: 401,
        message: 'Mật khẩu cũ không đúng',
      });
    }

    const hashPassword = await this.encodePassword(newPassword);
    data.password = hashPassword;
    await data.save();

    return {
      success: true,
      message: 'Đổi mật khẩu thành công',
    };
  }

  async findUsersByIds(ids: string[]) {
    return await this.usermodel
      .find({ _id: { $in: ids } })
      .select('-password')
      .lean()
      .exec();
  }
}
