import {
  Body,
  Controller,
  Post,
  Get,
  Put,
  UseGuards,
  Headers,
  Patch,
} from '@nestjs/common';
import { AccessTokenGuard } from '@app/commons/guards/accesstoken.guard';
import { CurrentUser } from '@app/commons/decorators/data-jwt.decorator';
import { updateProfileDto } from '@app/commons/dto/userdto/updateprofile.dto';
import { updatePasswordDto } from '@app/commons/dto/userdto/updatepassword.dto';
import * as userInterface from 'libs/commons/src/interfaces/user.interface';
import { CustomNatsClient } from '@app/commons/custom_natsclient_traceid/custom-nats.client';
import { EventPattern, Payload } from '@nestjs/microservices';
import { AppSocketGateway } from '../../socket/socket.gateway';
import { updateprofile_confirmDto } from '@app/commons/dto/userdto/confirmupdateprofile';

@Controller('api/users')
export class UsersController {
  constructor(
    private readonly natsClient: CustomNatsClient,
    private readonly socketGateway: AppSocketGateway,
  ) {}

  @Get('profile')
  checkprofile(@CurrentUser() user: userInterface.IUser) {
    return this.natsClient.send('users.profile', user);
  }

  @UseGuards(AccessTokenGuard)
  @Put('profile')
  updateprofile_approval(
    @Headers('x-device-id') deviceId: string,
    @Body() body: updateProfileDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.updateprofile', {
      body,
      user,
      deviceId,
    });
  }
  @Patch('profile')
  updateprofile_confirm(
    @Headers('x-device-id') deviceId: string,
    @Body() body: updateprofile_confirmDto,
  ) {
    return this.natsClient.send('users.updateprofile.confirm', {
      body,
      deviceId,
    });
  }
  @UseGuards(AccessTokenGuard)
  @Post('change-password')
  updatepassword(
    @Headers('x-device-id') deviceId: string,
    @Body() body: updatePasswordDto,
    @CurrentUser() user: userInterface.IUser,
  ) {
    return this.natsClient.send('users.change-password', { body, user });
  }
  @EventPattern('users.profile.approved')
  pushSocketToClient(@Payload() data: userInterface.IApprovalUpdateData) {
    console.log(
      'NATS ĐÃ GỌI TỚI GATEWAY APROVED, CHUẨN BỊ BẮN SOCKET CHO:',
      data.deviceId,
    );
    this.socketGateway.server
      .to(data.deviceId)
      .emit('update_profile_approved', {
        message: 'Sửa tên thành công',
        ...data,
      });
  }
  @EventPattern('users.profile.rejected')
  pushSocketToClientRejected(
    @Payload() data: userInterface.IApprovalUpdateData,
  ) {
    console.log(
      'NATS ĐÃ GỌI TỚI GATEWAY REJECT, CHUẨN BỊ BẮN SOCKET CHO:',
      data.deviceId,
    );
    this.socketGateway.server
      .to(data.deviceId)
      .emit('update_profile_rejected', {
        message: 'Sửa tên không thành công ',
        ...data,
      });
  }
  @EventPattern('approval.timeout')
  aproval_timeout(
    @Payload()
    data: userInterface.IApprovalUpdateData & { message: string },
  ) {
    console.log(
      'Nats đã bắn dữ liệu cho gateway chuẩn bị bắn SOCKET cho:',
      data.deviceId,
    );
    this.socketGateway.server.to(data.deviceId).emit('login_timeout', data);
  }
}
