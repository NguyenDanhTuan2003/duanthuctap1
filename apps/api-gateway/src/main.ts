import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AllExceptionsFilter, TransformInterceptor } from '@app/commons';
import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule, {
    bufferLogs: true,
  });

  // 1. Lấy instance CustomWinstonLogger ra trước
  const logger = app.get(CustomWinstonLogger);

  // 2. Set logger hệ thống
  app.useLogger(logger);

  app.use(cookieParser());
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Tự động xóa bỏ các trường thừa không định nghĩa trong DTO
      transform: true, // Tự động ép kiểu dữ liệu (ví dụ: string "5" thành number 5)
    }),
  );

  app.useGlobalInterceptors(new TransformInterceptor(logger));
  app.useGlobalFilters(new AllExceptionsFilter(logger));

  // Sửa process.env.port thành process.env.PORT (viết hoa)
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
}

void bootstrap();
