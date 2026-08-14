import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

// Mở CORS để Frontend ở port khác có thể connect được
@WebSocketGateway({ cors: { origin: '*' } })
export class AppSocketGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server; // Đây chính là biến dùng để bắn '.emit' đi khắp nơi

  // Khi có người kết nối
  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  // Khi người dùng tắt web/app
  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  // Lắng nghe Client gửi lên mã deviceId để gom vào "Room"
  @SubscribeMessage('register_device')
  async handleRegisterDevice(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: string | { deviceId: string },
  ) {
    const deviceId = typeof data === 'string' ? data : data?.deviceId;
    if (deviceId) {
      await client.join(deviceId);
    }
  }
}
