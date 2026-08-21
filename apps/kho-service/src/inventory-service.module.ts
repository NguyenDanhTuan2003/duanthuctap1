import { Module, ValidationPipe } from '@nestjs/common';
import { InventoryController } from './inventory-service.controller';
import { InventoryService } from './inventory-service.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Inventory, InventorySchema } from './schemas/inventory.schema';
import { DatabaseModule } from '@app/commons/database/database.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from '@app/commons/config/config.module';
import { CustomNatsModule } from '@app/commons/custom_natsclient_traceid/CustomNatsClient.module';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from '@app/commons/filters/all-exceptions.filter';
import { TransformInterceptor } from '@app/commons/interceptors/transform.interceptor';

@Module({
  imports: [
    CustomNatsModule,
    AppConfigModule,

    DatabaseModule,
    MongooseModule.forFeature([
      { name: Inventory.name, schema: InventorySchema },
    ]),
  ],
  controllers: [InventoryController],
  providers: [
    InventoryService,
    CustomWinstonLogger,
    {
      provide: APP_FILTER,
      //AllExceptionsFilter cần CustomWinstonLogger được truyền vào constructor, nên NestJS phải tự đứng ra khởi tạo instance cho nó
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    },
  ],
})
export class KhoServiceModule {}
