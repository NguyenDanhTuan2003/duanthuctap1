import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

// Định nghĩa interface cho Payload dữ liệu trong Job
interface ApprovalUpdatePayload {
  _id: string | number;
  status: string;
  approvedByUserName?: string;
  approvedAt?: Date;
  [key: string]: unknown;
}

@Processor('approval-expiration-queue')
export class ApprovalExpirationProcessor extends WorkerHost {
  constructor(
    @Inject('APPROVAL_SERVICE_CLIENT')
    private readonly client: ClientProxy,
  ) {
    super();
  }

  // Khai báo kiểu Job<ApprovalUpdatePayload> thay vì Job<any>
  async process(job: Job<ApprovalUpdatePayload>): Promise<void> {
    if (job.name === 'process-expiration') {
      const update_data = job.data;

      // Chuyển Observable của client.emit thành Promise và await để hết lỗi require-await
      await firstValueFrom(this.client.emit('approval.response', update_data));

      console.log(
        `[Redis Queue] Đã phát emit đúng hạn cho đơn ID: ${String(update_data._id)}`,
      );
    }
  }
}
