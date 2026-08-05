import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApprovalServiceService } from './approval-service.service';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import * as userInterface from '@app/commons/interfaces/user.interface';

@Controller('admin')
export class ApprovalServiceController {
  constructor(
    private readonly approvalServiceService: ApprovalServiceService,
  ) {}

  @UseGuards(AccessTokenGuard)
  @Patch(':id/approval')
  async aproved(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.approvalServiceService.approved_update(+id, status, user);
  }

  @Get('')
  async getallaproval() {
    return this.approvalServiceService.getallaproval();
  }

  @UseGuards(AccessTokenGuard)
  @Patch(':id/reject')
  async reject(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.approvalServiceService.reject_update(+id, status, user);
  }
}
