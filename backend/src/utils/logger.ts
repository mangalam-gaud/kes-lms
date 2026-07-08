import pino from 'pino';
import path from 'path';
import fs from 'fs';

const logDir = path.resolve(__dirname, '../../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const transport = pino.transport({
  targets: [
    {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
    {
      target: 'pino/file',
      options: {
        destination: path.join(logDir, `${new Date().toISOString().split('T')[0]}.log`),
        mkdir: true,
      },
      level: 'info',
    },
  ],
});

export const logger = pino(
  {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    redact: ['req.headers.authorization', 'req.headers.cookie', 'body.password', 'body.currentPassword', 'body.newPassword'],
  },
  transport
);
