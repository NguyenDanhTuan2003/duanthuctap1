import {
  IsDateString,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

export class approval_change_fullname_dto {
  @IsString()
  @IsNotEmpty()
  action: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string | Date;

  @IsString()
  @IsOptional()
  email: string;

  @IsString()
  @IsOptional()
  user_id?: string;

  @IsString()
  @IsOptional()
  role?: string;

  @IsObject()
  @IsOptional()
  oldData: Record<string, any>;

  @IsObject()
  @IsOptional()
  newData: Record<string, any>;

  @IsString()
  @IsNotEmpty()
  messageName: string;
}
