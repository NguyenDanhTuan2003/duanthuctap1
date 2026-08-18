import { RpcException } from '@nestjs/microservices';

export function createRpcError(
  statusCode: number,
  message: string | string[],
): RpcException {
  const stack = new Error().stack;

  return new RpcException({
    statusCode,
    message,
    stack, // 👈 Truyền stack qua payload NATS
    error: {
      statusCode,
      message,
      stack,
    },
  });
}
