import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from '@app/commons/config/config.module';
import { RedisModule } from '@app/commons/database/redis.module';

@Module({
  imports: [AppConfigModule, RedisModule, AuthModule, UsersModule],
  providers: [CustomWinstonLogger],
})
export class UserServiceModule {}
