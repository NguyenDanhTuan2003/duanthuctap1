import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { loginDto } from '../authdto/login.dto';

export class ApprovalPayloadDto {
  @IsString()
  @IsNotEmpty()
  action: string;

  @ValidateNested()
  @Type(() => loginDto)
  data: loginDto;

  @IsOptional()
  @IsDateString()
  expiresAt?: string | Date;

  @IsString()
  @IsOptional()
  fullname?: string;

  @IsString()
  @IsOptional()
  deviceId?: string;
}
