import { emailQueue } from './email.queue';
import { recordingQueue } from './recording.queue';
import { notificationQueue } from './notification.queue';
import { reportQueue } from './report.queue';
import { aiQueue } from './ai.queue';

export const queues = {
  email: emailQueue,
  recording: recordingQueue,
  notification: notificationQueue,
  report: reportQueue,
  ai: aiQueue,
};

export async function closeAllQueues(): Promise<void> {
  await Promise.all(
    Object.values(queues).map((queue) => queue.close())
  );
}
