import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        // Fallback 3 lớp: database.uri -> MONGO_URI -> Mặc định local
        const uri =
          configService.get<string>('database.uri') ||
          configService.get<string>('MONGO_URI') ||
          'mongodb://127.0.0.1:27017/auth-service'; // 👈 Thêm fallback chuỗi cứng ở đây

        return {
          uri,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
