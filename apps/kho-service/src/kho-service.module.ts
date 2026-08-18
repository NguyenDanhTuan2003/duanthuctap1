import { Module } from '@nestjs/common';
import { KhoController } from './kho-service.controller';
import { KhoService } from './kho-service.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Kho, KhoSchema } from './schemas/kho.schema';
import { DatabaseModule } from '@app/commons/database/database.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from '@app/commons/config/config.module';
import { CustomNatsModule } from '@app/commons/custom_natsclient_traceid/CustomNatsClient.module';

@Module({
  imports: [
    CustomNatsModule,
    AppConfigModule,

    DatabaseModule,
    MongooseModule.forFeature([{ name: Kho.name, schema: KhoSchema }]),
  ],
  controllers: [KhoController],
  providers: [KhoService, CustomWinstonLogger],
})
export class KhoServiceModule {}
