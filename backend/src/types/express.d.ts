declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
        email?: string | null;
      };
      deviceInfo?: {
        deviceId?: string;
        name?: string;
      };
    }
  }
}

export {};
