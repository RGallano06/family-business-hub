// server/config.js
// Central place to read environment variables so nothing else in the
// codebase reads process.env directly or hardcodes localhost/ports.

require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3443,
  nodeEnv: process.env.NODE_ENV || 'development',
  sslKeyPath: process.env.SSL_KEY_PATH,
  sslCertPath: process.env.SSL_CERT_PATH,
  sessionSecret: process.env.SESSION_SECRET,
  db: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  }
};
