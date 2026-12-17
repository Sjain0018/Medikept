import mongoose, { Schema, Document, Types } from 'mongoose';
import { SlotLabel } from './Medicine.model';

export type ReminderStatus = 'pending' | 'notified' | 'snoozed' | 'taken' | 'skipped' | 'missed';

export interface IReminderLog extends Document {
  medicineId: Types.ObjectId;
  patientId: Types.ObjectId;
  slotLabel: SlotLabel;
  scheduledAt: Date;
  snoozedUntil?: Date;
  snoozeCount: number;
  status: ReminderStatus;
  actionAt?: Date;
  actionBy?: Types.ObjectId;
  patientNotifiedAt?: Date;
  caregiverAlertedTakenAt?: Date;
  caregiverAlertedMissedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderLogSchema = new Schema<IReminderLog>(
  {
    medicineId: { type: Schema.Types.ObjectId, ref: 'Medicine', required: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    slotLabel: { type: String, enum: ['morning', 'afternoon', 'night', 'custom'], required: true },
    scheduledAt: { type: Date, required: true },
    snoozedUntil: Date,
    snoozeCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'notified', 'snoozed', 'taken', 'skipped', 'missed'],
      default: 'pending',
    },
    actionAt: Date,
    actionBy: { type: Schema.Types.ObjectId, ref: 'User' },
    patientNotifiedAt: Date,
    caregiverAlertedTakenAt: Date,
    caregiverAlertedMissedAt: Date,
    notes: { type: String, maxlength: 250 },
  },
  { timestamps: true }
);

ReminderLogSchema.index({ medicineId: 1, scheduledAt: 1 }, { unique: true });
ReminderLogSchema.index({ status: 1, scheduledAt: 1 });
ReminderLogSchema.index({ status: 1, snoozedUntil: 1 });
ReminderLogSchema.index({ patientId: 1, scheduledAt: -1 });

export const ReminderLog = mongoose.model<IReminderLog>('ReminderLog', ReminderLogSchema);
