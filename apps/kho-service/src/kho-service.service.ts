import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Kho } from './schemas/kho.schema';
import { Model } from 'mongoose';
import { create_khoDto } from '@app/commons/dto/khodto/create_kho.dto';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

// Định nghĩa interface cho User nhận về từ user-service
interface User {
  _id: string | { toString(): string };
  [key: string]: any;
}

@Injectable()
export class KhoService {
  constructor(
    @InjectModel(Kho.name) private readonly khoModel: Model<Kho>,
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
  ) {}

  async getKhobyId(userId: string) {
    return await this.khoModel.findById(userId).lean();
  }

  async createKho(userId: string, create_kho: create_khoDto) {
    return await this.khoModel.create({
      ...create_kho,
      userId,
    });
  }

  async getAllKho() {
    const danhsachKho = await this.khoModel.find().lean().exec();
    if (danhsachKho.length === 0) return [];

    const uniqueUserIds = Array.from(
      new Set(danhsachKho.map((kho) => kho.userId?.toString()).filter(Boolean)),
    );
    if (uniqueUserIds.length === 0) return danhsachKho;
    const thongtinuser = await firstValueFrom<User[]>(
      this.userClient.send('users.get_batch', { ids: uniqueUserIds }),
    );

    const userMap: Record<string, User> = {};
    thongtinuser.forEach((user: User) => {
      userMap[user._id.toString()] = user;
    });

    const danhsachKhoWithUser = danhsachKho.map((kho) => ({
      ...kho,
      user: kho.userId ? userMap[kho.userId.toString()] : undefined,
    }));

    return danhsachKhoWithUser;
  }
}
