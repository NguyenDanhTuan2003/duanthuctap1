import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

//Ông bull này sẽ lưu job lên redis sau đó ông worker sẽ liên tục lên redis để
//tìm job có trạng thái waiting để đánh dấu sau đó chờ đến hạn thì nó chạy nso chạy là bắn emit cho aproved.response
interface ApprovalUpdatePayload {
  _id: string | number;
  status: string;
  approvedByUserName?: string;
  expiresAt?: Date | string | number;
  approvedAt?: Date;
  message?: string;
  deviceId?: string;
  [key: string]: any;
}
//bull sẽ là ông treung gian chờ job delay đến h chuyển nó sang waitting còn ô worker đc ô bull thiết kế để nhìn trong redis có job nào waitting k để lấy và làm
@Processor('approval-expiration-queue')
export class ApprovalExpirationProcessor extends WorkerHost {
  private readonly logger = new Logger(ApprovalExpirationProcessor.name);
  constructor(
    @Inject('NATS_SERVICE')
    private readonly client: ClientProxy,
  ) {
    super();
  }

  async process(job: Job<ApprovalUpdatePayload>): Promise<void> {
    if (job.name === 'process-expiration') {
      const update_data: ApprovalUpdatePayload = job.data;

      this.logger.log(
        `[Redis Queue] Đơn ${String(update_data._id)} đã đến giờ thực thi`,
      );
      const date = Date.now();
      if (update_data.expiresAt) {
        const expiresAtTimestamp = new Date(update_data.expiresAt).getTime();
        const TOLERANCE_MS = 5000;
        if (date > expiresAtTimestamp + TOLERANCE_MS) {
          update_data.message =
            'Đơn được chạy nhưng muộn do lỗi sever hoặc bên thứ 3';
          update_data.status = 'APPROVED';
        } else {
          update_data.message = 'Đơn đã được chạy đúng hạn ';
        }
      } else {
        update_data.message =
          'lỗi đơn không có expireAt nhưng vẫn được duyệt vào job ';
      }

      await firstValueFrom(this.client.emit('approval.response', update_data));

      this.logger.log(
        `[Redis Queue] Đã phát emit approval.response thành công cho đơn ID: ${String(update_data._id)}`,
      );
    }
  }
}
