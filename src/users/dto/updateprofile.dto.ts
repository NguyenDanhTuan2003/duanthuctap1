import { IsString, IsNotEmpty } from 'class-validator';
export class updateProfileDto {
  @IsString({ message: 'Tên phải là chuỗi' })
  @IsNotEmpty({ message: 'Tên không được để trống ' })
  username: string;
}
