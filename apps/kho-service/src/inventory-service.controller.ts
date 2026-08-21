import { Controller } from '@nestjs/common';
import { InventoryService } from './inventory-service.service';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';
import * as userInterface from '@app/commons/interfaces/user.interface';

@Controller('Inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @MessagePattern('inventory.get')
  getallInventory(@Payload() user: userInterface.IUser) {
    return this.inventoryService.getInventoryById(user._id);
  }

  @MessagePattern('inventory.create')
  createInventory(
    @Payload() data: { body: create_khoDto; user: userInterface.IUser },
  ) {
    return this.inventoryService.createInventory(data.user._id, data.body);
  }
}
