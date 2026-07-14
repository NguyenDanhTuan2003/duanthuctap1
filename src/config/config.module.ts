import { Module, Global } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import configuration from './configuration';
//thư viện configmodule dùng để quản lý cấu hình, ví dụ như chuỗi kết nối database
//tôi sẽ custom lại configmudule gốc này biến nó thành của tôi và ném nó vào module
//điều gì sẽ xảy ra: cái thằng configmodule gốc sẽ bị ghi đè bới configmodule của tôi khi đc khai báo trong app.module

@Global()
//chìa khóa giúp tôi ghi đè
@Module({
  imports: [
    NestConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [configuration],
      //isGlobal dùng để quest file env và lôi ra dùng
    }),
  ],
  exports: [NestConfigModule],
})
export class ConfigModule {}
// file này dùng để lấy danh sách toàn bộ env có trong production để lôi ra cho service dùng hoặc mọi file trong dự án dùng
