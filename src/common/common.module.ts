import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ATJwtGuard } from './guards/accesstoken.guard.ts/at.guard';
import { LocalAuthGuard } from './guards/jwt_local.guard.ts/jwt-local.guard';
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
    UsersModule,
  ],
  providers: [ATJwtGuard, LocalAuthGuard],
  exports: [JwtModule, ATJwtGuard, LocalAuthGuard],
})
export class CommonModule {}
