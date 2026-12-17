import { z } from 'zod';

export const createInviteSchema = z.object({
  initiatorRole: z.enum(['caregiver', 'patient']).default('caregiver'),
  relationshipLabel: z.string().min(1).max(40).default('Parent'),
  permissions: z
    .object({
      canManageMedicines: z.boolean().default(true),
      canViewRecords: z.boolean().default(true),
      canGenerateShareLinks: z.boolean().default(true),
    })
    .optional(),
});

export const acceptInviteSchema = z.object({
  inviteCode: z.string().min(6).max(12),
});
