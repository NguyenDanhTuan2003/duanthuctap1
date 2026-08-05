import { Module } from '@nestjs/common';
import { ApprovalServiceController } from './approval-service.controller';
import { ApprovalServiceService } from './approval-service.service';
import { AppConfigModule } from '@app/commons/config/config.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { DatabaseModule } from '@app/commons/database/database.module';
import { MongooseModule } from '@nestjs/mongoose';
import { Approval, ApprovalRequestSchema } from './schemas/approval.schema';

@Module({
  imports: [
    AppConfigModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
      },
    }),
    // Đăng ký tên Queue dùng cho việc duyệt tự động
    BullModule.registerQueue({
      name: 'approval-expiration-queue',
    }),
    ClientsModule.registerAsync([
      {
        name: 'USER_SERVICE',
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
  controllers: [ApprovalServiceController],
  providers: [ApprovalServiceService],
})
export class ApprovalServiceModule {}
