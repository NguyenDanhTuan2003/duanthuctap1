import { Module } from '@nestjs/common';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiGatewayService } from './api-gateway.service';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { JwtStrategy } from '@app/commons/guards/accesstojen.strategy';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'NATS_CLIENT',
        transport: Transport.NATS,
        options: {
          servers: ['nats://localhost:4222'],
        },
      },
    ]),
    ConfigModule,
  ],
  controllers: [ApiGatewayController],
  providers: [ApiGatewayService, JwtStrategy, CustomWinstonLogger],
})
export class ApiGatewayModule {}
