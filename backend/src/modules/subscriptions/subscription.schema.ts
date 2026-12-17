import { z } from 'zod';

export const createOrderSchema = z.object({
  planId: z.enum(['1m', '3m', '6m']),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});
