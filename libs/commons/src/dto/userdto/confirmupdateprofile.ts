import { IsString, IsNotEmpty } from 'class-validator';
export class updateprofile_confirmDto {
  @IsString({ message: 'Tên phải là chuỗi' })
  @IsNotEmpty({ message: 'Tên không được để trống ' })
  fullname: string;
  @IsString({ message: 'claimCode phải là string' })
  @IsNotEmpty({ message: 'claimCode không thể để trống' })
  claimCode: string;

  @IsString({ message: 'email phải là string' })
  @IsNotEmpty({ message: 'email không được để trống' })
  email: string;

  @IsString({ message: 'deviceId phải là string' })
  @IsNotEmpty({ message: 'deviceId không được để trống' })
  deviceId: string;
}
