import { Inject, Injectable } from '@nestjs/common';
import {
  ClientProxy,
  NatsRecord,
  NatsRecordBuilder,
} from '@nestjs/microservices';
import * as nats from 'nats';
import { RequestContext } from '../loggers/my.logger';
import { Observable } from 'rxjs';

@Injectable()
export class CustomNatsClient {
  constructor(@Inject('NATS_SERVICE') private readonly client: ClientProxy) {}

  private buildRecord<T>(data: T): NatsRecord {
    const correlationId = RequestContext.get('correlationId');
    const userId = RequestContext.get('_id');

    const headers = nats.headers();
    if (correlationId) headers.append('x-correlation-id', correlationId);
    if (userId) headers.append('x-user-id', userId);
    // Nếu data truyền vào đã là NatsRecord rồi thì merge header, nếu không thì bọc mới tức dữ liệu từ dev khác gửi lên ví dụ:
    //     const record = new NatsRecordBuilder({ name: 'An' })
    //   .setHeaders(...) // Họ tự dán thêm tem riêng
    //   .build();
    // client.send('user_created', record); h ông kia set header riêng, id riêng k liên quan j đến id của tôi
    if (data instanceof NatsRecord) {
      const existingHeaders: nats.MsgHdrs =
        (data.headers as nats.MsgHdrs) || nats.headers();

      if (correlationId)
        existingHeaders.append('x-correlation-id', correlationId);
      if (userId) existingHeaders.append('x-user-id', userId);

      return new NatsRecordBuilder(data.data)
        .setHeaders(existingHeaders)
        .build();
    }

    return new NatsRecordBuilder(data).setHeaders(headers).build();
  }

  emit<TResult = any, TInput = any>(
    pattern: string,
    data: TInput,
  ): Observable<TResult> {
    const record = this.buildRecord(data);
    return this.client.emit<TResult, NatsRecord>(pattern, record);
  }

  send<TResult = any, TInput = any>(
    pattern: string,
    data: TInput,
  ): Observable<TResult> {
    const record = this.buildRecord(data);
    return this.client.send<TResult, NatsRecord>(pattern, record);
  }
}
