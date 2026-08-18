import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { ValidationPipe } from '@nestjs/common';
import { ApiGatewayModule } from './modules/api-gateway.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { TransformInterceptor } from 'libs/commons/src/interceptors/transform.interceptor';
import { AllExceptionsFilter } from 'libs/commons/src/filters/all-exceptions.filter';
import { createRpcError } from 'libs/commons/helpers/throw_nat_custom';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule, {
    bufferLogs: true,
  });

  // NATS Listener để nhận các Event (ví dụ: users.profile.approved) bắn Socket về Client
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [`${process.env.NATS_URL || 'nats://127.0.0.1:4222'}`],
      queue: 'api_gateway_queue',
    },
  });

  const logger = app.get(CustomWinstonLogger);
  app.useLogger(logger);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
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

  const PORT = process.env.PORT || process.env.GATEWAY_PORT || 3000;
  await app.listen(PORT);
  console.log(`API Gateway is running on: http://localhost:${PORT}`);
}

void bootstrap();
