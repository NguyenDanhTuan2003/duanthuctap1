import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserDbModule } from 'src/dbuser/dbuser.module';

@Module({
  imports: [UserDbModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
