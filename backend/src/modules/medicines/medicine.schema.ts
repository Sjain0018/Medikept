import { z } from 'zod';

const slotSchema = z.object({
  label: z.enum(['morning', 'afternoon', 'night', 'custom']),
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:mm 24-hour format'),
});

export const createMedicineSchema = z.object({
  patientId: z.string().optional(),
  name: z.string().min(1).max(120),
  dosage: z.string().min(1).max(60),
  form: z
    .enum(['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'other'])
    .optional()
    .default('tablet'),
  slots: z.array(slotSchema).min(1),
  frequency: z
    .object({
      type: z.enum(['daily', 'specific_days', 'interval']).default('daily'),
      daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
      intervalDays: z.number().int().min(1).max(90).optional(),
    })
    .optional()
    .default({ type: 'daily' }),
  mealRelation: z
    .enum(['before_food', 'after_food', 'with_food', 'anytime'])
    .optional()
    .default('after_food'),
  instructions: z.string().max(300).optional(),
  voicePrompt: z
    .object({
      en: z.string().max(250).optional(),
      hi: z.string().max(250).optional(),
    })
    .optional(),
  startDate: z.string().datetime().optional(),
  durationDays: z.number().int().min(1).max(3650).optional(),
  timezone: z.string().optional().default('Asia/Kolkata'),
});

export const updateMedicineSchema = createMedicineSchema.partial().extend({
  isActive: z.boolean().optional(),
});
