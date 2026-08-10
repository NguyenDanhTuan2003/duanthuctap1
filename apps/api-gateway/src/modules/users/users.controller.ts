import {
  Body,
  Controller,
  Inject,
  Post,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';

@UseGuards(AccessTokenGuard)
@Controller('api/users')
export class UsersController {
  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
  ) {}

  @Get('profile')
  checkprofile(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('users.profile', user);
  }

  @Put('profile')
  updateprofile(
    @Body() body: updateProfileDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.updateprofile', { body, user });
  }

  @Post('change-password')
  updatepassword(
    @Body() body: updatePasswordDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.change-password', { body, user });
  }
}
