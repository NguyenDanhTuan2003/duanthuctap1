import { IsFutureDate } from '@app/commons/decorators/is-future-date.decorator';
import {
  IsString,
  IsEmail,
  MinLength,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';
import { Transform, TransformFnParams } from 'class-transformer';
export class loginDto {
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @IsNotEmpty({ message: 'Email không được để trống' })
  email: string;

  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  password: string;

  //hàm new Date() này sẽ ép kiểu thường về kiểu date dó thư việt tự validate và khi so sánh thì sẽ quy đổi ra số để trừ đi
  @IsOptional()
  @IsFutureDate({
    message: 'Thời gian hết hạn phải sau thời gian hiện tại',
  })
  @Transform(({ value }: TransformFnParams) => {
    if (!value) return undefined;
    return new Date(value as string | Date | number);
  })
  expiresAt?: Date;
}
