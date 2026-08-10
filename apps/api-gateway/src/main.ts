import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './modules/api-gateway.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AllExceptionsFilter, TransformInterceptor } from '@app/commons';
import cookieParser from 'cookie-parser';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule, {
    bufferLogs: true,
  });

  const logger = app.get(CustomWinstonLogger);
  app.useLogger(logger);

  app.use(cookieParser());
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [`${process.env.NATS_URL}`],
      queue: 'approval_service_queue',
    },
  });

  app.enableCors({
    origin: ['http://localhost:3000', process.env.CLIENT_URL].filter(
      Boolean,
    ) as string[],
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new TransformInterceptor(logger));
  app.useGlobalFilters(new AllExceptionsFilter(logger));

  await app.startAllMicroservices();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
}

void bootstrap();
