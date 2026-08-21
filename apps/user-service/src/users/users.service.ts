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
import { createRpcError } from '@app/commons/helpers/throw_nat_custom';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { CustomWinstonLogger } from '@app/commons';
import { firstValueFrom } from 'rxjs';
import { list_messageName_enum } from '@app/commons/enums/approval/list_messageName.enum';
import * as userInterface from '@app/commons/interfaces/user.interface';
import { ALL_CUSTOM_RPC_ERRORS } from '@app/commons/enums/rpc/rpc_error.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly usermodel: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly clientProxy: CustomNatsClient,
    private readonly logger: CustomWinstonLogger,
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
    const oldData = {
      fullname: user.fullname,
    };
    const newData = {
      fullname: dto.fullname,
      email: user.email,
    };
    const data_aproval = {
      user_id: user._id,
      email: user.email,
      expiresAt: dto.expiresAt,
      oldData: oldData,
      newData: newData,
      action: 'Sửa thông tin user',
      messageName: list_messageName_enum.patch_fullname,
    };
    const data_reponse = await firstValueFrom<{ message: string }>(
      this.clientProxy.send('approval.user.response', data_aproval),
    );
    return data_reponse;
  }
  async updateUser(datanew: userInterface.IApprovalUpdateData) {
    this.logger.log(
      `[User-Service] Đã nhận dữ liệu hết hạn từ Worker cho đơn: ${datanew.newData.email}`,
    );
    const { email, fullname } = datanew.newData as {
      email: string;
      fullname: string;
    };
    const data = await this.usermodel.findOneAndUpdate(
      { email },
      { fullname },
      {
        new: true,
        lean: true,
      },
    );
    if (!data) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.USER_NOT_FOUND);
    }
    return {
      user_message: 'Cập nhật thông tin thành công',
      success: true,
    };
  }

  async changePassword(user: IUser, body: updatePasswordDto) {
    const { _id, email } = user;
    const data = await this.usermodel.findOne({ _id, email });

    if (!data) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.USER_ACCOUNT_DELETED);
    }

    const { oldPassword, newPassword } = body;
    const isMatch = await this.checkPassword(oldPassword, data.password);
    if (!isMatch) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.USER_WRONG_OLD_PASSWORD);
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
