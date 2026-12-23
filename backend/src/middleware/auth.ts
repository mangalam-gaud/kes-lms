import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { Permission, getPermissionsForRole, isRole } from '../config/rbac';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';

interface JwtPayload {
  id: string;
  role?: string;
  email?: string;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  return req.cookies?.accessToken;
}

const AUTH_CACHE_TTL_MS = 30_000;
const AUTH_CACHE_MAX_ENTRIES = 500;

interface CachedAuthUser {
  id: string;
  role: string;
  email: string | null;
  status: string;
  lockedUntil: Date | null;
  deletedAt: Date | null;
  expiresAt: number;
}

const authUserCache = new Map<string, CachedAuthUser>();

export function invalidateAuthCache(userId?: string): void {
  if (userId) {
    authUserCache.delete(userId);
    return;
  }
  authUserCache.clear();
}

function shouldUseAuthCache(): boolean {
  return process.env.NODE_ENV !== 'test';
}

async function loadLiveUserForAuth(userId: string) {
  if (shouldUseAuthCache()) {
    const cached = authUserCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        id: cached.id,
        email: cached.email,
        status: cached.status,
        lockedUntil: cached.lockedUntil,
        deletedAt: cached.deletedAt,
        role: { name: cached.role },
      };
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      status: true,
      lockedUntil: true,
      deletedAt: true,
      role: { select: { name: true } },
    },
  });

  if (shouldUseAuthCache() && user && user.role?.name) {
    if (authUserCache.size >= AUTH_CACHE_MAX_ENTRIES) {
      const now = Date.now();
      for (const [k, v] of authUserCache.entries()) {
        if (v.expiresAt <= now) authUserCache.delete(k);
      }
      if (authUserCache.size >= AUTH_CACHE_MAX_ENTRIES) {
        const oldestKey = authUserCache.keys().next().value;
        if (oldestKey) authUserCache.delete(oldestKey);
      }
    }
    authUserCache.set(userId, {
      id: user.id,
      email: user.email,
      status: user.status,
      lockedUntil: user.lockedUntil,
      deletedAt: user.deletedAt,
      role: user.role.name,
      expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
    });
  }

  return user;
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractToken(req);

  if (!token) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse('Access token is required', undefined, HTTP_STATUS.UNAUTHORIZED)
    );
    return;
  }

  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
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
    return;
  }

  if (!decoded?.id) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse('Invalid access token', undefined, HTTP_STATUS.UNAUTHORIZED)
    );
    return;
  }

  try {
    const user = await loadLiveUserForAuth(decoded.id);

    if (!user || user.deletedAt) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse('User account not found or deactivated', undefined, HTTP_STATUS.UNAUTHORIZED)
      );
      return;
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      res.status(HTTP_STATUS.LOCKED).json(
        errorResponse('Account is temporarily locked', undefined, HTTP_STATUS.LOCKED)
      );
      return;
    }

    if (user.status !== 'ACTIVE') {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse('Account is not active', undefined, HTTP_STATUS.FORBIDDEN)
      );
      return;
    }

    const liveRole = user.role?.name;
    if (!liveRole || !isRole(liveRole)) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse('User role is invalid or unauthorized', undefined, HTTP_STATUS.FORBIDDEN)
      );
      return;
    }

    // Never trust a stale role claim from JWT; always derive role & permissions from live DB state (cached briefly).
    req.user = {
      id: user.id,
      role: liveRole,
      email: user.email,
      permissions: getPermissionsForRole(liveRole),
    };
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as JwtPayload;
    if (!decoded?.id) {
      next();
      return;
    }

    const user = await loadLiveUserForAuth(decoded.id);

    if (
      user &&
      !user.deletedAt &&
      user.status === 'ACTIVE' &&
      !(user.lockedUntil && user.lockedUntil > new Date()) &&
      user.role?.name &&
      isRole(user.role.name)
    ) {
      req.user = {
        id: user.id,
        role: user.role.name,
        email: user.email,
        permissions: getPermissionsForRole(user.role.name),
      };
    }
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

export function requirePermission(...requiredPermissions: Permission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse('Authentication required', undefined, HTTP_STATUS.UNAUTHORIZED)
      );
      return;
    }

    const granted = req.user.permissions ?? [];
    const allowed = requiredPermissions.every((perm) => granted.includes(perm));
    if (!allowed) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse('Insufficient permissions', undefined, HTTP_STATUS.FORBIDDEN)
      );
      return;
    }

    next();
  };
}
