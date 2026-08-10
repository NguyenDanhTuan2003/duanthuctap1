import { Module } from '@nestjs/common';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';
import { AccesstokenStrategy } from '@app/commons/guards/accesstoken.strategy';
import { RefreshtokenStrategy } from '@app/commons/guards/refreshtoken.strategy';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';

import { NatsClientModule } from '../shared/nats-client/nats-client.module';
import { AuthModule } from '../modules/auth/auth.module';
import { UsersModule } from '../modules/users/users.module';
import { KhoModule } from '../modules/kho/kho.module';
import { SocketModule } from '../socket/socket.module';

@Module({
  imports: [
    SocketModule,
    AppConfigModule,
    RedisModule,
    NatsClientModule,
    AuthModule,
    UsersModule,
    KhoModule,
  ],
  providers: [AccesstokenStrategy, RefreshtokenStrategy, CustomWinstonLogger],
})
export class ApiGatewayModule {}
