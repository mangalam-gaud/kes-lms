export interface User {
  id: string;
  username: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
  email?: string;
  phone?: string;
  emailVerified: boolean;
  mustChangePassword: boolean;
  twoFactorEnabled?: boolean;
  twoFactorEnabledAt?: string | null;
  status: string;
  lastLoginAt?: string;
  permissions?: string[];
  profile: {
    id?: string;
    firstName: string;
    lastName: string;
    imageUrl?: string;
    profilePhoto?: string;
    phone?: string;
  };
}

export interface LoginResponse {
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  userHint?: { username: string };
  user?: User;
  mustChangePassword?: boolean;
  usedRecoveryCode?: boolean;
}

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
}

export interface TwoFactorSetupData {
  secret: string;
  otpauthUri: string;
  issuer: string;
  accountName: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
