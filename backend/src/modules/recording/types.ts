export interface RecordingResponse {
  id: string;
  lectureId: string;
  fileName: string;
  filePath: string;
  fileUrl: string;
  thumbnailPath: string | null;
  thumbnailUrl: string | null;
  duration: number | null;
  resolution: string;
  storageSize: number | null;
  watermarkEnabled: boolean;
  status: string;
  createdAt: Date;
  lecture?: {
    id: string;
    title: string;
    subject: { id: string; name: string };
    batch: { id: string; name: string };
  };
}

export interface VideoProgressResponse {
  id: string;
  recordingId: string;
  studentId: string;
  watchPercentage: number;
  lastPosition: number;
  completed: boolean;
  updatedAt: Date;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    rollNumber?: string;
  };
}

export interface RecordingAnalyticsResponse {
  totalRecordings: number;
  completedRecordings: number;
  processingRecordings: number;
  failedRecordings: number;
  totalStorageSize: number;
  averageDuration: number;
}
