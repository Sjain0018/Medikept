import mongoose, { Schema, Document, Types } from 'mongoose';

export type PlanId = '1m' | '3m' | '6m';

export interface ISubscription extends Document {
  userId: Types.ObjectId;
  planId: PlanId;
  durationMonths: 1 | 3 | 6;
  amountInPaise: 50000 | 120000 | 210000;
  currency: 'INR';
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  paymentMethod?: string;
  status: 'created' | 'active' | 'expired' | 'failed' | 'refunded';
  startsAt?: Date;
  expiresAt?: Date;
  webhookEvents: Array<{
    eventId: string;
    event: string;
    receivedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: String, enum: ['1m', '3m', '6m'], required: true },
    durationMonths: { type: Number, enum: [1, 3, 6], required: true },
    amountInPaise: { type: Number, enum: [50000, 120000, 210000], required: true },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    razorpaySignature: String,
    paymentMethod: String,
    status: {
      type: String,
      enum: ['created', 'active', 'expired', 'failed', 'refunded'],
      default: 'created',
    },
    startsAt: Date,
    expiresAt: Date,
    webhookEvents: [
      {
        eventId: { type: String, required: true },
        event: { type: String, required: true },
        receivedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

SubscriptionSchema.index({ userId: 1, status: 1, expiresAt: -1 });
SubscriptionSchema.index({ 'webhookEvents.eventId': 1 });

export const Subscription = mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
