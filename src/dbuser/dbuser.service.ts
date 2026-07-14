import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './schemas/user.schema'; // Import tại chỗ

@Injectable()
export class UserDbService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async findMinimalUserByEmail(email: string) {
    return this.userModel.findOne({ email }).lean();
  }
}
