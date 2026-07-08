export interface PushSubscribeBody {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}

export interface PWAAnalytics {
  installCount: number;
  totalSubscriptions: number;
  eventCounts: { eventType: string; count: number }[];
  lastWeekInstallCount: number;
  lastWeekEventCount: number;
  downloadsCount: number;
  recentEvents: PWAEventData[];
}

export interface PWAEventData {
  id: string;
  eventType: string;
  userId: string | null;
  createdAt: Date;
}
