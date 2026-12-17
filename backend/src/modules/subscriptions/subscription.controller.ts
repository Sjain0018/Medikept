import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { SUBSCRIPTION_PLANS } from './plans.constants';
import * as subService from './subscription.service';

export const getPlans = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: { plans: Object.values(SUBSCRIPTION_PLANS) } });
});

export const getStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await subService.getSubscriptionStatusAndUsage(String(req.user!._id));
  res.json({ success: true, data });
});

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const data = await subService.createRazorpayOrder(String(req.user!._id), req.body.planId);
  res.status(201).json({ success: true, data });
});

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const subscription = await subService.verifyClientPayment(String(req.user!._id), req.body);
  res.json({ success: true, data: { subscription } });
});

export const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const eventId = req.headers['x-razorpay-event-id']
    ? String(req.headers['x-razorpay-event-id'])
    : undefined;

  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  const result = await subService.processRazorpayWebhook(rawBody, signature, eventId);
  res.json({ success: true, data: result });
});
