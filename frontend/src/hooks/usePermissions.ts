import { useCallback } from 'react';
import { useAuth } from './useAuth';
import type { User } from '@/types';

export type AppRole = User['role'];

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role ?? null;
  const permissions = user?.permissions ?? [];

  const hasPermission = useCallback(
    (perm: string): boolean => {
      if (!role) return false;
      if (permissions.includes('*')) return true;
      return permissions.includes(perm);
    },
    [role, permissions]
  );

  const hasAnyPermission = useCallback(
    (perms: string[]): boolean => {
      if (!role) return false;
      if (permissions.includes('*')) return true;
      return perms.some((perm) => permissions.includes(perm));
    },
    [role, permissions]
  );

  const hasRole = useCallback(
    (...roles: AppRole[]): boolean => {
      if (!role) return false;
      return roles.includes(role);
    },
    [role]
  );

  return {
    role,
    permissions,
    hasPermission,
    hasAnyPermission,
    hasRole,
  };
}
