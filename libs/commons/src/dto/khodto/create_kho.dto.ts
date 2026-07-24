import { IsString, MinLength, IsNotEmpty, IsNumber } from 'class-validator';
export class create_khoDto {
  @IsString({ message: 'Tên sản phẩm phải là chuỗi' })
  @MinLength(1, { message: 'Tên sản phẩm phải có ít nhất 1 ký tự' })
  @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
  tenSanPham: string;

  @IsNumber({}, { message: 'Số lượng phải là số' })
  @MinLength(1, { message: 'Số lượng phải có ít nhất 1 ký tự' })
  @IsNotEmpty({ message: 'Số lượng không được để trống' })
  soLuong: number;
}
