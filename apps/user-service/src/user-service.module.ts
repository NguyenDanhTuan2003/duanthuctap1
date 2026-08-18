import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';
import { ApprovalModule } from '@app/commons/approval/approval.module';
import { CustomNatsModule } from '@app/commons/custom_natsclient_traceid/CustomNatsClient.module';

@Module({
  imports: [
    CustomNatsModule,
    AppConfigModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ApprovalModule,
  ],
  providers: [CustomWinstonLogger],
})
export class UserServiceModule {}
