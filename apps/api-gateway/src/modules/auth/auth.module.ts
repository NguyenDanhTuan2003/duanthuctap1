import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SocketModule } from '../../socket/socket.module';

@Module({
  imports: [
    SocketModule, // Chỉ cần SocketModule, NATS đã có CustomNatsModule toàn cục
  ],
  controllers: [AuthController],
})
export class AuthModule {}
