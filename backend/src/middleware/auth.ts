import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';

interface JwtPayload {
  id: string;
  role: string;
  email?: string;
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    token = req.cookies?.accessToken;
  }

  if (!token) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse('Access token is required', undefined, HTTP_STATUS.UNAUTHORIZED)
    );
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
    req.user = {
      id: decoded.id,
      role: decoded.role,
      email: decoded.email,
    };
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse('Access token expired', undefined, HTTP_STATUS.UNAUTHORIZED)
      );
      return;
    }
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse('Invalid access token', undefined, HTTP_STATUS.UNAUTHORIZED)
    );
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    token = req.cookies?.accessToken;
  }

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
    req.user = {
      id: decoded.id,
      role: decoded.role,
      email: decoded.email,
    };
  } catch { /* noop */ }

  next();
}

export function authorize(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse('Authentication required', undefined, HTTP_STATUS.UNAUTHORIZED)
      );
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse('Insufficient permissions', undefined, HTTP_STATUS.FORBIDDEN)
      );
      return;
    }

    next();
  };
}
