import { Worker, Job } from 'bullmq';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import { createBullConnection } from '../../config/bull';
import path from 'path';
import fs from 'fs';
import { spawnSync } from 'child_process';
import { env } from '../../config/env';

const connection = createBullConnection();

async function getVideoDuration(filePath: string): Promise<number | null> {
  try {
    const result = spawnSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath,
    ], { timeout: 15000, encoding: 'utf-8' });
    if (result.error) throw result.error;
    const duration = parseFloat(result.stdout.trim());
    return isNaN(duration) ? null : Math.round(duration / 60);
  } catch {
    return null;
  }
}

async function generateThumbnail(filePath: string, outputDir: string, filename: string): Promise<string | null> {
  try {
    const thumbnailName = `thumb_${path.parse(filename).name}.jpg`;
    const thumbnailPath = path.join(outputDir, thumbnailName);

    const result = spawnSync('ffmpeg', [
      '-i', filePath,
      '-ss', '00:00:05',
      '-vframes', '1',
      '-q:v', '2',
      thumbnailPath,
      '-y',
    ], { timeout: 30000, encoding: 'utf-8' });
    if (result.error) throw result.error;

    if (fs.existsSync(thumbnailPath)) {
      return `recordings/${thumbnailName}`;
    }
    return null;
  } catch {
    return null;
  }
}

async function getFileSizeInBytes(filePath: string): Promise<number> {
  try {
    const stat = fs.statSync(filePath);
    return stat.size;
  } catch {
    return 0;
  }
}

const worker = new Worker(
  'recording',
  async (job: Job) => {
    const { recordingId, filePath } = job.data;
    logger.info(`Processing recording job ${job.id}`, { recordingId, filePath });

    await prisma.recording.update({
      where: { id: recordingId },
      data: { status: 'PROCESSING', processingStartedAt: new Date() },
    });

    const duration = await getVideoDuration(filePath);
    const storageSize = await getFileSizeInBytes(filePath);
    const outputDir = path.join(env.uploadPath, 'recordings');
    const filename = path.basename(filePath);
    const thumbnailPath = await generateThumbnail(filePath, outputDir, filename);

    await prisma.recording.update({
      where: { id: recordingId },
      data: {
        status: 'AVAILABLE',
        processingCompletedAt: new Date(),
        duration: duration,
        storageSize: storageSize,
        thumbnailPath: thumbnailPath,
      },
    });

    logger.info(`Recording ${recordingId} processed successfully`, {
      duration,
      storageSize,
      hasThumbnail: !!thumbnailPath,
    });
  },
  { connection, concurrency: 2 }
);

worker.on('completed', (job) => {
  logger.info(`Recording job ${job.id} completed`);
});

worker.on('failed', async (job, err) => {
  logger.error(`Recording job ${job?.id} failed`, { error: err.message });
  if (job?.data?.recordingId) {
    try {
      await prisma.recording.update({
        where: { id: job.data.recordingId },
        data: { status: 'FAILED' },
      });
    } catch (dbErr) {
      logger.error('Failed to update recording status', { error: (dbErr as Error).message });
    }
  }
});

export default worker;
