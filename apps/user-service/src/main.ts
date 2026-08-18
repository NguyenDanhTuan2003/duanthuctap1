import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { UserServiceModule } from './user-service.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { TransformInterceptor } from 'libs/commons/src/interceptors/transform.interceptor';
import { AllExceptionsFilter } from 'libs/commons/src/filters/all-exceptions.filter';
import { createRpcError } from 'libs/commons/helpers/throw_nat_custom';

async function bootstrap() {
  const app = await NestFactory.create(UserServiceModule, {
    bufferLogs: true,
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [`${process.env.NATS_URL}`],
      queue: 'user_service_queue',
    },
  });

  const logger = app.get(CustomWinstonLogger);
  app.useLogger(logger);

  app.useGlobalPipes(
    new ValidationPipe({
      exceptionFactory: (errors) => {
        const messages = errors.map((err) =>
          Object.values(err.constraints || {}).join(', '),
        );

        return createRpcError(400, messages.join('; '));
      },
    }),
  );

  app.useGlobalInterceptors(new TransformInterceptor(logger));
  app.useGlobalFilters(new AllExceptionsFilter(logger));
  await app.startAllMicroservices();

  const HTTP_PORT = process.env.USER_SERVICE_PORT || 3002;
  await app.listen(HTTP_PORT);

  console.log(`User Service HTTP is running on: http://localhost:${HTTP_PORT}`);
}
void bootstrap();
