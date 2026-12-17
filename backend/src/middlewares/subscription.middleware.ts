import { Request, Response, NextFunction } from 'express';
import { Medicine } from '../models/Medicine.model';
import { HealthRecord } from '../models/HealthRecord.model';
import { FamilyLink } from '../models/FamilyLink.model';
import { User, IUser } from '../models/User.model';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

export const FREE_TIER_LIMITS = {
  maxActiveMedicines: 2,
  maxHealthRecords: 5,
  maxLinkedParents: 1,
} as const;

export function hasActivePremium(user: IUser): boolean {
  const cache = user.subscriptionCache;
  if (!cache || cache.status !== 'active') return false;
  if (!cache.expiresAt) return false;
  return new Date(cache.expiresAt).getTime() > Date.now();
}

/**
 * Checks if either the acting user OR the target patient has an active subscription.
 */
async function isFamilyCoveredByPremium(actingUser: IUser, patientId?: string): Promise<boolean> {
  if (hasActivePremium(actingUser)) return true;
  if (patientId && String(actingUser._id) !== patientId) {
    const patient = await User.findById(patientId).select('subscriptionCache');
    if (patient && hasActivePremium(patient)) return true;
  }
  return false;
}

export const requirePremiumFeature = (featureLabel: string) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) throw new ApiError(401, 'Authentication required');

    const covered = await isFamilyCoveredByPremium(user, req.targetPatientId);
    if (!covered) {
      throw new ApiError(
        402,
        `${featureLabel} requires a Premium plan (₹500/mo, ₹1,200/3mo, or ₹2,100/6mo).`,
        'SUBSCRIPTION_REQUIRED'
      );
    }
    next();
  });

export const checkMedicineQuota = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) throw new ApiError(401, 'Authentication required');

    const patientId = req.targetPatientId || String(user._id);
    if (await isFamilyCoveredByPremium(user, patientId)) return next();

    const activeCount = await Medicine.countDocuments({ patientId, isActive: true });
    if (activeCount >= FREE_TIER_LIMITS.maxActiveMedicines) {
      throw new ApiError(
        402,
        `Free tier allows up to ${FREE_TIER_LIMITS.maxActiveMedicines} active medicine reminders. Upgrade to Premium for unlimited reminders.`,
        'FREE_TIER_MEDICINE_LIMIT'
      );
    }
    next();
  }
);

export const checkHealthRecordQuota = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) throw new ApiError(401, 'Authentication required');

    const patientId = req.targetPatientId || String(user._id);
    if (await isFamilyCoveredByPremium(user, patientId)) return next();

    const recordCount = await HealthRecord.countDocuments({ patientId, isArchived: false });
    if (recordCount >= FREE_TIER_LIMITS.maxHealthRecords) {
      throw new ApiError(
        402,
        `Free tier allows up to ${FREE_TIER_LIMITS.maxHealthRecords} health record uploads. Upgrade to Premium for unlimited vault storage.`,
        'FREE_TIER_RECORD_LIMIT'
      );
    }
    next();
  }
);

export const checkFamilyLinkQuota = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) throw new ApiError(401, 'Authentication required');

    if (hasActivePremium(user)) return next();

    const activeLinks = await FamilyLink.countDocuments({
      $or: [{ caregiverId: user._id }, { patientId: user._id }],
      status: 'active',
    });

    if (activeLinks >= FREE_TIER_LIMITS.maxLinkedParents) {
      throw new ApiError(
        402,
        'Free tier supports 1 linked family member. Upgrade to Premium to link multiple parents.',
        'FREE_TIER_FAMILY_LIMIT'
      );
    }
    next();
  }
);
