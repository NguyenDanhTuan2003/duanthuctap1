import { Module } from '@nestjs/common';
import { KhoController } from './kho.controller';

@Module({
  controllers: [KhoController],
})
export class KhoModule {}
