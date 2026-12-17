import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, IUser } from '../models/User.model';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

export interface AuthJwtPayload {
  sub: string;
  tokenVersion: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      targetPatientId?: string;
    }
  }
}

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = header.slice(7).trim();
  let decoded: AuthJwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthJwtPayload;
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.tokenVersion !== decoded.tokenVersion) {
    throw new ApiError(401, 'Session expired. Please sign in again.');
  }

  req.user = user;
  next();
});
