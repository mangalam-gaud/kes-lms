import type { ReactNode } from 'react';
import { usePermissions, type AppRole } from '@/hooks/usePermissions';

interface RequirePermissionProps {
  permission?: string;
  anyOf?: string[];
  roles?: AppRole[];
  fallback?: ReactNode;
  children: ReactNode;
}

export default function RequirePermission({
  permission,
  anyOf,
  roles,
  fallback = null,
  children,
}: RequirePermissionProps) {
  const { hasPermission, hasAnyPermission, hasRole } = usePermissions();

  if (roles && roles.length > 0 && !hasRole(...roles)) {
    return <>{fallback}</>;
  }

  if (permission && !hasPermission(permission)) {
    return <>{fallback}</>;
  }

  if (anyOf && anyOf.length > 0 && !hasAnyPermission(anyOf)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
