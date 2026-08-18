import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { IUser } from '@app/commons/interfaces/user.interface';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import { RpcException } from '@nestjs/microservices';
import { createRpcError } from 'libs/commons/helpers/throw_nat_custom';
import { ApprovalService } from '@app/commons/approval/approval.service';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { updateprofile_confirmDto } from '@app/commons/dto/userdto/confirmupdateprofile';
import { REDIS_CLIENT } from '@app/commons';
import Redis from 'ioredis';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly usermodel: Model<UserDocument>,
    private readonly configService: ConfigService,
    private readonly ApprovalService: ApprovalService,
    private readonly clientProxy: CustomNatsClient,
    @Inject(REDIS_CLIENT)
    private readonly redis: Redis,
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

  async Updateprofile(user: IUser, dto: updateProfileDto, deviceId: string) {
    if (!deviceId) {
      throw createRpcError(400, 'Thiếu mã thiết bị');
    }
    const name_protocol_nats = 'approval.user.response';
    const action = 'Sửa thông tin user';
    console.log('user:', user);
    console.log('dto:', dto);
    console.log('deviceId:', deviceId);
    const data_aproval = {
      user_id: user._id,
      email: user.email,
      fullname: dto.fullname,
      expiresAt: dto.expiresAt,
      deviceId: deviceId,
      role: user.role,
      action: action,
    };
    const check_approval = await this.ApprovalService.checkApproval(
      data_aproval,
      action,
      name_protocol_nats,
    );
    if (!check_approval) {
      await this.usermodel.findOneAndUpdate({ _id: user._id }, dto, {
        new: true,
        lean: true,
      });
      const message_update = `Tên đã được đổi từ ${user.fullname} thành ${dto.fullname}`;
      return message_update;
    } else {
      return check_approval;
    }
  }
  async updateUser(email: string, payload: { fullname: string }) {
    const data = await this.usermodel.findOneAndUpdate({ email }, payload, {
      new: true,
      lean: true,
    });
    if (!data) {
      throw createRpcError(404, 'Người dùng không tồn tại');
    }
    return data.fullname;
  }

  async changePassword(user: IUser, body: updatePasswordDto) {
    const { _id, email } = user;
    const data = await this.usermodel.findOne({ _id, email });

    if (!data) {
      throw createRpcError(
        404,
        'Tài khoản không tồn tại hoặc đã bị xóa. Vui lòng liên hệ hỗ trợ!',
      );
    }

    const { oldPassword, newPassword } = body;
    const isMatch = await this.checkPassword(oldPassword, data.password);
    if (!isMatch) {
      throw createRpcError(401, 'Mật khẩu cũ không đúng');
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
  async updateprofile_confirm(
    body: updateprofile_confirmDto,
    deviceId: string,
  ) {
    const user = await this.usermodel.findOne({ email: body.email });
    if (!user) {
      throw createRpcError(404, 'Người dùng không tồn tại');
    }
    const claimKey = `claim_ticket:${user.email}:${deviceId}`;
    const claimCode = await this.redis.get(claimKey);
    if (!claimCode) {
      throw createRpcError(404, 'Mã xác nhận không tồn tại hoặc đã hết hạn');
    }
    const { _id, fullname } = user;
    const data = {
      _id,
      fullname,
      email: user.email,
      role: user.role,
      status: user.status,
      deviceId,
    };
    await this.usermodel.findOneAndUpdate({ email: body.email }, body);
    return data;
  }
}
