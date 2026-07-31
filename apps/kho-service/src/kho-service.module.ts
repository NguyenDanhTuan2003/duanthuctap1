import { Module } from '@nestjs/common';
import { KhoController } from './kho-service.controller';
import { KhoService } from './kho-service.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Kho, KhoSchema } from './schemas/kho.schema';
import { DatabaseModule } from '@app/database/database.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AppConfigModule } from '@app/commons/config/config.module';
import { ConfigService } from '@nestjs/config'; // 👈 Import ConfigService

@Module({
  imports: [
    AppConfigModule,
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
    MongooseModule.forFeature([{ name: Kho.name, schema: KhoSchema }]),
  ],
  controllers: [KhoController],
  providers: [KhoService, CustomWinstonLogger],
})
export class KhoServiceModule {}
