export default () => ({
  database: {
    uri: process.env.MONGO_URI,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresInaccess: process.env.JWT_EXPIRES_IN_ACCESS,
    expiresInrefresh: process.env.JWT_EXPIRES_IN_REFRESH,
  },
  bcrypt: {
    saltRound: +(process.env.ENCODE_PASSWORD || 10),
  },
});
