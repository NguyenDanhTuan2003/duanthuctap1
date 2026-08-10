import { Body, Controller, Inject, Post, Get, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';

@UseGuards(AccessTokenGuard)
@Controller('api/kho')
export class KhoController {
  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
  ) {}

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
