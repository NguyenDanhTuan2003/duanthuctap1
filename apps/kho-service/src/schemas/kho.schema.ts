import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as mongoose from 'mongoose';
import { Document } from 'mongoose';

export type KhoDocument = Kho & Document;

@Schema({ timestamps: true })
export class Kho {
  @Prop({ required: true })
  tenSanPham: string;

  @Prop({ required: true })
  soLuong: number;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  userId: string;
}

export const KhoSchema = SchemaFactory.createForClass(Kho);
