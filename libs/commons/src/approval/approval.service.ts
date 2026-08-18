import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { createRpcError } from '../../helpers/throw_nat_custom';
import { CustomNatsClient } from '../custom_natsclient_traceid/custom-nats.client';
import { BaseaprovalData } from '@app/commons/interfaces/aproval.interface';

@Injectable()
export class ApprovalService {
  constructor(private readonly natsClient: CustomNatsClient) {}

  async checkApproval<T extends BaseaprovalData>(
    data: T,
    action: string,
    pattern: string,
  ): Promise<{ message: string }> {
    if (!action) {
      throw createRpcError(
        400,
        'Hàm được chỉ định có approval nhưng chưa truyền action',
      );
    }
    if (!data) {
      throw createRpcError(400, 'Thiếu dữ liệu');
    }

    const payload = {
      ...data,
      action,
    };

    // Tận dụng CustomNatsClient để tự động đính kèm correlationId & userId
    return await firstValueFrom<{ message: string }>(
      this.natsClient.send(pattern, payload),
    );
  }
}
