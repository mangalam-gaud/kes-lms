export interface LoginResponse {
  user: {
    id: string;
    role: string;
    email?: string | null;
    profile: {
      firstName: string;
      lastName: string;
      imageUrl?: string | null;
    };
  };
  mustChangePassword: boolean;
}

export interface User {
  id: string;
  username: string;
  role: string;
  email?: string | null;
  emailVerified: boolean;
  mustChangePassword: boolean;
  status: string;
  profile: {
    id?: string;
    firstName?: string;
    lastName?: string;
    imageUrl?: string | null;
  };
}

export interface UserSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  isCurrent: boolean;
}

export interface UserDevice {
  id: string;
  deviceIdentifier: string;
  deviceName?: string | null;
  browser?: string | null;
  operatingSystem?: string | null;
  lastUsedAt: string;
  ipAddress?: string | null;
  createdAt: string;
}

export interface SecurityLogEntry {
  id: string;
  eventType: string;
  description?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
  username?: string;
}
