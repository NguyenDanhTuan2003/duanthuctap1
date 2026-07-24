import { Module, Global } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import * as path from 'path';
import configuration from './configuration';

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      // 🟢 Dùng path.resolve để luôn tìm thấy file .env ở thư mục gốc dự án
      envFilePath: path.resolve(process.cwd(), '.env'),
      isGlobal: true,
      load: [configuration],
    }),
  ],
  exports: [NestConfigModule],
})
export class AppConfigModule {}
