// configuration.ts
export default () => ({
  database: {
    uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auth-service',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'tuan2003',

    expiresInaccess: +(process.env.JWT_EXPIRES_IN_ACCESS || 3600),
    expiresInrefresh: +(process.env.JWT_EXPIRES_IN_REFRESH || 86400),
  },
  bcrypt: {
    saltRound: +(process.env.ENCODE_PASSWORD || 10),
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: +(process.env.REDIS_PORT || 6379),
  },
  nats: {
    url: process.env.NATS_URL || 'nats://127.0.0.1:4222',
  },
});
