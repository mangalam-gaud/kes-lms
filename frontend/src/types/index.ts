export interface User {
  id: string;
  username: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
  email?: string;
  emailVerified: boolean;
  mustChangePassword: boolean;
  status: string;
  profile: {
    id?: string;
    firstName: string;
    lastName: string;
    imageUrl?: string;
  };
}

export interface LoginResponse {
  user: User;
  mustChangePassword: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
