import { Module } from '@nestjs/common';
import { KhoController } from './kho-service.controller';
import { KhoService } from './kho-service.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Kho, KhoSchema } from './schemas/kho.schema';
import { DatabaseModule } from './database/database.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AppConfigModule } from './config/config.module';

@Module({
  imports: [
    AppConfigModule,
    ClientsModule.register([
      {
        name: 'USER_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: ['nats://localhost:4222'],
        },
      },
    ]),
    DatabaseModule,
    MongooseModule.forFeature([{ name: Kho.name, schema: KhoSchema }]),
  ],
  controllers: [KhoController],
  providers: [KhoService, CustomWinstonLogger],
})
export class KhoServiceModule {}
