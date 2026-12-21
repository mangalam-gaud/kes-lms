// MOCKED — background queues run inline without Redis/BullMQ
export function createBullConnection(): Record<string, unknown> {
  return {};
}
