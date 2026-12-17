import { z } from 'zod';

export const createShareSchema = z.object({
  patientId: z.string().optional(),
  categories: z
    .array(
      z.enum([
        'prescription',
        'lab_report',
        'vaccination',
        'chronic_condition',
        'vitals',
        'doctor_visit',
        'other',
      ])
    )
    .optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  recordIds: z.array(z.string()).optional(),
  includeMedicalProfile: z.boolean().optional().default(true),
  includeActiveMedicines: z.boolean().optional().default(true),
  format: z.enum(['web_link', 'pdf', 'both']).optional().default('both'),
});
