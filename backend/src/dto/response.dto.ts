export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
  errors?: Record<string, string[]>;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  timestamp: string;
}

export function successResponse<T>(data: T, message = 'Operation successful', meta?: ApiResponse['meta']): ApiResponse<T> {
  return {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
    timestamp: new Date().toISOString(),
  };
}

export function errorResponse(message: string, errors?: Record<string, string[]>, _statusCode?: number): ApiResponse {
  return {
    success: false,
    message,
    error: message,
    ...(errors ? { errors } : {}),
    timestamp: new Date().toISOString(),
  };
}

export function paginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}
