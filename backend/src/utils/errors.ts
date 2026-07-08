import { AppError } from '../middleware/errorHandler';
import { HTTP_STATUS } from '../constants/statusCodes';

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request') {
    super(HTTP_STATUS.BAD_REQUEST, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(HTTP_STATUS.NOT_FOUND, message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(HTTP_STATUS.UNAUTHORIZED, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(HTTP_STATUS.FORBIDDEN, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Conflict') {
    super(HTTP_STATUS.CONFLICT, message);
  }
}
