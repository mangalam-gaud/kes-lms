import { prisma } from '../../config/database';

export class SystemRepository {
  private deploymentLogs: any[] = [];
  private securityEvents: SecurityEventRecord[] = [];

  async getDatabaseHealth() {
    const start = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', latency: Date.now() - start, connectionCount: 0 };
    } catch {
      return { status: 'down', latency: Date.now() - start, connectionCount: 0 };
    }
  }

  async getDeploymentLogs(page = 1, limit = 50) {
    const sorted = [...this.deploymentLogs].reverse();
    return { data: sorted.slice((page - 1) * limit, page * limit), total: sorted.length };
  }

  async addDeploymentLog(entry: any) {
    this.deploymentLogs.push({ id: crypto.randomUUID(), ...entry, timestamp: new Date().toISOString() });
    return this.deploymentLogs[this.deploymentLogs.length - 1];
  }

  async getSecurityEvents(page = 1, limit = 50) {
    const sorted = [...this.securityEvents].reverse();
    return { data: sorted.slice((page - 1) * limit, page * limit), total: sorted.length };
  }

  async addSecurityEvent(event: SecurityEventRecord) {
    this.securityEvents.push({ id: crypto.randomUUID(), ...event, timestamp: new Date().toISOString() });
    return this.securityEvents[this.securityEvents.length - 1];
  }

  async resolveSecurityEvent(id: string) {
    const event = this.securityEvents.find(e => e.id === id);
    if (event) event.resolved = true;
    return event;
  }
}

export interface SecurityEventRecord {
  id?: string;
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  details: string;
  timestamp?: string;
  resolved?: boolean;
}
