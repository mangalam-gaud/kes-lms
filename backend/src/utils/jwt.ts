import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';

interface TokenPayload {
  id: string;
  role: string;
  email?: string;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiry,
  } as jwt.SignOptions);
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(
    { ...payload, tokenId: uuidv4(), family: uuidv4() },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiry } as jwt.SignOptions
  );
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwtAccessSecret) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload & { tokenId: string; family: string } {
  return jwt.verify(token, env.jwtRefreshSecret) as TokenPayload & { tokenId: string; family: string };
}
