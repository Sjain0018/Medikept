import { z } from 'zod';

export const reminderActionSchema = z.object({
  action: z.enum(['taken', 'snooze', 'skip']),
  notes: z.string().max(250).optional(),
  // Optional fields when acting directly on a today schedule slot not yet materialized in DB
  medicineId: z.string().optional(),
  slotLabel: z.enum(['morning', 'afternoon', 'night', 'custom']).optional(),
  scheduledAt: z.string().datetime().optional(),
});
