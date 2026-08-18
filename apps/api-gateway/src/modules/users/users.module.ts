import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { SocketModule } from '../../socket/socket.module';

@Module({
  imports: [SocketModule],
  controllers: [UsersController],
})
export class UsersModule {}
