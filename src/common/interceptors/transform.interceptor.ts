import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response } from 'express';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpContext = context.switchToHttp();
    const response: Response = httpContext.getResponse();
    const statusCode = response.statusCode;

    return next.handle().pipe(
      map((data: Record<string, unknown>) => {
        const customMessage = data?.message || 'Success';
        const customSuccess = data?.success !== undefined ? data.success : true;

        const responseData: unknown =
          data?.data !== undefined ? data.data : data;

        if (
          responseData &&
          typeof responseData === 'object' &&
          !Array.isArray(responseData)
        ) {
          const targetObj = responseData as Record<string, unknown>;
          delete targetObj.message;
          delete targetObj.success;
        }

        return {
          success: customSuccess,
          statusCode: statusCode,
          message: customMessage,
          timestamp: new Date().toISOString(),
          data: responseData || {},
        };
      }),
    );
  }
}
