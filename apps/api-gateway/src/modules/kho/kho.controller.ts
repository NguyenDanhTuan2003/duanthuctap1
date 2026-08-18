import { Body, Controller, Post, Get, UseGuards } from '@nestjs/common';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';

@UseGuards(AccessTokenGuard)
@Controller('api/kho')
export class KhoController {
  constructor(private readonly natsClient: CustomNatsClient) {}

  @Get()
  getkho(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('kho.get', user);
  }

  @Post()
  createkho(
    @Body() body: create_khoDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('kho.create', { body, user });
  }
}
