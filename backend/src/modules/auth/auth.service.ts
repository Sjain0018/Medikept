import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { User, IUser, UserRole } from '../../models/User.model';
import { ApiError } from '../../utils/ApiError';
import { generateNumericOtp, sha256 } from '../../utils/crypto';

export function issueTokens(user: IUser) {
  const payload = { sub: String(user._id), tokenVersion: user.tokenVersion };

  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });

  return { accessToken, refreshToken };
}

export function sanitizeUser(user: IUser) {
  return {
    id: String(user._id),
    name: user.name,
    phone: user.phone,
    email: user.email,
    roles: user.roles,
    activeRole: user.activeRole,
    preferences: user.preferences,
    medicalProfile: user.medicalProfile,
    subscription: user.subscriptionCache,
    isVerified: user.isVerified,
  };
}

export async function registerWithEmail(input: {
  name: string;
  email: string;
  password: string;
  activeRole: UserRole;
  language: 'en' | 'hi';
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    authProvider: 'email',
    isVerified: true,
    roles: ['caregiver', 'patient'],
    activeRole: input.activeRole,
    preferences: {
      language: input.language,
      elderlyMode: input.activeRole === 'patient',
      highContrast: false,
      voiceAlertsEnabled: true,
      timezone: 'Asia/Kolkata',
    },
  });

  return { user: sanitizeUser(user), ...issueTokens(user) };
}

export async function loginWithEmail(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return { user: sanitizeUser(user), ...issueTokens(user) };
}

export async function requestPhoneOtp(input: {
  phone: string;
  name?: string;
  activeRole?: UserRole;
}) {
  const otp = generateNumericOtp(6);
  const codeHash = sha256(otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  let user = await User.findOne({ phone: input.phone });
  if (!user) {
    user = await User.create({
      name: input.name || 'Family Member',
      phone: input.phone,
      authProvider: 'phone_otp',
      isVerified: false,
      roles: ['caregiver', 'patient'],
      activeRole: input.activeRole || 'patient',
      preferences: {
        language: 'en',
        elderlyMode: (input.activeRole || 'patient') === 'patient',
        highContrast: false,
        voiceAlertsEnabled: true,
        timezone: 'Asia/Kolkata',
      },
      otp: { codeHash, expiresAt, attempts: 0 },
    });
  } else {
    user.otp = { codeHash, expiresAt, attempts: 0 };
    if (input.name) user.name = input.name;
    await user.save();
  }

  // Integrate SMS gateway (MSG91 / Twilio) here when SMS_ENABLED=true
  if (!env.SMS_ENABLED) {
    console.log(`[OTP-DEV] Phone: ${input.phone} | Code: ${otp}`);
  }

  return {
    message: 'OTP sent successfully',
    expiresInSeconds: 600,
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
  };
}

export async function verifyPhoneOtp(phone: string, otp: string) {
  const user = await User.findOne({ phone }).select('+otp');
  if (!user || !user.otp) {
    throw new ApiError(400, 'No active OTP found. Please request a new code.');
  }

  if (user.otp.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'OTP expired. Please request a new code.');
  }

  if (user.otp.attempts >= 5) {
    throw new ApiError(429, 'Too many invalid OTP attempts. Request a new code.');
  }

  if (sha256(otp) !== user.otp.codeHash) {
    user.otp.attempts += 1;
    await user.save();
    throw new ApiError(401, 'Invalid OTP');
  }

  user.isVerified = true;
  user.otp = undefined;
  await user.save();

  return { user: sanitizeUser(user), ...issueTokens(user) };
}

export async function refreshAuthToken(refreshToken: string) {
  let decoded: { sub: string; tokenVersion: number };
  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
      sub: string;
      tokenVersion: number;
    };
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.tokenVersion !== decoded.tokenVersion) {
    throw new ApiError(401, 'Session invalidated');
  }

  return { user: sanitizeUser(user), ...issueTokens(user) };
}

export async function registerDevicePushToken(
  user: IUser,
  token: string,
  platform: 'ios' | 'android',
  deviceId?: string
) {
  const existingIdx = user.pushTokens.findIndex((t) => t.token === token);
  if (existingIdx >= 0) {
    user.pushTokens[existingIdx].updatedAt = new Date();
    user.pushTokens[existingIdx].platform = platform;
    if (deviceId) user.pushTokens[existingIdx].deviceId = deviceId;
  } else {
    user.pushTokens.push({ token, platform, deviceId, updatedAt: new Date() });
  }
  await user.save();
}
