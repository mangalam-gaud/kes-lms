export interface SystemHealth {
  status: 'ok' | 'degraded' | 'down';
  uptime: number;
  timestamp: string;
  version: string;
  application: { status: string; uptime: number; memory: { heapUsed: number; heapTotal: number; rss: number }; cpu: { loadAvg: number[] } };
  database: { status: string; latency: number; connectionCount: number };
  storage: { status: string; total: number; used: number; free: number; usagePercent: number };
}

export interface BackupRecord {
  id: string;
  type: 'daily' | 'weekly' | 'monthly' | 'manual';
  status: 'completed' | 'failed' | 'in_progress';
  size: number;
  path: string;
  createdAt: string;
  completedAt?: string;
  error?: string;
}

export interface BackupConfig {
  retention: { daily: number; weekly: number; monthly: number };
  paths: { database: string; uploads: string; resources: string; recordings: string; config: string };
  schedule: { daily: string; weekly: string; monthly: string };
}

export interface DeploymentLog {
  id: string;
  action: string;
  status: 'success' | 'failure';
  startedAt: string;
  completedAt?: string;
  details: string;
  error?: string;
}

export interface SecurityEvent {
  id: string;
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  details: string;
  timestamp: string;
  resolved: boolean;
}
