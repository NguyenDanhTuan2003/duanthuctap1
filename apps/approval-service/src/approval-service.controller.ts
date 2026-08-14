import { Controller } from '@nestjs/common';
import { ApprovalServiceService } from './approval-service.service';

import * as userInterface from '@app/commons/interfaces/user.interface';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller('admin')
export class ApprovalServiceController {
  constructor(
    private readonly approvalServiceService: ApprovalServiceService,
  ) {}

  @MessagePattern('admin.approve.request')
  async approveMessage(
    @Payload() data: { id: string; status: string; user: userInterface.IUser },
  ) {
    return this.approvalServiceService.approved_update(
      data.id,
      data.status,
      data.user,
    );
  }

  @MessagePattern('admin.getall.aproval')
  async getallaproval(@Payload() user: userInterface.IUser) {
    return this.approvalServiceService.getallaproval(user);
  }

  @MessagePattern('admin.reject.request')
  async rejectMessage(
    @Payload()
    data: {
      id: string;
      status: string;
      user: userInterface.IUser;
      rejectReason: string;
    },
  ) {
    return this.approvalServiceService.reject_update(
      data.id,
      data.status,
      data.user,
      data.rejectReason,
    );
  }
}
