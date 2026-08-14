import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (value === undefined || value === null) return true;

          if (
            typeof value !== 'string' &&
            typeof value !== 'number' &&
            !(value instanceof Date)
          ) {
            return false;
          }
          //lấy dữ liệu người dùng gửi chuyển sang Date
          const inputDate = new Date(value);
          //kiểm tra xem nếu nó k xhuyeenr sang dạng date đc thì sai định dạng

          return !isNaN(inputDate.getTime()) && inputDate > new Date();
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} phải lớn hơn thời gian hiện tại`;
        },
      },
    });
  };
}
