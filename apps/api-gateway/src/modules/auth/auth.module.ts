import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SocketModule } from '../../socket/socket.module';

@Module({
  imports: [SocketModule],
  controllers: [AuthController],
})
export class AuthModule {}
