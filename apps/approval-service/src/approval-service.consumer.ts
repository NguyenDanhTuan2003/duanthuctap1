import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApprovalPayloadDto } from '@app/commons/dto/aprovaldto/ApprovalPayload.dto';
import { ApprovalServiceService } from './approval-service.service';

@Controller()
export class ApprovalServiceConsumer {
  constructor(
    private readonly approvalServiceService: ApprovalServiceService,
  ) {}

  @MessagePattern('approval.user.response')
  async approvalrequest(@Payload() data: ApprovalPayloadDto) {
    console.log('đến chỗ lưu db rồi nhé ', data);
    return this.approvalServiceService.approvalrequest(data);
  }
}
