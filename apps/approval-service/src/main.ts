import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AllExceptionsFilter, TransformInterceptor } from '@app/commons';
import { ValidationPipe } from '@nestjs/common';
import * as dotenv from 'dotenv';
dotenv.config();
import { ApprovalServiceModule } from './approval-service.module';

async function bootstrap() {
  const app = await NestFactory.create(ApprovalServiceModule, {
    bufferLogs: true,
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [`${process.env.NATS_URL}`],
      queue: 'approval_service_queue',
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

  await app.startAllMicroservices();

  const HTTP_PORT = process.env.APPROVAL_PORT || 3003;
  await app.startAllMicroservices();
  await app.listen(HTTP_PORT);

  console.log(
    `Approval Service HTTP is running on: http://localhost:${HTTP_PORT}`,
  );
}
void bootstrap();
