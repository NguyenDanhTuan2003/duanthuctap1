import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Approval,
  ApprovalRequestDocument,
  ApprovalStatus,
} from './schemas/approval.schema';
import { ApprovalPayloadDto } from '@app/commons/dto/aprovaldto/ApprovalPayload.dto';
import { ClientProxy } from '@nestjs/microservices';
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
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền duyệt đơn này');
    }

    const formattedStatus = status.toUpperCase() as ApprovalStatus;

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      { status: formattedStatus },
      { new: true, lean: true },
    );

    if (!data) {
      throw new NotFoundException(`Không tìm thấy đơn duyệt với ID: ${id}`);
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
              removeOnComplete: true, // Dọn dẹp Redis sau khi chạy xong
            },
          );
        } else {
          // Trường hợp hết hạn mất rồi (delay <= 0) -> Bắn luôn
          this.client.emit('approval.response', update_data);
        }
      }
    }

    return data;
  }

  async getallaproval() {
    return this.approvalRequestModel.find({ status: ApprovalStatus.PENDING });
  }

  async reject_update(id: string, status: string, user: IUser) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền duyệt đơn này');
    }
    const formattedStatus = status.toUpperCase() as ApprovalStatus;

    const data = await this.approvalRequestModel.findByIdAndUpdate(
      { _id: id },
      { status: formattedStatus },
      { new: true },
    );

    if (!data) {
      throw new NotFoundException(`Không tìm thấy đơn duyệt với ID: ${id}`);
    }

    const update_data = {
      ...data,
      status: formattedStatus,
      approvedByUserName: user.fullname,
      approvedAt: new Date(),
    };

    if (formattedStatus === ApprovalStatus.REJECTED) {
      this.client.emit('approval.response', update_data);
    }

    return data;
  }
}
