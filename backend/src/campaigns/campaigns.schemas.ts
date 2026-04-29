import { z } from 'zod';

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  type: z.enum(['MANUAL', 'PREVIEW', 'PROGRESSIVE', 'PREDICTIVE']),
  script: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  maxConcurrent: z.number().min(1).max(100).optional(),
  callsPerAgent: z.number().min(1).max(10).optional(),
  dialerConfig: z.record(z.unknown()).optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
