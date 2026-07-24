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

    const isHttp = contextType === 'http';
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
        try {
          url = JSON.stringify(rpcData);
        } catch {
          url = '[Complex Object]';
        }
      } else {
        url = 'UNKNOWN_RPC_PATTERN';
      }
    }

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
                    void message;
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
