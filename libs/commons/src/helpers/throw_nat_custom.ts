import { RpcException } from '@nestjs/microservices';

export function createRpcError(err: {
  statusCode: number;
  message: string | string[];
}) {
  const stack = new Error().stack;

  return new RpcException({
    statusCode: err.statusCode,
    message: err.message || 'Có lỗi xảy ra!',
    stack,
    error: {
      statusCode: err.statusCode,
      message: err.message || 'Có lỗi xảy ra!',
      stack,
    },
  });
}
