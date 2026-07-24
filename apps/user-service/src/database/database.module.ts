import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        // Fallback: Thử lấy qua key custom 'database.uri', nếu không có thì lấy trực tiếp từ env key 'MONGO_URI'
        const uri =
          configService.get<string>('database.uri') ||
          configService.get<string>('MONGO_URI');

        console.log(
          '1. Giá trị MONGO_URI gốc từ process.env:',
          process.env.MONGO_URI,
        );
        console.log('2. Giá trị lấy qua ConfigService:', uri);

        return {
          uri,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
