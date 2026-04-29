import { z } from 'zod';

export const createCallSchema = z.object({
  leadId: z.string().uuid().optional(),
  phoneNumber: z.string().min(5),
  direction: z.enum(['INBOUND', 'OUTBOUND']),
  campaignId: z.string().uuid().optional(),
});

export const updateCallSchema = z.object({
  status: z.enum(['RINGING', 'IN_PROGRESS', 'COMPLETED', 'MISSED', 'VOICEMAIL', 'FAILED', 'TRANSFERRED']).optional(),
  disposition: z.string().optional(),
  notes: z.string().optional(),
});

export type CreateCallInput = z.infer<typeof createCallSchema>;
export type UpdateCallInput = z.infer<typeof updateCallSchema>;
