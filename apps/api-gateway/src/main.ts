import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

import { ApiGatewayModule } from './modules/api-gateway.module';

import cookieParser from 'cookie-parser';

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
  app.use(cookieParser());

  await app.startAllMicroservices();

  const PORT = process.env.PORT || process.env.GATEWAY_PORT || 3000;
  await app.listen(PORT);
  console.log(`API Gateway is running on: http://localhost:${PORT}`);
}

void bootstrap();
