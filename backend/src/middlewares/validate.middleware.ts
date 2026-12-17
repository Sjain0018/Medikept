import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from '../utils/ApiError';

export const validateBody =
  (schema: ZodSchema) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', result.error.flatten().fieldErrors)
      );
    }
    req.body = result.data;
    next();
  };
