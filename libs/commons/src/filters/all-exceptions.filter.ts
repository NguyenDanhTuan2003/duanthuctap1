import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { CustomWinstonLogger, RequestContext } from '../loggers/my.logger';

interface RpcCustomError {
  statusCode?: number;
  status?: number;
  message?: string | string[];
  error?:
    | string
    | {
        statusCode?: number;
        status?: number;
        message?: string | string[];
      };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: CustomWinstonLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    //  Kiểm tra nếu là lỗi HTTP tiêu chuẩn
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const resResponse = exception.getResponse();

      if (
        typeof resResponse === 'object' &&
        resResponse !== null &&
        'message' in resResponse
      ) {
        const errorBody = resResponse as { message: string | string[] };
        message = errorBody.message;
      } else if (typeof resResponse === 'string') {
        message = resResponse;
      } else {
        message = exception.message;
      }
    }
    // Nếu là lỗi từ NATS Microservice / RPC Custom Object
    else if (typeof exception === 'object' && exception !== null) {
      const rpcErr = exception as RpcCustomError;

      // Lỗi nằm trực tiếp trong rpcErr.error (NestJS NATS thường bọc trong .error)
      if (typeof rpcErr.error === 'object' && rpcErr.error !== null) {
        const nestedErr = rpcErr.error;
        statusCode =
          nestedErr.statusCode ??
          nestedErr.status ??
          rpcErr.statusCode ??
          statusCode;
        message = nestedErr.message ?? rpcErr.message ?? message;
      }
      // Lỗi nằm ở root object { statusCode: 409, message: '...' }
      else {
        if (rpcErr.statusCode || rpcErr.status) {
          statusCode = rpcErr.statusCode ?? rpcErr.status ?? statusCode;
        }
        if (rpcErr.message) {
          message = rpcErr.message;
        }
      }
    }

    // Lấy Correlation ID ngầm từ AsyncLocalStorage
    const correlationId = RequestContext.get('correlationId');

    // Gắn Correlation ID vào Response Header cho Client
    if (correlationId) {
      response.setHeader('X-Correlation-ID', correlationId);
    }

    // GHI LOG LỖI VÀO WINSTON
    const handlerName = AllExceptionsFilter.name;
    this.logger.error(
      {
        type: 'INBOUND_ERROR',
        http: {
          method: request.method,
          path: request.originalUrl ?? request.url,
          statusCode,
        },
        error: {
          message,
          stack: exception instanceof Error ? exception.stack : undefined,
        },
      },
      handlerName,
    );

    response.status(statusCode).json({
      success: false,
      statusCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
