export interface ResourceResponse {
  id: string;
  subjectId?: string;
  teacherId?: string;
  title: string;
  fileName: string;
  filePath: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  createdAt: Date;
  subject?: { id: string; name: string; code: string };
  teacher?: { id: string; firstName: string; lastName: string };
}
