import { PlanId } from '../../models/Subscription.model';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  durationMonths: 1 | 3 | 6;
  amountInRupees: number;
  amountInPaise: 50000 | 120000 | 210000;
  effectiveMonthlyRupees: number;
  discountPercent: number;
  badge?: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: Record<PlanId, PlanDefinition> = {
  '1m': {
    id: '1m',
    name: '1 Month Care Plan',
    durationMonths: 1,
    amountInRupees: 500,
    amountInPaise: 50000,
    effectiveMonthlyRupees: 500,
    discountPercent: 0,
    features: [
      'Unlimited medicine reminders',
      'Unlimited family members & parents',
      'Unlimited PDF & photo vault storage',
      '1-Click Doctor Share (Link + PDF + QR)',
    ],
  },
  '3m': {
    id: '3m',
    name: '3 Months Care Plan',
    durationMonths: 3,
    amountInRupees: 1200,
    amountInPaise: 120000,
    effectiveMonthlyRupees: 400,
    discountPercent: 20,
    badge: '20% OFF',
    features: [
      'Everything in 1 Month Plan',
      '₹400/month effective pricing',
      'Priority missed-dose caregiver alerts',
    ],
  },
  '6m': {
    id: '6m',
    name: '6 Months Care Plan',
    durationMonths: 6,
    amountInRupees: 2100,
    amountInPaise: 210000,
    effectiveMonthlyRupees: 350,
    discountPercent: 30,
    badge: 'BEST VALUE • 30% OFF',
    features: [
      'Everything in 3 Months Plan',
      '₹350/month effective pricing',
      'Full family medical archive & sharing',
    ],
  },
};
