import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { subscriptionApi } from '../../api/services.api';
import { useAuthStore } from '../../store/useAuthStore';
import { SubscriptionPlan } from '../../types/models.types';
import { standardTheme } from '../../constants/theme';
import { AccessibleButton } from '../../components/common/AccessibleButton';

const FALLBACK_PLANS: SubscriptionPlan[] = [
  {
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
  {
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
  {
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
];

export const PricingScreen: React.FC = () => {
  const { user, refreshUser } = useAuthStore();
  const [plans, setPlans] = useState<SubscriptionPlan[]>(FALLBACK_PLANS);
  const [isPremium, setIsPremium] = useState(false);
  const [usage, setUsage] = useState({
    activeMedicines: 0,
    maxFreeMedicines: 2,
    healthRecords: 0,
    maxFreeHealthRecords: 5,
  });
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await subscriptionApi.getStatus();
      setPlans(res.plans);
      setIsPremium(res.isPremium);
      setUsage(res.usage);
    } catch {
      // keep fallback plans visible offline
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    setLoadingPlan(plan.id);
    try {
      const order = await subscriptionApi.createOrder(plan.id);
      const options = {
        description: `${plan.name} — ParivarCare`,
        currency: order.currency,
        key: order.keyId,
        amount: order.amount,
        name: 'ParivarCare Family Health',
        order_id: order.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#0F4C81' },
      };

      const paymentData = await RazorpayCheckout.open(options);
      await subscriptionApi.verifyPayment({
        razorpay_order_id: paymentData.razorpay_order_id,
        razorpay_payment_id: paymentData.razorpay_payment_id,
        razorpay_signature: paymentData.razorpay_signature,
      });

      await refreshUser();
      await loadStatus();
      Alert.alert('Premium Activated!', `Your ${plan.name} is now active.`);
    } catch (err: any) {
      const msg = err?.description || err?.response?.data?.message || 'Payment cancelled or failed';
      Alert.alert('Checkout Info', msg);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>ParivarCare Premium Plans</Text>
      <Text style={styles.sub}>
        Free Tier: up to {usage.maxFreeMedicines} active medicines ({usage.activeMedicines}/
        {usage.maxFreeMedicines} used) & {usage.maxFreeHealthRecords} health records (
        {usage.healthRecords}/{usage.maxFreeHealthRecords} used).
      </Text>

      {isPremium && (
        <View style={styles.activeBanner}>
          <Text style={styles.activeText}>✅ Your Family Premium Plan is Active</Text>
        </View>
      )}

      {plans.map((plan) => (
        <View
          key={plan.id}
          style={[styles.planCard, plan.id === '6m' && styles.planHighlight]}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.planName}>{plan.name}</Text>
            {plan.badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{plan.badge}</Text>
              </View>
            )}
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{plan.amountInRupees.toLocaleString('en-IN')}</Text>
            <Text style={styles.perMonth}>
              {' '}
              (₹{plan.effectiveMonthlyRupees}/month)
            </Text>
          </View>

          <View style={styles.features}>
            {plan.features.map((f, idx) => (
              <Text key={idx} style={styles.featureItem}>
                • {f}
              </Text>
            ))}
          </View>

          <AccessibleButton
            title={`Pay ₹${plan.amountInRupees} via UPI / Card`}
            onPress={() => handleSubscribe(plan)}
            loading={loadingPlan === plan.id}
            variant={plan.id === '6m' ? 'success' : 'primary'}
            theme={standardTheme}
          />
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#F3F6FA', paddingBottom: 34 },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 13, color: '#475569', lineHeight: 19 },
  activeBanner: {
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#15803D',
  },
  activeText: { color: '#15803D', fontWeight: '800', textAlign: 'center' },
  planCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  planHighlight: { borderColor: '#15803D', borderWidth: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planName: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  badge: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: '#92400E', fontSize: 11, fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  price: { fontSize: 28, fontWeight: '900', color: '#0F4C81' },
  perMonth: { fontSize: 14, color: '#64748B', fontWeight: '600' },
  features: { gap: 4, marginVertical: 4 },
  featureItem: { fontSize: 13, color: '#334155', lineHeight: 19 },
});
