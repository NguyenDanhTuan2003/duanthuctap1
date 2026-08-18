import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';
import { AccesstokenStrategy } from '@app/commons/guards/accesstoken.strategy';
import { RefreshtokenStrategy } from '@app/commons/guards/refreshtoken.strategy';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AuthModule } from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
import { KhoModule } from '../modules/kho/kho.module';
import { SocketModule } from '../socket/socket.module';
import { CustomNatsModule } from '@app/commons/custom_natsclient_traceid/CustomNatsClient.module';
//bản chất decorator là 1 class chung nhưng mỗi loại decorator đươc viết 1 cách khác nhau nhưng mục đích vẫn là xử lý logic ngầm và khi code chỉ cần gọi ra k cần biết nó nằm đâu có logic ntn
@Module({
  imports: [
    SocketModule,
    AppConfigModule,
    RedisModule,
    AuthModule,
    UsersModule,
    KhoModule,
    CustomNatsModule,
  ],
  providers: [AccesstokenStrategy, RefreshtokenStrategy, CustomWinstonLogger],
})
export class ApiGatewayModule {}
