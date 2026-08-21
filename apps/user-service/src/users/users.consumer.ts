import { Controller } from '@nestjs/common';

import { UsersService } from './users.service';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';

import { MessagePattern, Payload } from '@nestjs/microservices';
import * as userInterface from '@app/commons/interfaces/user.interface';
import { list_messageName_enum } from '@app/commons/enums/approval/list_messageName.enum';

@Controller()
export class UsersConsumer {
  constructor(
    private readonly usersService: UsersService,
    private readonly clientProxy: CustomNatsClient,
  ) {}

  @MessagePattern(list_messageName_enum.patch_fullname)
  async handleApprovalResponse(
    @Payload() data: userInterface.IApprovalUpdateData,
  ) {
    return await this.usersService.updateUser(data);
  }
}
