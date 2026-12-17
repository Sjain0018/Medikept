import { z } from 'zod';

export const registerEmailSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(72),
  activeRole: z.enum(['caregiver', 'patient']).optional().default('caregiver'),
  language: z.enum(['en', 'hi']).optional().default('en'),
});

export const loginEmailSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const requestOtpSchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number with country code'),
  name: z.string().min(2).max(100).optional(),
  activeRole: z.enum(['caregiver', 'patient']).optional(),
});

export const verifyOtpSchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/),
  otp: z.string().length(6),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const switchRoleSchema = z.object({
  activeRole: z.enum(['caregiver', 'patient']),
});

export const registerPushTokenSchema = z.object({
  token: z.string().min(10),
  platform: z.enum(['ios', 'android']),
  deviceId: z.string().optional(),
});

export const updatePreferencesSchema = z.object({
  language: z.enum(['en', 'hi']).optional(),
  elderlyMode: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  voiceAlertsEnabled: z.boolean().optional(),
  timezone: z.string().optional(),
  medicalProfile: z
    .object({
      dateOfBirth: z.string().datetime().optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
      allergies: z.array(z.string()).optional(),
      chronicConditions: z.array(z.string()).optional(),
      pastDiagnoses: z.array(z.string()).optional(),
      emergencyContact: z
        .object({
          name: z.string(),
          phone: z.string(),
          relation: z.string(),
        })
        .optional(),
    })
    .optional(),
});
