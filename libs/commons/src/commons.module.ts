import { Module } from '@nestjs/common';
import { CommonsService } from './commons.service';
import { ApprovalModule } from './approval/approval.module';

@Module({
  providers: [CommonsService],
  exports: [CommonsService],
  imports: [ApprovalModule],
})
export class CommonsModule {}
