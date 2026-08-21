import { Injectable, LoggerService } from '@nestjs/common';
import * as winston from 'winston';
import 'winston-daily-rotate-file';
import { AsyncLocalStorage } from 'node:async_hooks';
//import này quan trọng dùng để tạo 1 trace_id cho mỗi request

export interface RequestStore {
  correlationId: string;
  _id?: string;
  role?: string;
}
//hàm này để lưu thông tin user và trace_id mỗi request truy vết được toàn bộ req kể cả đơn luồng dùng asyn/await chục lần
export class RequestContext {
  //hàm này cho bên filter và interseptor dùng setter getter chứ k phải log dùng
  private static readonly asyncLocalStorage =
    new AsyncLocalStorage<RequestStore>();
  //hàm này để lưu thông tin user và trace_id mỗi request
  static run(store: RequestStore, callback: () => void): void {
    this.asyncLocalStorage.run(store, callback);
  }
  //hàm này để lấy thông tin user và trace_id mỗi request
  static getStore(): RequestStore | undefined {
    return this.asyncLocalStorage.getStore();
  }
  static get<K extends keyof RequestStore>(
    key: K,
  ): RequestStore[K] | undefined {
    return this.getStore()?.[key];
  }
  //hàm này để lấy trace_id mỗi request
  static getCorrelationId(): string | undefined {
    return this.getStore()?.correlationId;
  }

  static getUserId(): string | undefined {
    return this.getStore()?._id;
  }
}

// định nghĩa ép kiểu mọi log ỉna phải là string cho dễ làm việc với template string bên dưới khi ghi log ví dụ: obj.string sẽ là [obj obj] k đọc đc j
const safeString = (val: unknown): string => {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val instanceof Error) return val.stack || val.message;
  return JSON.stringify(val);
};

interface LogInfo extends winston.Logform.TransformableInfo {
  service_name?: string;
  trace_id?: string;
  _id?: string;
  timestamp?: string;
  context?: string;
  stack?: string;
}

// 3. Custom Format: Tự động inject trace_id và user_id vào Winston Log Info
const injectTraceContextFormat = winston.format((info) => {
  const correlationId = RequestContext.getCorrelationId();
  const _id = RequestContext.getUserId();

  info.service_name = 'api-gateway';
  info.trace_id = correlationId || 'N/A';
  info._id = _id || 'anonymous';

  return info;
});

@Injectable()
export class CustomWinstonLogger implements LoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        injectTraceContextFormat(),
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize({ all: true }),
            winston.format.printf((info: LogInfo) => {
              const {
                timestamp,
                level,
                message,
                context,
                stack,
                trace_id,
                _id,
              } = info;

              const timeStr = safeString(timestamp);
              const levelStr = safeString(level);
              const ctxStr = context ? `[${safeString(context)}]` : '[App]';
              const traceStr = `[TraceID: ${safeString(trace_id)}]`;
              const userStr =
                _id && _id !== 'anonymous' ? `[User: ${safeString(_id)}]` : '';
              const stackStr = stack ? `\n${safeString(stack)}` : '';

              let msgStr = '';
              if (typeof message === 'object' && message !== null) {
                msgStr = JSON.stringify(message, null, 2);
              } else {
                msgStr = safeString(message);
              }

              return `${timeStr} [${levelStr}] ${ctxStr} ${traceStr}${userStr}: ${msgStr}${stackStr}`;
            }),
          ),
        }),

        // File Log tổng
        new winston.transports.DailyRotateFile({
          dirname: 'logs',
          filename: 'application-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxSize: '20m',
          maxFiles: '14d',
        }),

        // File Log lỗi
        new winston.transports.DailyRotateFile({
          level: 'error',
          dirname: 'logs',
          filename: 'error-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxSize: '20m',
          maxFiles: '30d',
        }),
      ],
    });
  }

  log(message: unknown, context?: string): void {
    this.logger.info(message as string, { context });
  }

  error(message: unknown, trace?: string, context?: string): void {
    if (trace && !context && !trace.includes('\n') && !trace.includes('at ')) {
      this.logger.error(message as string, { context: trace });
    } else {
      this.logger.error(message as string, { stack: trace, context });
    }
  }

  warn(message: unknown, context?: string): void {
    this.logger.warn(message as string, { context });
  }

  debug(message: unknown, context?: string): void {
    this.logger.debug(message as string, { context });
  }

  verbose(message: unknown, context?: string): void {
    this.logger.verbose(message as string, { context });
  }
}
