import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Inventory } from './schemas/inventory.schema';
import { Model } from 'mongoose';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import { firstValueFrom } from 'rxjs';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';

// Định nghĩa interface cho User nhận về từ user-service
interface User {
  _id: string | { toString(): string };
  [key: string]: any;
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(Inventory.name)
    private readonly inventoryModel: Model<Inventory>,
    private readonly client: CustomNatsClient,
  ) {}

  async getInventoryById(userId: string) {
    return this.inventoryModel.find({ userId }).lean();
  }

  async createInventory(userId: string, create_inventory: create_khoDto) {
    return await this.inventoryModel.create({
      ...create_inventory,
      userId,
    });
  }

  async getAllInventory() {
    const danhsachInventory = await this.inventoryModel.find().lean().exec();
    if (danhsachInventory.length === 0) return [];

    const uniqueUserIds = Array.from(
      new Set(
        danhsachInventory
          .map((inventory) => inventory.userId?.toString())
          .filter(Boolean),
      ),
    );
    if (uniqueUserIds.length === 0) return danhsachInventory;
    const thongtinuser = await firstValueFrom<User[]>(
      this.client.send('users.get_batch', { ids: uniqueUserIds }),
    );

    const userMap: Record<string, User> = {};
    thongtinuser.forEach((user: User) => {
      userMap[user._id.toString()] = user;
    });

    const danhsachInventoryWithUser = danhsachInventory.map((inventory) => ({
      ...inventory,
      user: inventory.userId ? userMap[inventory.userId.toString()] : undefined,
    }));

    return danhsachInventoryWithUser;
  }
}
