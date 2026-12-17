import mongoose, { Schema, Document, Types } from 'mongoose';

export type SlotLabel = 'morning' | 'afternoon' | 'night' | 'custom';

export interface IMedicineSlot {
  label: SlotLabel;
  time: string;
}

export interface IMedicine extends Document {
  patientId: Types.ObjectId;
  createdBy: Types.ObjectId;
  name: string;
  dosage: string;
  form: 'tablet' | 'capsule' | 'syrup' | 'injection' | 'drops' | 'inhaler' | 'other';
  slots: IMedicineSlot[];
  frequency: {
    type: 'daily' | 'specific_days' | 'interval';
    daysOfWeek?: number[];
    intervalDays?: number;
  };
  mealRelation: 'before_food' | 'after_food' | 'with_food' | 'anytime';
  instructions?: string;
  voicePrompt?: {
    en?: string;
    hi?: string;
  };
  startDate: Date;
  endDate?: Date;
  durationDays?: number;
  timezone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MedicineSchema = new Schema<IMedicine>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    dosage: { type: String, required: true, trim: true, maxlength: 60 },
    form: {
      type: String,
      enum: ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'other'],
      default: 'tablet',
    },
    slots: {
      type: [
        {
          label: { type: String, enum: ['morning', 'afternoon', 'night', 'custom'], required: true },
          time: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
        },
      ],
      validate: [(v: IMedicineSlot[]) => v.length > 0, 'At least one timing slot is required'],
    },
    frequency: {
      type: {
        type: String,
        enum: ['daily', 'specific_days', 'interval'],
        default: 'daily',
      },
      daysOfWeek: [{ type: Number, min: 0, max: 6 }],
      intervalDays: { type: Number, min: 1, max: 90 },
    },
    mealRelation: {
      type: String,
      enum: ['before_food', 'after_food', 'with_food', 'anytime'],
      default: 'after_food',
    },
    instructions: { type: String, trim: true, maxlength: 300 },
    voicePrompt: {
      en: String,
      hi: String,
    },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: Date,
    durationDays: { type: Number, min: 1 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

MedicineSchema.index({ patientId: 1, isActive: 1 });
MedicineSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

export const Medicine = mongoose.model<IMedicine>('Medicine', MedicineSchema);
