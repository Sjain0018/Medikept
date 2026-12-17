export type UserRole = 'caregiver' | 'patient';
export type Language = 'en' | 'hi';

export interface UserPreferences {
  language: Language;
  elderlyMode: boolean;
  highContrast: boolean;
  voiceAlertsEnabled: boolean;
  timezone: string;
}

export interface MedicalProfile {
  dateOfBirth?: string;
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
}

export interface SubscriptionCache {
  status: 'free' | 'active' | 'expired' | 'cancelled';
  planId?: '1m' | '3m' | '6m';
  expiresAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  roles: UserRole[];
  activeRole: UserRole;
  preferences: UserPreferences;
  medicalProfile: MedicalProfile;
  subscription: SubscriptionCache;
  isVerified: boolean;
}

export interface FamilyPatientLink {
  linkId: string;
  relationshipLabel: string;
  permissions: {
    canManageMedicines: boolean;
    canViewRecords: boolean;
    canGenerateShareLinks: boolean;
  };
  linkedAt?: string;
  patient: {
    _id: string;
    name: string;
    phone?: string;
    email?: string;
    preferences: UserPreferences;
    medicalProfile: MedicalProfile;
  };
}

export type SlotLabel = 'morning' | 'afternoon' | 'night' | 'custom';
export type MealRelation = 'before_food' | 'after_food' | 'with_food' | 'anytime';

export interface MedicineSlot {
  label: SlotLabel;
  time: string;
}

export interface Medicine {
  _id: string;
  patientId: string;
  name: string;
  dosage: string;
  form: 'tablet' | 'capsule' | 'syrup' | 'injection' | 'drops' | 'inhaler' | 'other';
  slots: MedicineSlot[];
  frequency: {
    type: 'daily' | 'specific_days' | 'interval';
    daysOfWeek?: number[];
    intervalDays?: number;
  };
  mealRelation: MealRelation;
  instructions?: string;
  durationDays?: number;
  isActive: boolean;
}

export type ReminderStatus = 'upcoming' | 'pending' | 'notified' | 'snoozed' | 'taken' | 'skipped' | 'missed';

export interface TodayScheduleItem {
  logId: string | null;
  medicineId: string;
  medicineName: string;
  dosage: string;
  form: string;
  mealRelation: MealRelation;
  instructions?: string;
  voicePrompt?: { en?: string; hi?: string };
  slotLabel: SlotLabel;
  slotTime: string;
  scheduledAt: string;
  status: ReminderStatus;
  snoozedUntil?: string;
  actionAt?: string;
}

export type RecordCategory =
  | 'prescription'
  | 'lab_report'
  | 'vaccination'
  | 'chronic_condition'
  | 'vitals'
  | 'doctor_visit'
  | 'other';

export interface HealthRecordAttachment {
  fileUrl: string;
  storageKey: string;
  provider: 'cloudinary' | 's3';
  mimeType: string;
  originalName: string;
  sizeBytes: number;
}

export interface HealthRecord {
  _id: string;
  patientId: string;
  category: RecordCategory;
  title: string;
  recordDate: string;
  doctorName?: string;
  facilityName?: string;
  diagnosis?: string;
  notes?: string;
  attachments: HealthRecordAttachment[];
  vitals?: {
    systolicBP?: number;
    diastolicBP?: number;
    bloodSugarFasting?: number;
    bloodSugarPP?: number;
    weightKg?: number;
    pulseBpm?: number;
    spo2?: number;
    temperatureF?: number;
  };
}

export interface SubscriptionPlan {
  id: '1m' | '3m' | '6m';
  name: string;
  durationMonths: 1 | 3 | 6;
  amountInRupees: number;
  amountInPaise: number;
  effectiveMonthlyRupees: number;
  discountPercent: number;
  badge?: string;
  features: string[];
}
