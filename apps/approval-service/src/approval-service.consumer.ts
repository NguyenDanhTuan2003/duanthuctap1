import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

import { ApprovalServiceService } from './approval-service.service';
import { List_Approval_SaveDb_message } from '@app/commons/enums/approval/approval_saveDBmessage.enum';
import { approval_change_fullname_dto } from '@app/commons/dto/aprovaldto/change_fullname.dto';

@Controller()
export class ApprovalServiceConsumer {
  constructor(
    private readonly approvalServiceService: ApprovalServiceService,
  ) {}

  @MessagePattern(List_Approval_SaveDb_message)
  async approvalrequest(@Payload() data: approval_change_fullname_dto) {
    console.log('đến chỗ lưu db rồi nhé ', data);
    return this.approvalServiceService.approvalrequest(data);
  }
}
