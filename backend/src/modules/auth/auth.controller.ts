import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as authService from './auth.service';
import { User } from '../../models/User.model';
import { ApiError } from '../../utils/ApiError';

export const registerEmail = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.registerWithEmail(req.body);
  res.status(201).json({ success: true, data });
});

export const loginEmail = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.loginWithEmail(req.body.email, req.body.password);
  res.json({ success: true, data });
});

export const requestOtp = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.requestPhoneOtp(req.body);
  res.json({ success: true, data });
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.verifyPhoneOtp(req.body.phone, req.body.otp);
  res.json({ success: true, data });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.refreshAuthToken(req.body.refreshToken);
  res.json({ success: true, data });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Unauthorized');
  res.json({ success: true, data: { user: authService.sanitizeUser(req.user) } });
});

export const switchRole = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  user.activeRole = req.body.activeRole;
  await user.save();
  res.json({ success: true, data: { user: authService.sanitizeUser(user) } });
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!._id);
  if (!user) throw new ApiError(404, 'User not found');

  const { language, elderlyMode, highContrast, voiceAlertsEnabled, timezone, medicalProfile } =
    req.body;

  if (language !== undefined) user.preferences.language = language;
  if (elderlyMode !== undefined) user.preferences.elderlyMode = elderlyMode;
  if (highContrast !== undefined) user.preferences.highContrast = highContrast;
  if (voiceAlertsEnabled !== undefined) user.preferences.voiceAlertsEnabled = voiceAlertsEnabled;
  if (timezone !== undefined) user.preferences.timezone = timezone;

  if (medicalProfile) {
    user.medicalProfile = {
      ...user.medicalProfile,
      ...medicalProfile,
      dateOfBirth: medicalProfile.dateOfBirth
        ? new Date(medicalProfile.dateOfBirth)
        : user.medicalProfile.dateOfBirth,
    };
  }

  await user.save();
  res.json({ success: true, data: { user: authService.sanitizeUser(user) } });
});

export const registerPushToken = asyncHandler(async (req: Request, res: Response) => {
  await authService.registerDevicePushToken(
    req.user!,
    req.body.token,
    req.body.platform,
    req.body.deviceId
  );
  res.json({ success: true, message: 'Push token registered' });
});
