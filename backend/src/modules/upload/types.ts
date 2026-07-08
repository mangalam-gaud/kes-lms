export interface FileUploadResult {
  fileName: string;
  originalName: string;
  filePath: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category: string;
}

export interface UploadQuery {
  category?: string;
  page?: number;
  limit?: number;
}
