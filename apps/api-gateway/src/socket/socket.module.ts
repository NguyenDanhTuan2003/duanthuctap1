import { Global, Module } from '@nestjs/common';
import { AppSocketGateway } from './socket.gateway';

@Global()
@Module({
  //muốn custom thư viện ngoài mà k muốn tự new màd muốn dùng k cần biết nó nằm đâu có bao nhiêu logic cần new thì ném vào provider cho nest tự new tự tìm
  providers: [AppSocketGateway],
  exports: [AppSocketGateway],
})
export class SocketModule {}
