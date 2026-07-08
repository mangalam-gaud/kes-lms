import { logger } from '../utils/logger';
import { EVENTS, eventBus } from '../events';
import { emailQueue } from '../queues/email.queue';
import { notificationQueue } from '../queues/notification.queue';

eventBus.on(EVENTS.PASSWORD_RESET_REQUESTED, async (data: { email: string; token: string }) => {
  try {
    await emailQueue.add('password-reset', {
      type: 'password-reset',
      to: data.email,
      token: data.token,
    }, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } });
  } catch (err) {
    logger.error('Failed to queue password reset email', { error: (err as Error).message });
  }
});

eventBus.on(EVENTS.EMAIL_VERIFICATION_REQUESTED, async (data: { email: string; token: string }) => {
  try {
    await emailQueue.add('email-verification', {
      type: 'email-verification',
      to: data.email,
      token: data.token,
    }, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } });
  } catch (err) {
    logger.error('Failed to queue verification email', { error: (err as Error).message });
  }
});

eventBus.on(EVENTS.AI_PROVIDER_FAILED, async (data: { providerId: string; providerName: string }) => {
  try {
    await notificationQueue.add('provider-failed', {
      type: 'provider-failed',
      providerId: data.providerId,
      providerName: data.providerName,
    }, { attempts: 2 });
  } catch (err) {
    logger.error('Failed to queue provider failure notification', { error: (err as Error).message });
  }
});

eventBus.on(EVENTS.AI_PROVIDER_RECOVERED, async (data: { providerId: string; providerName: string }) => {
  try {
    await notificationQueue.add('provider-recovered', {
      type: 'provider-recovered',
      providerId: data.providerId,
      providerName: data.providerName,
    }, { attempts: 2 });
  } catch (err) {
    logger.error('Failed to queue provider recovery notification', { error: (err as Error).message });
  }
});

logger.info('Event bus listeners registered for queue processing');
