import { NestFactory } from '@nestjs/core';
import { KhoServiceModule } from './inventory-service.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AllExceptionsFilter, TransformInterceptor } from '@app/commons';
import { ValidationPipe } from '@nestjs/common';
import * as dotenv from 'dotenv';
dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create(KhoServiceModule, {
    bufferLogs: true,
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [`${process.env.NATS_URL || 'nats://127.0.0.1:4222'}`],
      queue: 'inventory_service_queue',
    },
  });

  const logger = app.get(CustomWinstonLogger);
  app.useLogger(logger);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new TransformInterceptor(logger));
  app.useGlobalFilters(new AllExceptionsFilter(logger));

  //  KÍCH HOẠT TẤT CẢ MICROSERVICES ĐÃ CONNECT (NATS)
  await app.startAllMicroservices();

  //  LẮNG NGHE CỔNG HTTP ĐỂ TEST TRỰC TIẾP
  const HTTP_PORT = process.env.KHO_PORT || 3001;
  await app.listen(HTTP_PORT);

  console.log(`Kho Service HTTP is running on: http://localhost:${HTTP_PORT}`);
}
void bootstrap();
