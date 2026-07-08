import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { errorResponse } from '../dto/response.dto';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = schema.parse(req[source]);
      req[source] = data;
      next();
    } catch (error: any) {
      if (error.name === 'ZodError') {
        const errors: Record<string, string[]> = {};
        error.errors.forEach((err: any) => {
          const path = err.path.join('.');
          if (!errors[path]) errors[path] = [];
          errors[path].push(err.message);
        });
        res.status(400).json(
          errorResponse('Validation failed', errors, 400)
        );
        return;
      }
      next(error);
    }
  };
}
