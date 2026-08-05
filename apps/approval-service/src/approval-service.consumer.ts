import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApprovalPayloadDto } from '@app/commons/dto/aprovaldto/ApprovalPayload.dto';
import { ApprovalServiceService } from './approval-service.service';

@Controller()
export class ApprovalServiceConsumer {
  constructor(
    private readonly approvalServiceService: ApprovalServiceService,
  ) {}

  @MessagePattern('approval.request')
  async approvalrequest(@Payload() data: ApprovalPayloadDto) {
    return this.approvalServiceService.approvalrequest(data);
  }
}
