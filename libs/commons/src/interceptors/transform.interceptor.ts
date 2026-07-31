import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { Response, Request } from 'express';
import { randomUUID } from 'node:crypto';
//có 1 vấn đề trong
import { CustomWinstonLogger, RequestContext } from '../loggers/my.logger';

interface CustomResponsePayload {
  message?: string;
  success?: boolean;
  data?: unknown;
  [key: string]: unknown;
}

interface RequestWithUser extends Request {
  user?: {
    _id?: string;
    role?: string;
    [key: string]: unknown;
  };
}

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  constructor(private readonly logger: CustomWinstonLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startTime = Date.now();
    const contextType = context.getType();

    let method = 'N/A';
    let url = 'N/A';
    let correlationId: string = randomUUID();
    let userId: string | undefined = undefined;
    let role: string | undefined = undefined;

    //đoạn này kiểm tra nhanh cho chắc xem giao thức truyền về có phải http không nếu có thì lấy req ra còn k thì cho null
    const isHttp = contextType === 'http'; // === ở đây là để if xem có phải là http không chứ k phải gán
    const httpRequest = isHttp
      ? context.switchToHttp().getRequest<RequestWithUser>()
      : null;

    const reqBody: unknown = httpRequest?.body;
    const reqQuery: unknown = httpRequest?.query;
    const reqParams: unknown = httpRequest?.params;
    if (contextType === 'http') {
      const httpContext = context.switchToHttp();
      const request = httpContext.getRequest<RequestWithUser>();
      const response = httpContext.getResponse<Response>();

      method = request.method ?? 'UNKNOWN';
      url = request.originalUrl ?? request.url ?? 'UNKNOWN';

      //kiểm tra xem người dùng có gửi các thông tin về correlationId hay không
      // nếu có thì sử dụng các thông tin đó nếu không có thì tạo mới correlationId

      const headerCorrelationId =
        request.headers['x-correlation-id'] ?? request.headers['x-trace-id'];

      if (typeof headerCorrelationId === 'string') {
        correlationId = headerCorrelationId;
      } else if (
        Array.isArray(headerCorrelationId) &&
        headerCorrelationId.length > 0
      ) {
        correlationId = headerCorrelationId[0];
      }

      //ném lại tên cho người dùng xem log
      response.setHeader('X-Correlation-ID', correlationId);

      const user = request.user;
      userId = user?._id;
      role = user?.role;
    } else if (contextType === 'rpc') {
      // custom lại dữ liệu truyền qua NATS
      const rpcData: unknown = context.switchToRpc().getData();
      method = 'NATS';

      if (typeof rpcData === 'string') {
        url = rpcData;
      } else if (
        typeof rpcData === 'number' ||
        typeof rpcData === 'boolean' ||
        typeof rpcData === 'bigint'
      ) {
        url = String(rpcData);
      } else if (rpcData !== null && typeof rpcData === 'object') {
        // null cũng là obj nên phải check
        try {
          url = JSON.stringify(rpcData); // tránh vòng lặp tham chiếu vì stringify không quản lý được nếu 2 obj gán qua lại nhau ví dụ: const a = {}; const b = {}; a.b = b; b.a = a; -> stringify sẽ bị lỗi
        } catch {
          url = '[Complex Object]';
        }
      } else {
        url = 'UNKNOWN_RPC_PATTERN';
      }
    }
    //lấy tên controller bằng getclass và tên method bằng gethandler để ghi log
    const handlerName = `${context.getClass().name}.${context.getHandler().name}`;

    return new Observable((subscriber) => {
      RequestContext.run(
        {
          correlationId,
          _id: userId,
          role,
        },
        () => {
          next
            .handle()
            .pipe(
              map((data: unknown) => {
                const httpContext = context.switchToHttp();
                const response = httpContext.getResponse<Response>();
                const statusCode = response.statusCode ?? 200;

                let customMessage = 'Success';
                let customSuccess = true;
                let responseData: unknown = data;

                if (
                  typeof data === 'object' &&
                  data !== null &&
                  !Array.isArray(data)
                ) {
                  const payload = data as CustomResponsePayload;

                  if (typeof payload.message === 'string') {
                    customMessage = payload.message;
                  }

                  if (typeof payload.success === 'boolean') {
                    customSuccess = payload.success;
                  }

                  if (payload.data !== undefined) {
                    responseData = payload.data;
                  } else {
                    const { message, success, ...rest } = payload;
                    void message; //dùng void đánh dấu biến này k dùng đến
                    void success;
                    responseData = rest;
                  }
                }

                return {
                  success: customSuccess,
                  statusCode: statusCode,
                  message: customMessage,
                  timestamp: new Date().toISOString(),
                  data: responseData ?? {},
                };
              }),
              tap((transformedResult) => {
                const duration = Date.now() - startTime;
                const resObj = transformedResult as {
                  statusCode?: number;
                  success?: boolean;
                };

                this.logger.log(
                  {
                    type: 'OUTBOUND_RESPONSE',
                    http: {
                      method,
                      path: url,
                      statusCode: resObj.statusCode ?? 200,
                      latency_ms: duration,
                    },
                    success: resObj.success ?? true,
                    body: reqBody,
                    query: reqQuery,
                    params: reqParams,
                  },
                  handlerName,
                );
              }),
            )
            .subscribe(subscriber);
        },
      );
    });
  }
}
