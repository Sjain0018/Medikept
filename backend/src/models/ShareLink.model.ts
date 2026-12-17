import mongoose, { Schema, Document, Types } from 'mongoose';
import { RecordCategory } from './HealthRecord.model';

export interface IShareLink extends Document {
  patientId: Types.ObjectId;
  createdBy: Types.ObjectId;
  tokenHash: string;
  filters: {
    categories?: RecordCategory[];
    fromDate?: Date;
    toDate?: Date;
    recordIds?: Types.ObjectId[];
    includeMedicalProfile: boolean;
    includeActiveMedicines: boolean;
  };
  format: 'web_link' | 'pdf' | 'both';
  pdfUrl?: string;
  expiresAt: Date;
  isRevoked: boolean;
  accessCount: number;
  lastAccessedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ShareLinkSchema = new Schema<IShareLink>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    filters: {
      categories: [
        {
          type: String,
          enum: ['prescription', 'lab_report', 'vaccination', 'chronic_condition', 'vitals', 'doctor_visit', 'other'],
        },
      ],
      fromDate: Date,
      toDate: Date,
      recordIds: [{ type: Schema.Types.ObjectId, ref: 'HealthRecord' }],
      includeMedicalProfile: { type: Boolean, default: true },
      includeActiveMedicines: { type: Boolean, default: true },
    },
    format: { type: String, enum: ['web_link', 'pdf', 'both'], default: 'both' },
    pdfUrl: String,
    expiresAt: { type: Date, required: true },
    isRevoked: { type: Boolean, default: false },
    accessCount: { type: Number, default: 0 },
    lastAccessedAt: Date,
  },
  { timestamps: true }
);

ShareLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const ShareLink = mongoose.model<IShareLink>('ShareLink', ShareLinkSchema);
