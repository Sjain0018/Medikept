import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { FamilyLink } from '../models/FamilyLink.model';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

type PermissionKey = 'canManageMedicines' | 'canViewRecords' | 'canGenerateShareLinks';

/**
 * Resolves `patientId` from params/body/query (defaulting to req.user._id).
 * Allows access if user is the patient themselves OR has an active FamilyLink
 * with the required permission.
 */
export const requirePatientAccess = (permission?: PermissionKey) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) throw new ApiError(401, 'Authentication required');

    const requestedPatientId =
      (req.params.patientId as string) ||
      (req.body?.patientId as string) ||
      (req.query.patientId as string) ||
      String(user._id);

    if (!Types.ObjectId.isValid(requestedPatientId)) {
      throw new ApiError(400, 'Invalid patientId');
    }

    if (String(user._id) === requestedPatientId) {
      req.targetPatientId = requestedPatientId;
      return next();
    }

    const link = await FamilyLink.findOne({
      caregiverId: user._id,
      patientId: requestedPatientId,
      status: 'active',
    });

    if (!link) {
      throw new ApiError(403, 'You are not linked to this patient');
    }

    if (permission && !link.permissions[permission]) {
      throw new ApiError(403, `Missing caregiver permission: ${permission}`);
    }

    req.targetPatientId = requestedPatientId;
    next();
  });
