import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class ApprovalPayloadDto {
  @IsString()
  @IsNotEmpty()
  action: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string | Date;

  @IsString()
  @IsNotEmpty()
  fullname: string;

  @IsString()
  @IsNotEmpty()
  deviceId: string;

  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  user_id?: string;

  @IsString()
  @IsOptional()
  role?: string;
}
