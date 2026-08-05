import { Module } from '@nestjs/common';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiGatewayService } from './api-gateway.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AccesstokenStrategy } from '@app/commons/guards/accesstoken.strategy';
import { RefreshtokenStrategy } from '@app/commons/guards/refreshtoken.strategy';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    AppConfigModule,
    RedisModule,
    ClientsModule.registerAsync([
      {
        name: 'NATS_CLIENT',
        imports: [AppConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [
              configService.get<string>('NATS_URL') ||
                configService.get<string>('nats.url') ||
                'nats://127.0.0.1:4222',
            ],
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [ApiGatewayController],
  providers: [
    ApiGatewayService,
    AccesstokenStrategy,
    RefreshtokenStrategy,
    CustomWinstonLogger,
  ],
})
export class ApiGatewayModule {}
