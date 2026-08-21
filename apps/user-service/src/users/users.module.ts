import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User } from './schemas/user.schema';
import { UserSchema } from './schemas/user.schema';
import { DatabaseModule } from '@app/commons/database/database.module';
import { UsersConsumer } from './users.consumer';
import { CustomWinstonLogger } from '@app/commons';

@Module({
  imports: [
    DatabaseModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [UsersController, UsersConsumer],
  providers: [UsersService, CustomWinstonLogger],
  exports: [UsersService, MongooseModule],
})
export class UsersModule {}
