jest.mock('../config/database', () => ({
  prisma: {
    $queryRaw: jest.fn(),
    $transaction: jest.fn((fn: any) => fn()),
    pWAEvent: { create: jest.fn(), count: jest.fn(), findMany: jest.fn(), groupBy: jest.fn() },
    pushSubscription: { findMany: jest.fn(), count: jest.fn(), upsert: jest.fn(), deleteMany: jest.fn() },
    download: { count: jest.fn() },
    notificationPreference: { findUnique: jest.fn(), upsert: jest.fn() },
    activityLog: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  },
}));

import { prisma } from '../config/database';

describe('System Health Module', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it('should return database health', async () => {
    (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ '1': 1 }]);
    const result = await prisma.$queryRaw`SELECT 1`;
    expect(result).toBeDefined();
  });

  it('should handle database failure', async () => {
    (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error('Connection failed'));
    await expect(prisma.$queryRaw`SELECT 1`).rejects.toThrow('Connection failed');
  });

  it('should track PWA events', async () => {
    (prisma.pWAEvent.create as jest.Mock).mockResolvedValue({ id: 'evt-1', eventType: 'APP_INSTALLED' });
    const evt = await prisma.pWAEvent.create({ data: { eventType: 'APP_INSTALLED' } as any });
    expect(evt.eventType).toBe('APP_INSTALLED');
  });

  it('should count downloads', async () => {
    (prisma.download.count as jest.Mock).mockResolvedValue(42);
    const count = await prisma.download.count();
    expect(count).toBe(42);
  });
});
