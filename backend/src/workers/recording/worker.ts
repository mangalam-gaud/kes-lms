import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import path from 'path';
import fs from 'fs';
import { spawnSync } from 'child_process';
import { env } from '../../config/env';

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

export interface RecordingJobData {
  recordingId: string;
  filePath: string;
}

export async function processRecordingJob(data: RecordingJobData): Promise<void> {
  const { recordingId, filePath } = data;
  logger.info('Processing recording job inline', { recordingId, filePath });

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
      duration,
      storageSize,
      thumbnailPath,
    },
  });

  logger.info(`Recording ${recordingId} processed successfully`, {
    duration,
    storageSize,
    hasThumbnail: !!thumbnailPath,
  });
}

export default { processRecordingJob };
