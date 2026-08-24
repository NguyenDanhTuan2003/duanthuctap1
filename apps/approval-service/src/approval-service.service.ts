import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Approval,
  ApprovalRequestDocument,
  ApprovalStatus,
} from './schemas/approval.schema';
import { IUser } from '@app/commons/interfaces/user.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { createRpcError } from '@app/commons/helpers/throw_nat_custom';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { approval_change_fullname_dto } from '@app/commons/dto/aprovaldto/change_fullname.dto';
import { firstValueFrom } from 'rxjs';
import { ALL_CUSTOM_RPC_ERRORS } from '@app/commons/enums/rpc/rpc_error.enum';

@Injectable()
export class ApprovalServiceService {
  constructor(
    @InjectModel(Approval.name)
    private readonly approvalRequestModel: Model<ApprovalRequestDocument>,
    private readonly natsClient: CustomNatsClient,
    @InjectQueue('approval-expiration-queue')
    private approvalQueue: Queue,
  ) {}

  async approvalrequest(data: approval_change_fullname_dto) {
    const isExist = await this.approvalRequestModel.findOne({
      requestName: data.action,
      status: ApprovalStatus.PENDING,
    });
    console.log('data:', data);

    if (isExist) {
      return {
        message:
          'Bạn đang có 1 yêu cầu chờ duyệt rồi, vui lòng đợi Admin xử lý!',
      };
    }

    const savedb = {
      requestName: data.action,
      expiresAt: data.expiresAt,
      status: ApprovalStatus.PENDING,
      createdByemailName: data.email,
      oldData: data.oldData,
      newData: data.newData,
      messageName: data.messageName,
    };
    await this.approvalRequestModel.create(savedb);

    return { message: 'Đang chờ phê duyệt' };
  }

  async approved_update(id: string, status: string, user: IUser) {
    if (!user || user.role !== 'ADMIN') {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_FORBIDDEN);
    }
    const check_status = await this.approvalRequestModel.findById({ _id: id });
    if (check_status?.status !== ApprovalStatus.PENDING) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_ALREADY_PROCESSED);
    }

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      {
        status: status,
        approvedByUserName: user.fullname,
        approvedAt: new Date(),
      },
      { new: true, lean: true },
    );

    if (!data) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_NOT_FOUND);
    }

    const update_data = {
      _id: data._id.toString(),
      newData: data.newData,
      messageName: data.messageName,
      expiresAt: data.expiresAt,
      message: 'Đã duyệt đơn thành công',
    };

    if (status === 'APPROVED') {
      if (!data.expiresAt) {
        const response_nats = await firstValueFrom<{
          message: string;
          success: boolean;
        }>(this.natsClient.send(data.messageName, update_data));
        return {
          ...update_data,
          message: response_nats,
        };
      } else {
        // Nếu có expiresAt: Bỏ vào Redis Queue với thời gian delay
        const delay = new Date(data.expiresAt).getTime() - Date.now();
        if (delay > 0) {
          const pull_response = await this.approvalQueue.add(
            'process-expiration',
            update_data, // Dữ liệu payload lưu trên Redis
            {
              attempts: 5, // Thử lại tối đa 5 lần
              backoff: {
                type: 'exponential',
                delay: 5000, // Chờ 5s cho lần thử lại đầu tiên, các lần sau sẽ tăng gấp đôi (10s, 20s, 40s...)
              },
              delay: delay,
              jobId: `approval-${data._id.toString()}`, // Tránh trùng lặp Job nếu bị gọi lại
              removeOnComplete: true, // Tự động xóa sạch sành sanh khỏi Redis khi chạy thành công
              removeOnFail: false,
            },
          );
          return {
            message: `Đã duyệt thành công và gửi yêu câud sửa tới service "${data.messageName}" (Đơn ID: ${update_data._id})`,
            pull_response,
          };
        } else {
          // Trường hợp hết hạn mất rồi (delay <= 0) -> Bắn luôn
          await this.approvalRequestModel.findByIdAndUpdate(
            { _id: id },
            { status: 'EXPIRED', rejectReason: 'Đơn hết hạn xác nhận' },
            { new: true, lean: true },
          );

          return {
            message: `Đơn duyệt này đã hết hạn từ ${data.expiresAt.toString()} rồi admin không được duyệt nữa`,
          };
        }
      }
    }

    return {
      newData: data.newData,
      message: 'Đã duyệt đơn thành công ',
    };
  }

  async getallaproval(user: IUser) {
    if (user.role !== 'ADMIN') {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_FORBIDDEN);
    }
    return this.approvalRequestModel.find({ status: ApprovalStatus.PENDING });
  }

  async reject_update(
    id: string,
    status: string,
    user: IUser,
    rejectReason: string,
  ) {
    if (user.role !== 'ADMIN') {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_FORBIDDEN);
    }
    const check_status = await this.approvalRequestModel.findById({ _id: id });
    if (check_status?.status !== ApprovalStatus.PENDING) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_ALREADY_PROCESSED);
    }

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      {
        status: status,
        rejectReason: rejectReason,
        rejectByUserName: user.fullname,
        rejectAt: new Date(),
      },
      { new: true, lean: true },
    );

    if (!data) {
      throw createRpcError(ALL_CUSTOM_RPC_ERRORS.APPROVAL_NOT_FOUND);
    }

    const update_data = {
      status: status,
      rejectByUserName: user.fullname,
      rejectAt: data.rejectAt,
      rejectReason: rejectReason,
    };

    if (status === 'REJECTED') {
      if (!data.expiresAt) {
        return {
          ...update_data,
          message: 'Đã từ chối đơn thành công',
        };
      } else {
        const delay = new Date(data.expiresAt).getTime() - Date.now();
        if (delay > 0) {
          return {
            ...update_data,
            message: 'Đã từ chối đơn còn hạn thành công',
          };
        } else {
          const reject_data = await this.approvalRequestModel.findByIdAndUpdate(
            { _id: id },
            { status: 'EXPIRED', rejectReason: 'Đơn hết hạn xác nhận' },
            { new: true, lean: true },
          );

          return {
            ...reject_data,
            message: 'Đơn này hết hạn rồi admin không duyệt nữa',
          };
        }
      }
    }
  }
}
