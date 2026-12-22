import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger';
import { errorResponse } from '../dto/response.dto';
import { HTTP_STATUS } from '../constants/statusCodes';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(
      errorResponse(err.message, err.errors, err.statusCode)
    );
    return;
  }

  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    err.errors.forEach((e) => {
      const path = e.path.join('.');
      if (!errors[path]) errors[path] = [];
      errors[path].push(e.message);
    });
    res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json(
      errorResponse('Validation failed', errors, HTTP_STATUS.UNPROCESSABLE_ENTITY)
    );
    return;
  }

  if (err.name === 'MulterError') {
    const code = (err as Error & { code?: string }).code;
    const status = code === 'LIMIT_FILE_SIZE' ? HTTP_STATUS.PAYLOAD_TOO_LARGE : HTTP_STATUS.BAD_REQUEST;
    const message = code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the maximum allowed size' : err.message;
    res.status(status).json(errorResponse(message, undefined, status));
    return;
  }

  if (err.message?.startsWith('File type ') && err.message.includes('is not allowed')) {
    res.status(HTTP_STATUS.BAD_REQUEST).json(
      errorResponse(err.message, undefined, HTTP_STATUS.BAD_REQUEST)
    );
    return;
  }

  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
  });

  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(
    errorResponse('Internal server error', undefined, HTTP_STATUS.INTERNAL_SERVER_ERROR)
  );
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(HTTP_STATUS.NOT_FOUND).json(
    errorResponse('Route not found', undefined, HTTP_STATUS.NOT_FOUND)
  );
}
