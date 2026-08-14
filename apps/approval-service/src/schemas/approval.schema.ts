import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ApprovalRequestDocument = Approval & Document;

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Schema({ timestamps: true })
export class Approval {
  @Prop({ required: true })
  requestName: string;

  @Prop({
    type: String,
    enum: ApprovalStatus,
    default: ApprovalStatus.PENDING,
  })
  status: ApprovalStatus;

  @Prop({ type: Object, required: true })
  payload: Record<string, any>;

  @Prop({ type: Object })
  oldData?: Record<string, any>; // Dữ liệu cũ

  @Prop({ type: Object })
  newData?: Record<string, any>; // Dữ liệu mới

  @Prop({ required: true })
  createdByUserName: string; // Tên người tạo yêu cầu

  @Prop({ type: Date })
  expiresAt?: Date; // Thời gian hết hạn

  @Prop()
  approvedByUserName?: string; // Tên người duyệt

  @Prop({ type: Date })
  approvedAt?: Date; // Thời gian duyệt

  @Prop()
  rejectReason?: string; // Lý do từ chối

  @Prop({ type: Date })
  rejectAt?: Date; // Thời gian từ chối

  @Prop()
  rejectByUserName?: string; // Tên người từ chối
}

export const ApprovalRequestSchema = SchemaFactory.createForClass(Approval);
