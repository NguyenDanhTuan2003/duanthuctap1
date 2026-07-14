import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService, ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      //dùng forroot ở đây là vì chỉ khai báo 1 lần dùng chung cho toàn bộ dự ánvaf sẽ gọi bằng forfeature và nó là global
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        console.log(
          '1. Giá trị DATABASE_URI gốc từ .env:',
          process.env.MONGO_URI,
        );
        console.log(
          '2. Giá trị lấy qua ConfigService:',
          configService.get('database.uri'),
        );
        return {
          uri: configService.get<string>('database.uri'),
        };
      },
    }),
  ],
})
export class DatabaseModule {}
//tại sao ông configservice này lại đc lôi ra dùng trong khi nó chưa có
//  giá trị thì thằng này nó có sẵn trong nest và được new sẵn rồi k giống controller là kiểu
// động phải có construcor và khai báo lúc cần truyền tham số gì vào nó linh hoạt
//useFactory sẽ lấy thông tin tử evn mà tôi vừa ném nó vào config
