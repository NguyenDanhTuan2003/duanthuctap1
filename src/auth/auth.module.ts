import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { CommonModule } from 'src/common/common.module';
import { PassportModule } from '@nestjs/passport';
import { LocalStrategy } from './strategies/local.strategy';
import { AccessTokenStrategy } from './strategies/at.strategy';
import { RefreshTokenStrategy } from './strategies/rf.strategy';
import { JwtModule } from '@nestjs/jwt';
import { UserDbModule } from '../dbuser/dbuser.module';

@Module({
  imports: [UserDbModule, CommonModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    LocalStrategy,
    AccessTokenStrategy,
    RefreshTokenStrategy,
  ],
  exports: [AuthService, PassportModule],
  // import pasportmodule tức là import 2 chiến lước startegy
})
export class AuthModule {}
