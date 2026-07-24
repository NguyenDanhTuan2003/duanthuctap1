import { Controller } from '@nestjs/common';
import { KhoService } from './kho-service.service';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';
import * as userInterface from '@app/commons/interfaces/user.interface';

@Controller('Kho')
export class KhoController {
  constructor(private readonly khoService: KhoService) {}

  @MessagePattern('kho.get')
  getallKho(@Payload() user: userInterface.IUser) {
    return this.khoService.getKhobyId(user._id);
  }

  @MessagePattern('kho.create')
  createKho(
    @Payload() data: { body: create_khoDto; user: userInterface.IUser },
  ) {
    return this.khoService.createKho(data.user._id, data.body);
  }
}
