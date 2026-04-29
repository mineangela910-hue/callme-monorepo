import { z } from 'zod';

export const createLeadSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  phone: z.string().min(5).max(20),
  email: z.string().email().optional(),
  company: z.string().optional(),
  source: z.enum(['CAMPAIGN', 'IMPORT', 'MANUAL', 'API', 'WEBSITE', 'REFERRAL']).optional(),
  notes: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
});

export const updateLeadSchema = createLeadSchema.partial().extend({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST', 'DO_NOT_CALL']).optional(),
  score: z.number().min(0).max(100).optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
