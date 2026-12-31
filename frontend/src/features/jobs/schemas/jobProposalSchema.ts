import { z } from 'zod'

export const jobStatusSchema = z.enum([
  'Awaiting details',
  'Ready to schedule',
  'In progress',
  'Waiting for customer',
])

export const proposalReviewStateSchema = z.enum(['proposed', 'accepted', 'dismissed'])

export const jobProposalInputSchema = z.object({
  workType: z.string().trim().min(1, 'Enter a job type').max(120, 'Job type must be 120 characters or fewer'),
  requestedDate: z.string().trim(),
  status: jobStatusSchema,
})

export const jobProposalSchema = jobProposalInputSchema.extend({
  id: z.string().min(1),
  sourceConversationId: z.string().min(1),
  sourceExcerpt: z.string().trim().min(1),
  reviewNote: z.string().trim(),
  reviewState: proposalReviewStateSchema,
})

export const jobProposalListSchema = z.array(jobProposalSchema)

export type JobStatus = z.infer<typeof jobStatusSchema>
export type ProposalReviewState = z.infer<typeof proposalReviewStateSchema>
export type JobProposalInput = z.infer<typeof jobProposalInputSchema>
export type JobProposal = z.infer<typeof jobProposalSchema>
