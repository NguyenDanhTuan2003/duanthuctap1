import { Controller } from '@nestjs/common';
import { UsersService } from './users.service';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import * as userInterface from '@app/commons/interfaces/user.interface';
import { firstValueFrom } from 'rxjs';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { ApprovalStatus } from '@app/commons/enums/approval-status.enum';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { updateprofile_confirmDto } from '@app/commons/dto/userdto/confirmupdateprofile';

@Controller()
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly clientProxy: CustomNatsClient,
  ) {}

  @MessagePattern('users.profile')
  checkProfile(@Payload() user: userInterface.IUser) {
    return this.usersService.checkprofile(user);
  }

  @MessagePattern('users.updateprofile')
  updateProfile(
    @Payload()
    data: {
      body: updateProfileDto;
      user: userInterface.IUser;
      deviceId: string;
    },
  ) {
    return this.usersService.Updateprofile(data.user, data.body, data.deviceId);
  }

  @MessagePattern('users.change-password')
  changePassword(
    @Payload() data: { body: updatePasswordDto; user: userInterface.IUser },
  ) {
    return this.usersService.changePassword(data.user, data.body);
  }

  @MessagePattern('users.get_batch')
  async getUsersBatch(@Payload() data: { ids: string[] }) {
    return await this.usersService.findUsersByIds(data.ids);
  }
  @EventPattern('approval.response')
  async handleApprovalResponse(
    @Payload() data: userInterface.IApprovalUpdateData,
  ) {
    if (data.status == ApprovalStatus.APPROVED) {
      const updatedata = await this.usersService.updateUser(
        data.email,
        data.payload,
      );
      const data_socket = {
        ...data,
        updatedata: updatedata,
      };
      await firstValueFrom(
        this.clientProxy.emit('users.profile.approved', data_socket),
      );
    }
    if (data.status == ApprovalStatus.REJECTED) {
      await firstValueFrom(
        this.clientProxy.emit('users.profile.rejected', {
          ...data,
        }),
      );
    }
  }
  @MessagePattern('users.updateprofile.confirm')
  updateProfileConfirm(
    @Payload()
    data: {
      body: updateprofile_confirmDto;
      deviceId: string;
    },
  ) {
    return this.usersService.updateprofile_confirm(data.body, data.deviceId);
  }
}
