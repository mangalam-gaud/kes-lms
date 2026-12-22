declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
        email?: string | null;
        permissions: string[];
      };
      deviceInfo?: {
        deviceId?: string;
        name?: string;
      };
    }
  }
}

export {};
