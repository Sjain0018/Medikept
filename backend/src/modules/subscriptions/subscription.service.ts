import crypto from 'crypto';
import { env } from '../../config/env';
import { getRazorpayClient } from '../../config/razorpay';
import { Subscription, PlanId, ISubscription } from '../../models/Subscription.model';
import { User } from '../../models/User.model';
import { Medicine } from '../../models/Medicine.model';
import { HealthRecord } from '../../models/HealthRecord.model';
import { FREE_TIER_LIMITS, hasActivePremium } from '../../middlewares/subscription.middleware';
import { ApiError } from '../../utils/ApiError';
import { SUBSCRIPTION_PLANS } from './plans.constants';

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

async function activateSubscriptionRecord(
  sub: ISubscription,
  paymentId: string,
  signature?: string,
  paymentMethod?: string
) {
  if (sub.status === 'active') return sub;

  const user = await User.findById(sub.userId);
  if (!user) throw new ApiError(404, 'User not found');

  // Extend from current expiry if user renews early
  const currentExpiry =
    user.subscriptionCache?.status === 'active' &&
    user.subscriptionCache.expiresAt &&
    user.subscriptionCache.expiresAt.getTime() > Date.now()
      ? new Date(user.subscriptionCache.expiresAt)
      : new Date();

  const startsAt = new Date();
  const expiresAt = addMonths(currentExpiry, sub.durationMonths);

  sub.status = 'active';
  sub.razorpayPaymentId = paymentId;
  if (signature) sub.razorpaySignature = signature;
  if (paymentMethod) sub.paymentMethod = paymentMethod;
  sub.startsAt = startsAt;
  sub.expiresAt = expiresAt;
  await sub.save();

  user.subscriptionCache = {
    status: 'active',
    planId: sub.planId,
    expiresAt,
  };
  await user.save();

  return sub;
}

export async function getSubscriptionStatusAndUsage(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  const [activeMedicines, healthRecords] = await Promise.all([
    Medicine.countDocuments({ patientId: userId, isActive: true }),
    HealthRecord.countDocuments({ patientId: userId, isArchived: false }),
  ]);

  return {
    isPremium: hasActivePremium(user),
    subscription: user.subscriptionCache,
    usage: {
      activeMedicines,
      maxFreeMedicines: FREE_TIER_LIMITS.maxActiveMedicines,
      healthRecords,
      maxFreeHealthRecords: FREE_TIER_LIMITS.maxHealthRecords,
    },
    plans: Object.values(SUBSCRIPTION_PLANS),
  };
}

export async function createRazorpayOrder(userId: string, planId: PlanId) {
  const plan = SUBSCRIPTION_PLANS[planId];
  if (!plan) throw new ApiError(400, 'Invalid plan selected');

  const razorpay = getRazorpayClient();
  const receipt = `sub_${userId.slice(-8)}_${Date.now()}`;

  const order = await razorpay.orders.create({
    amount: plan.amountInPaise,
    currency: 'INR',
    receipt,
    notes: {
      userId,
      planId: plan.id,
      durationMonths: String(plan.durationMonths),
    },
  });

  const subscription = await Subscription.create({
    userId,
    planId: plan.id,
    durationMonths: plan.durationMonths,
    amountInPaise: plan.amountInPaise,
    currency: 'INR',
    razorpayOrderId: order.id,
    status: 'created',
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.RAZORPAY_KEY_ID,
    plan,
    subscriptionId: String(subscription._id),
  };
}

export async function verifyClientPayment(
  userId: string,
  payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }
) {
  if (!env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(500, 'Razorpay secret not configured');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${payload.razorpay_order_id}|${payload.razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== payload.razorpay_signature) {
    throw new ApiError(400, 'Invalid payment signature verification');
  }

  const sub = await Subscription.findOne({
    razorpayOrderId: payload.razorpay_order_id,
    userId,
  });
  if (!sub) throw new ApiError(404, 'Subscription order not found');

  const activated = await activateSubscriptionRecord(
    sub,
    payload.razorpay_payment_id,
    payload.razorpay_signature
  );

  return activated;
}

export async function processRazorpayWebhook(rawBody: Buffer, signature: string, eventId?: string) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new ApiError(500, 'Razorpay webhook secret not configured');
  }

  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (expected !== signature) {
    throw new ApiError(401, 'Invalid Razorpay webhook signature');
  }

  const eventPayload = JSON.parse(rawBody.toString('utf8')) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id: string;
          order_id: string;
          method?: string;
        };
      };
    };
  };

  const payment = eventPayload.payload?.payment?.entity;
  if (!payment?.order_id) return { ignored: true };

  const sub = await Subscription.findOne({ razorpayOrderId: payment.order_id });
  if (!sub) return { ignored: true };

  // Idempotency guard for repeated webhook deliveries
  if (eventId && sub.webhookEvents.some((w) => w.eventId === eventId)) {
    return { duplicate: true };
  }

  sub.webhookEvents.push({
    eventId: eventId || `${eventPayload.event}_${Date.now()}`,
    event: eventPayload.event,
    receivedAt: new Date(),
  });

  if (eventPayload.event === 'payment.captured') {
    await activateSubscriptionRecord(sub, payment.id, undefined, payment.method);
  } else if (eventPayload.event === 'payment.failed') {
    if (sub.status === 'created') {
      sub.status = 'failed';
      await sub.save();
    }
  } else {
    await sub.save();
  }

  return { processed: true, event: eventPayload.event };
}
