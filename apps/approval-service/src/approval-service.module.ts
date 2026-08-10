import { Module } from '@nestjs/common';
import { ApprovalServiceController } from './approval-service.controller';
import { ApprovalServiceService } from './approval-service.service';
import { AppConfigModule } from '@app/commons/config/config.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from '@app/commons/database/database.module';
import { MongooseModule } from '@nestjs/mongoose';
import { Approval, ApprovalRequestSchema } from './schemas/approval.schema';
import { BullModule } from '@nestjs/bullmq';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { ApprovalServiceConsumer } from './approval-service.consumer';
import { ApprovalExpirationProcessor } from './approval-expiration.processor';

@Module({
  imports: [
    AppConfigModule,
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
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const isTls = configService.get<string>('REDIS_TLS') === 'true';

        return {
          connection: {
            host: configService.get<string>('REDIS_HOST'),
            port: Number(configService.get<number>('REDIS_PORT')) || 6379,
            username: 'default',
            password: configService.get<string>('REDIS_PASSWORD'),
            ...(isTls && { tls: {} }),
          },
        };
      },
    }),
    BullModule.registerQueue({
      name: 'approval-expiration-queue',
    }),
    ClientsModule.registerAsync([
      {
        name: 'NATS_SERVICE', // Sửa/Thêm token NATS_SERVICE để inject vào ApprovalServiceService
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
      {
        name: 'USER_SERVICE', // Giữ lại USER_SERVICE nếu service của bạn gọi cả sang User Service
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
    DatabaseModule,
    MongooseModule.forFeature([
      { name: Approval.name, schema: ApprovalRequestSchema },
    ]),
  ],
  controllers: [ApprovalServiceController, ApprovalServiceConsumer],
  providers: [
    ApprovalServiceService,
    CustomWinstonLogger,
    ApprovalExpirationProcessor,
  ],
})
export class ApprovalServiceModule {}
