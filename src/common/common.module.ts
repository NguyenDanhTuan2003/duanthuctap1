import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ATJwtGuard } from './guards/at.guard';
import { RefreshTokenGuard } from './guards/rf.guard';
import { LocalAuthGuard } from './guards/jwt-local.guard';
import { UserDbModule } from 'src/dbuser/dbuser.module';
import { UsersModule } from 'src/users/users.module';
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
        signOptions: {
          expiresIn: configService.get<number>('jwt.expiresInaccess'),
        },
      }),
    }),
    // THAY VÌ ĐƯA SERVICE, HÃY IMPORT MODULE CHỨA CHÚNG VÀO ĐÂY:
    UserDbModule, // Đảm bảo DbUserModule đã exports UserDbService
    UsersModule, // Đảm bảo UsersModule đã exports UsersService
  ],
  providers: [ATJwtGuard, RefreshTokenGuard, LocalAuthGuard],
  exports: [JwtModule, ATJwtGuard, RefreshTokenGuard, LocalAuthGuard],
})
export class CommonModule {}
