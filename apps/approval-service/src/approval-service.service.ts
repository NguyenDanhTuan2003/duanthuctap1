import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Approval,
  ApprovalRequestDocument,
  ApprovalStatus,
} from './schemas/approval.schema';
import { ApprovalPayloadDto } from '@app/commons/dto/aprovaldto/ApprovalPayload.dto';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { IUser } from '@app/commons/interfaces/user.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ApprovalServiceService {
  constructor(
    @InjectModel(Approval.name)
    private readonly approvalRequestModel: Model<ApprovalRequestDocument>,
    @Inject('NATS_SERVICE') private readonly client: ClientProxy,
    @InjectQueue('approval-expiration-queue')
    private approvalQueue: Queue,
  ) {}

  private createRpcError(
    statusCode: number,
    message: string | string[],
  ): RpcException {
    return new RpcException({
      statusCode,
      message,
      error: {
        statusCode,
        message,
      },
    });
  }

  async approvalrequest(data: ApprovalPayloadDto) {
    const isExist = await this.approvalRequestModel.findOne({
      requestName: data.action,
      'payload.email': data.data.email,
      status: ApprovalStatus.PENDING,
    });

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
      createdByUserName: data.fullname,
      payload: data.data,
    };
    await this.approvalRequestModel.create(savedb);

    return { message: 'Đang chờ phê duyệt' };
  }

  async approved_update(id: string, status: string, user: IUser) {
    if (!user || user.role !== 'ADMIN') {
      throw this.createRpcError(403, 'Bạn không có quyền duyệt đơn này');
    }
    const check_status = await this.approvalRequestModel.findById({ _id: id });
    if (check_status?.status !== ApprovalStatus.PENDING) {
      return { message: 'Đơn đã được duyệt rồi' };
    }

    const formattedStatus = status.toUpperCase() as ApprovalStatus;

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      { status: formattedStatus },
      { new: true, lean: true },
    );

    if (!data) {
      throw this.createRpcError(404, `Không tìm thấy đơn duyệt với ID: ${id}`);
    }

    const update_data = {
      ...data,
      status: formattedStatus,
      approvedByUserName: user.fullname,
      approvedAt: new Date(),
    };

    if (formattedStatus === ApprovalStatus.APPROVED) {
      if (!data.expiresAt) {
        this.client.emit('approval.response', update_data);
      } else {
        // Nếu có expiresAt: Bỏ vào Redis Queue với thời gian delay
        const delay = new Date(data.expiresAt).getTime() - Date.now();
        if (delay > 0) {
          await this.approvalQueue.add(
            'process-expiration',
            update_data, // Dữ liệu payload lưu trên Redis
            {
              delay: delay,
              jobId: `approval-${data._id.toString()}`, // Tránh trùng lặp Job nếu bị gọi lại
              removeOnComplete: true, // Tự động xóa sạch sành sanh khỏi Redis khi chạy thành công
              removeOnFail: false,
            },
          );
          return {
            ...update_data,
            message: `Đơn đã được phê duyệt và sẽ được thực thi vào lúc ${data.expiresAt.toString()}`,
          };
        } else {
          // Trường hợp hết hạn mất rồi (delay <= 0) -> Bắn luôn// này là ttrường hợp admin bấm duyệt hết hạn bắn tin khác với worker bắn tin tự động khi đơn hết hạn
          const reject_data = await this.approvalRequestModel.findByIdAndUpdate(
            { _id: id },
            { status: 'EXPIRED', rejectReason: 'Đơn hết hạn xác nhận' },
            { new: true, lean: true },
          );
          this.client.emit('approval.response', {
            ...reject_data,
            message: `Đơn duyệt này hết thời gian duyệt rồi admin không duyệt nữa`,
          });
          return {
            message: `Đơn duyệt này đã hết hạn từ ${data.expiresAt.toString()} rồi admin không được duyệt nữa`,
          };
        }
      }
    }

    return {
      ...update_data,
      message: 'Đã duyệt đơn thành công ',
    };
  }

  async getallaproval(user: IUser) {
    if (user.role !== 'ADMIN') {
      throw this.createRpcError(403, 'Bạn không có quyền duyệt đơn này');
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
      throw this.createRpcError(403, 'Bạn không có quyền duyệt đơn này');
    }
    const check_status = await this.approvalRequestModel.findById({ _id: id });
    if (check_status?.status !== ApprovalStatus.PENDING) {
      return { message: 'Đơn đã được duyệt rồi' };
    }
    const formattedStatus = status.toUpperCase() as ApprovalStatus;

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      { status: formattedStatus },
      { new: true, lean: true },
    );

    if (!data) {
      throw this.createRpcError(404, `Không tìm thấy đơn duyệt với ID: ${id}`);
    }

    const update_data = {
      ...data,
      status: formattedStatus,
      approvedByUserName: user.fullname,
      rejectAt: new Date(),
      rejectReason: rejectReason,
    };

    if (formattedStatus === ApprovalStatus.REJECTED) {
      if (!data.expiresAt) {
        this.client.emit('approval.response', update_data);
      } else {
        const delay = new Date(data.expiresAt).getTime() - Date.now();
        if (delay > 0) {
          this.client.emit('approval.response', update_data);
        } else {
          const reject_data = await this.approvalRequestModel.findByIdAndUpdate(
            { _id: id },
            { status: 'EXPIRED', rejectReason: 'Đơn hết hạn xác nhận' },
            { new: true, lean: true },
          );
          this.client.emit('approval.response', {
            ...reject_data,
            message: 'Đơn duyệt này hết hạn rồi admin không duyệt nữa',
          });
          return {
            ...reject_data,
            message: 'Đơn duyệt này hết hạn rồi admin không duyệt nữa',
          };
        }
      }
    }

    return {
      ...update_data,
      status: formattedStatus,
      message: 'Đã từ chối đơn thành công',
    };
  }
}
