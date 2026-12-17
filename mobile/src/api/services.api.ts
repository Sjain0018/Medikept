import { apiClient } from './client';
import {
  FamilyPatientLink,
  HealthRecord,
  Medicine,
  MedicineSlot,
  MealRelation,
  RecordCategory,
  SubscriptionPlan,
  TodayScheduleItem,
} from '../types/models.types';

export const familyApi = {
  listMembers: async () => {
    const res = await apiClient.get('/family');
    return res.data.data as { patients: FamilyPatientLink[]; caregivers: unknown[] };
  },
  createInvite: async (relationshipLabel = 'Parent') => {
    const res = await apiClient.post('/family/invite', {
      initiatorRole: 'caregiver',
      relationshipLabel,
    });
    return res.data.data as { inviteCode: string; qrPayload: string; expiresAt: string };
  },
  acceptInvite: async (inviteCode: string) => {
    const res = await apiClient.post('/family/accept', { inviteCode });
    return res.data.data;
  },
};

export const medicinesApi = {
  list: async (patientId?: string) => {
    const res = await apiClient.get('/medicines', { params: { patientId } });
    return res.data.data.medicines as Medicine[];
  },
  create: async (payload: {
    patientId?: string;
    name: string;
    dosage: string;
    form: Medicine['form'];
    slots: MedicineSlot[];
    mealRelation: MealRelation;
    durationDays?: number;
    instructions?: string;
  }) => {
    const res = await apiClient.post('/medicines', payload);
    return res.data.data.medicine as Medicine;
  },
  deactivate: async (id: string, patientId?: string) => {
    await apiClient.delete(`/medicines/${id}`, { params: { patientId } });
  },
};

export const remindersApi = {
  getToday: async (patientId?: string) => {
    const res = await apiClient.get('/reminders/today', { params: { patientId } });
    return res.data.data as {
      patientName: string;
      stats: { total: number; taken: number; missed: number; pending: number };
      schedule: TodayScheduleItem[];
    };
  },
  actOnReminder: async (
    logId: string | null,
    payload: {
      patientId?: string;
      action: 'taken' | 'snooze' | 'skip';
      medicineId?: string;
      slotLabel?: string;
      scheduledAt?: string;
    }
  ) => {
    const res = await apiClient.post(`/reminders/${logId || 'direct'}/action`, payload);
    return res.data.data.log;
  },
};

export const recordsApi = {
  list: async (params: { patientId?: string; category?: string }) => {
    const res = await apiClient.get('/records', { params });
    return res.data.data.records as HealthRecord[];
  },
  createMultipart: async (formData: FormData) => {
    const res = await apiClient.post('/records', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.record as HealthRecord;
  },
  createVitals: async (payload: {
    patientId?: string;
    title: string;
    vitals: HealthRecord['vitals'];
    notes?: string;
  }) => {
    const res = await apiClient.post('/records', {
      ...payload,
      category: 'vitals' as RecordCategory,
    });
    return res.data.data.record as HealthRecord;
  },
};

export const shareApi = {
  generate: async (payload: {
    patientId?: string;
    categories?: RecordCategory[];
    fromDate?: string;
    toDate?: string;
    includeMedicalProfile?: boolean;
    includeActiveMedicines?: boolean;
  }) => {
    const res = await apiClient.post('/share', payload);
    return res.data.data as {
      shareId: string;
      shareUrl: string;
      pdfUrl: string;
      qrValue: string;
      expiresAt: string;
    };
  },
};

export const subscriptionApi = {
  getStatus: async () => {
    const res = await apiClient.get('/subscriptions/status');
    return res.data.data as {
      isPremium: boolean;
      subscription: { status: string; planId?: string; expiresAt?: string };
      usage: {
        activeMedicines: number;
        maxFreeMedicines: number;
        healthRecords: number;
        maxFreeHealthRecords: number;
      };
      plans: SubscriptionPlan[];
    };
  },
  createOrder: async (planId: '1m' | '3m' | '6m') => {
    const res = await apiClient.post('/subscriptions/order', { planId });
    return res.data.data as {
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
      plan: SubscriptionPlan;
    };
  },
  verifyPayment: async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    const res = await apiClient.post('/subscriptions/verify', payload);
    return res.data.data;
  },
};
