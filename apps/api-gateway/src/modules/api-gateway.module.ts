import { Module, ValidationPipe } from '@nestjs/common';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';
import { AccesstokenStrategy } from '@app/commons/guards/accesstoken.strategy';
import { RefreshtokenStrategy } from '@app/commons/guards/refreshtoken.strategy';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AuthModule } from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
import { InventoryModule } from '../modules/inventory/inventory.module';
import { CustomNatsModule } from '@app/commons/custom_natsclient_traceid/CustomNatsClient.module';
import { ApprovalController } from './approval/approval.controller';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter, TransformInterceptor } from '@app/commons';
//bản chất decorator là 1 class chung nhưng mỗi loại decorator đươc viết 1 cách khác nhau nhưng mục đích vẫn là xử lý logic ngầm và khi code chỉ cần gọi ra k cần biết nó nằm đâu có logic ntn
@Module({
  imports: [
    AppConfigModule,
    RedisModule,
    AuthModule,
    UsersModule,
    InventoryModule,
    CustomNatsModule,
  ],
  providers: [
    AccesstokenStrategy,
    RefreshtokenStrategy,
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

  controllers: [ApprovalController],
})
export class ApiGatewayModule {}
