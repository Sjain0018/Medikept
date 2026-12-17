import { z } from 'zod';

export const createRecordSchema = z.object({
  patientId: z.string().optional(),
  category: z.enum([
    'prescription',
    'lab_report',
    'vaccination',
    'chronic_condition',
    'vitals',
    'doctor_visit',
    'other',
  ]),
  title: z.string().min(1).max(150),
  recordDate: z.string().optional(),
  doctorName: z.string().max(100).optional(),
  facilityName: z.string().max(120).optional(),
  diagnosis: z.string().max(300).optional(),
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string()).optional(),
  vitals: z
    .object({
      systolicBP: z.coerce.number().min(40).max(300).optional(),
      diastolicBP: z.coerce.number().min(20).max(200).optional(),
      bloodSugarFasting: z.coerce.number().min(20).max(800).optional(),
      bloodSugarPP: z.coerce.number().min(20).max(800).optional(),
      weightKg: z.coerce.number().min(1).max(400).optional(),
      pulseBpm: z.coerce.number().min(20).max(250).optional(),
      spo2: z.coerce.number().min(40).max(100).optional(),
      temperatureF: z.coerce.number().min(90).max(112).optional(),
    })
    .optional(),
});
