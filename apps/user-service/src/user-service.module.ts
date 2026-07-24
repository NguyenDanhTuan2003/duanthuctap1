import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CustomWinstonLogger } from '@app/commons/loggers/my.logger';
import { AppConfigModule } from './config/config.module';

@Module({
  imports: [AppConfigModule, AuthModule, UsersModule],
  providers: [CustomWinstonLogger],
})
export class UserServiceModule {}
