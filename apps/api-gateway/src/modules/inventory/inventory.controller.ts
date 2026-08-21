import { Body, Controller, Post, Get, UseGuards } from '@nestjs/common';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import * as userInterface from '@app/commons/interfaces/user.interface';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';

@UseGuards(AccessTokenGuard)
@Controller('api/inventory')
export class InventoryController {
  constructor(private readonly natsClient: CustomNatsClient) {}

  @Get()
  getInventory(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('inventory.get', user);
  }

  @Post()
  createkho(
    @Body() body: create_khoDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('inventory.create', { body, user });
  }
}
