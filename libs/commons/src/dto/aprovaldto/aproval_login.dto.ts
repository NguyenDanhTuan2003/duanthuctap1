import { IsNotEmpty, IsString } from 'class-validator';

export class Approval_login_dto {
  @IsString({ message: 'email phải là string' })
  @IsNotEmpty({ message: 'email không được để trống' })
  email: string;

  @IsString({ message: 'deviceId phải là string' })
  @IsNotEmpty({ message: 'deviceId không được để trống' })
  deviceId: string;

  @IsString({ message: 'role phải là string' })
  @IsNotEmpty({ message: 'role không được để trống' })
  role: string;

  @IsString({ message: 'fullname phải là string' })
  @IsNotEmpty({ message: 'fullname không được để trống' })
  fullname: string;

  @IsString({ message: 'status phải là string' })
  @IsNotEmpty({ message: 'status không được để trống' })
  status: string;

  @IsString({ message: 'claimCode phải là string' })
  @IsNotEmpty({ message: 'claimCode không thể để trống' })
  claimCode: string;
}
