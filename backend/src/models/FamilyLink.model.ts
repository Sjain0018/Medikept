import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IFamilyLink extends Document {
  caregiverId?: Types.ObjectId;
  patientId?: Types.ObjectId;
  initiatedBy: Types.ObjectId;
  initiatorRole: 'caregiver' | 'patient';
  inviteCode: string;
  inviteExpiresAt: Date;
  status: 'pending' | 'active' | 'revoked';
  relationshipLabel: string;
  permissions: {
    canManageMedicines: boolean;
    canViewRecords: boolean;
    canGenerateShareLinks: boolean;
  };
  linkedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const FamilyLinkSchema = new Schema<IFamilyLink>(
  {
    caregiverId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    initiatorRole: { type: String, enum: ['caregiver', 'patient'], required: true },
    inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    inviteExpiresAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'active', 'revoked'], default: 'pending' },
    relationshipLabel: { type: String, trim: true, default: 'Parent' },
    permissions: {
      canManageMedicines: { type: Boolean, default: true },
      canViewRecords: { type: Boolean, default: true },
      canGenerateShareLinks: { type: Boolean, default: true },
    },
    linkedAt: Date,
  },
  { timestamps: true }
);

FamilyLinkSchema.index(
  { caregiverId: 1, patientId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'active',
      caregiverId: { $type: 'objectId' },
      patientId: { $type: 'objectId' },
    },
  }
);

export const FamilyLink = mongoose.model<IFamilyLink>('FamilyLink', FamilyLinkSchema);
