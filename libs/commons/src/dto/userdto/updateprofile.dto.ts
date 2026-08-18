import { IsFutureDate } from '@app/commons/decorators/is-future-date.decorator';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { Transform, TransformFnParams } from 'class-transformer';
export class updateProfileDto {
  @IsString({ message: 'Tên phải là chuỗi' })
  @IsNotEmpty({ message: 'Tên không được để trống ' })
  fullname: string;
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
