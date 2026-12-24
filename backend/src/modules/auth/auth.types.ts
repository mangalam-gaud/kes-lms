export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginResponse {
  user: {
    id: string;
    role: string;
    email?: string | null;
    twoFactorEnabled?: boolean;
    twoFactorEnabledAt?: Date | null;
    permissions?: string[];
    profile: {
      firstName: string;
      lastName: string;
      phone?: string | null;
      imageUrl?: string | null;
    };
  };
  mustChangePassword: boolean;
}

export interface TwoFactorChallengeResponse {
  requiresTwoFactor: true;
  challengeToken: string;
  userHint: {
    username: string;
  };
}

export interface TwoFactorStatusResponse {
  enabled: boolean;
  enabledAt: Date | null;
  recoveryCodesRemaining: number;
}

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUri: string;
  issuer: string;
  accountName: string;
}

export interface JwtPayload {
  id: string;
  role: string;
  email?: string;
}

export interface UserSessionResponse {
  id: string;
  createdAt: Date;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
  isCurrent: boolean;
}

export interface UserDeviceResponse {
  id: string;
  deviceIdentifier: string;
  deviceName?: string | null;
  browser?: string | null;
  operatingSystem?: string | null;
  lastUsedAt: Date;
  ipAddress?: string | null;
  createdAt: Date;
}

export interface SecurityLogResponse {
  id: string;
  eventType: string;
  description?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}
