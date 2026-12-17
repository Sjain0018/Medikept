import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'caregiver' | 'patient';

export interface IPushToken {
  token: string;
  platform: 'ios' | 'android';
  deviceId?: string;
  updatedAt: Date;
}

export interface IUser extends Document {
  name: string;
  phone?: string;
  email?: string;
  passwordHash?: string;
  authProvider: 'phone_otp' | 'email';
  isVerified: boolean;
  otp?: {
    codeHash: string;
    expiresAt: Date;
    attempts: number;
  };
  roles: UserRole[];
  activeRole: UserRole;
  preferences: {
    language: 'en' | 'hi';
    elderlyMode: boolean;
    highContrast: boolean;
    voiceAlertsEnabled: boolean;
    timezone: string;
  };
  medicalProfile: {
    dateOfBirth?: Date;
    gender?: 'male' | 'female' | 'other';
    bloodGroup?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
    allergies: string[];
    chronicConditions: string[];
    pastDiagnoses: string[];
    emergencyContact?: {
      name: string;
      phone: string;
      relation: string;
    };
  };
  pushTokens: IPushToken[];
  subscriptionCache: {
    status: 'free' | 'active' | 'expired' | 'cancelled';
    planId?: '1m' | '3m' | '6m';
    expiresAt?: Date;
  };
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, unique: true, sparse: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    authProvider: { type: String, enum: ['phone_otp', 'email'], required: true },
    isVerified: { type: Boolean, default: false },
    otp: {
      type: {
        codeHash: { type: String, required: true },
        expiresAt: { type: Date, required: true },
        attempts: { type: Number, default: 0 },
      },
      select: false,
    },
    roles: {
      type: [String],
      enum: ['caregiver', 'patient'],
      default: ['caregiver', 'patient'],
    },
    activeRole: {
      type: String,
      enum: ['caregiver', 'patient'],
      default: 'caregiver',
    },
    preferences: {
      language: { type: String, enum: ['en', 'hi'], default: 'en' },
      elderlyMode: { type: Boolean, default: false },
      highContrast: { type: Boolean, default: false },
      voiceAlertsEnabled: { type: Boolean, default: true },
      timezone: { type: String, default: 'Asia/Kolkata' },
    },
    medicalProfile: {
      dateOfBirth: Date,
      gender: { type: String, enum: ['male', 'female', 'other'] },
      bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      allergies: { type: [String], default: [] },
      chronicConditions: { type: [String], default: [] },
      pastDiagnoses: { type: [String], default: [] },
      emergencyContact: {
        name: String,
        phone: String,
        relation: String,
      },
    },
    pushTokens: [
      {
        token: { type: String, required: true },
        platform: { type: String, enum: ['ios', 'android'], required: true },
        deviceId: String,
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    subscriptionCache: {
      status: { type: String, enum: ['free', 'active', 'expired', 'cancelled'], default: 'free' },
      planId: { type: String, enum: ['1m', '3m', '6m'] },
      expiresAt: Date,
    },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UserSchema.index({ 'pushTokens.token': 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
