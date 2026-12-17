import mongoose, { Schema, Document, Types } from 'mongoose';

export type RecordCategory =
  | 'prescription'
  | 'lab_report'
  | 'vaccination'
  | 'chronic_condition'
  | 'vitals'
  | 'doctor_visit'
  | 'other';

export interface IAttachment {
  fileUrl: string;
  storageKey: string;
  provider: 'cloudinary' | 's3';
  mimeType: string;
  originalName: string;
  sizeBytes: number;
}

export interface IHealthRecord extends Document {
  patientId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  category: RecordCategory;
  title: string;
  recordDate: Date;
  doctorName?: string;
  facilityName?: string;
  diagnosis?: string;
  notes?: string;
  tags: string[];
  attachments: IAttachment[];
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
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HealthRecordSchema = new Schema<IHealthRecord>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: ['prescription', 'lab_report', 'vaccination', 'chronic_condition', 'vitals', 'doctor_visit', 'other'],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    recordDate: { type: Date, required: true, default: Date.now },
    doctorName: { type: String, trim: true, maxlength: 100 },
    facilityName: { type: String, trim: true, maxlength: 120 },
    diagnosis: { type: String, trim: true, maxlength: 300 },
    notes: { type: String, trim: true, maxlength: 2000 },
    tags: { type: [String], default: [] },
    attachments: [
      {
        fileUrl: { type: String, required: true },
        storageKey: { type: String, required: true },
        provider: { type: String, enum: ['cloudinary', 's3'], required: true },
        mimeType: { type: String, required: true },
        originalName: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
      },
    ],
    vitals: {
      systolicBP: { type: Number, min: 40, max: 300 },
      diastolicBP: { type: Number, min: 20, max: 200 },
      bloodSugarFasting: { type: Number, min: 20, max: 800 },
      bloodSugarPP: { type: Number, min: 20, max: 800 },
      weightKg: { type: Number, min: 1, max: 400 },
      pulseBpm: { type: Number, min: 20, max: 250 },
      spo2: { type: Number, min: 40, max: 100 },
      temperatureF: { type: Number, min: 90, max: 112 },
    },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

HealthRecordSchema.index({ patientId: 1, category: 1, recordDate: -1 });
HealthRecordSchema.index({ patientId: 1, isArchived: 1, createdAt: -1 });

export const HealthRecord = mongoose.model<IHealthRecord>('HealthRecord', HealthRecordSchema);
