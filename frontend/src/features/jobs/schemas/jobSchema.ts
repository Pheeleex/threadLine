import { z } from 'zod'
import { jobStatusSchema } from './jobProposalSchema'

export const jobInputSchema = z.object({
  workType: z.string().trim().min(1, 'Enter a job type').max(120, 'Job type must be 120 characters or fewer'),
  requestedDate: z.string().trim().refine((value) => {
    if (value === '') return true
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (!match) return false
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const date = new Date(Date.UTC(year, month - 1, day))
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  }, 'Choose a valid date'),
  status: jobStatusSchema,
  customerId: z.string().trim().min(1, 'Choose a customer'),
  notes: z.string().trim().max(1000, 'Job notes must be 1000 characters or fewer'),
})

export const jobSchema = jobInputSchema.extend({
  id: z.string().min(1),
  sourceConversationId: z.string().nullable(),
  requestedDateText: z.string().trim().default(''),
})

export const jobListSchema = z.array(jobSchema)

export type JobInput = z.infer<typeof jobInputSchema>
export type Job = z.infer<typeof jobSchema>
