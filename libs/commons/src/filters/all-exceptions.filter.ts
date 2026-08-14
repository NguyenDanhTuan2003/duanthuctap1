import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { CustomWinstonLogger, RequestContext } from '../loggers/my.logger';

//decorator Catch dùng để bắt tất cả các lỗi của app
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: CustomWinstonLogger) {}

  // 1. Helper kiểm tra và ép kiểu Status Code hợp lệ
  private parseStatusCode(value: unknown, fallback: number): number {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 100 && parsed <= 599
      ? parsed
      : fallback;
  }

  // 2. Helper parse dữ liệu nếu bị bọc dạng String JSON (Type Safe)
  private safeParseJson(data: unknown): unknown {
    if (typeof data === 'string') {
      try {
        return JSON.parse(data) as unknown;
      } catch {
        return data;
      }
    }
    return data;
  }

  // 3. Helper kiểm tra đối tượng Record kiểu an toàn
  private isObject(val: unknown): val is Record<string, unknown> {
    return typeof val === 'object' && val !== null;
  }

  //hàm bắt lỗi
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    // TH 1: HTTP Exception tiêu chuẩn (REST Direct Call)
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const resResponse = exception.getResponse();

      if (this.isObject(resResponse) && 'message' in resResponse) {
        const errorBody = resResponse as { message: string | string[] };
        message = errorBody.message;
        //lỗi này thường là dto và throw ném vào obj
      } else if (typeof resResponse === 'string') {
        message = resResponse;
        //lỗi này thường là throw chỉ viết string
      } else {
        message = exception.message;
        //lỗi còn lại k biết sẽ name vào thư viện mặc định bắt ttas cả các lỗi đc viết bởi js
      }
    }
    // TH 2: Lỗi truyền qua NATS Microservice / RPC Proxy
    else if (this.isObject(exception)) {
      const errObj = exception;

      // Tìm vị trí chứa thông tin lỗi chính
      const rawPayload = errObj.error ?? errObj.response ?? errObj;
      const parsedError = this.safeParseJson(rawPayload);

      if (this.isObject(parsedError)) {
        // Lấy status code từ các vị trí phổ biến
        const rawStatus =
          parsedError.statusCode ??
          parsedError.status ??
          errObj.statusCode ??
          errObj.status;

        statusCode = this.parseStatusCode(rawStatus, statusCode);

        // Lấy message
        const rawMsg = parsedError.message ?? errObj.message;
        if (typeof rawMsg === 'string' || Array.isArray(rawMsg)) {
          message = rawMsg as string | string[];
        }
      } else if (typeof parsedError === 'string') {
        message = parsedError;
      }
    } else if (typeof exception === 'string') {
      message = exception;
    }

    // Đảm bảo tuyệt đối statusCode là Integer hợp lệ
    statusCode = this.parseStatusCode(
      statusCode,
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    // Lấy Correlation ID ngầm từ AsyncLocalStorage
    const correlationId = RequestContext.get('correlationId');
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

    // Trả về cho Client
    response.status(statusCode).json({
      success: false,
      statusCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
