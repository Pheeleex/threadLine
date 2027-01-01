import { z } from 'zod'
import { channelSchema } from '../../inbox/schemas/conversationSchema'
import { jobStatusSchema } from './jobProposalSchema'

const optionalCalendarDateSchema = z.string().trim().refine((value) => {
  if (value === '') return true
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}, 'Choose a valid date')

export const jobInputSchema = z.object({
  workType: z.string().trim().min(1, 'Enter a job type').max(120, 'Job type must be 120 characters or fewer'),
  requestedDate: optionalCalendarDateSchema,
  status: jobStatusSchema,
  customerId: z.string().trim().min(1, 'Choose a customer'),
  notes: z.string().trim().max(1000, 'Job notes must be 1000 characters or fewer'),
})

export const jobSchema = jobInputSchema.extend({
  id: z.string().min(1),
  sourceConversationId: z.string().nullable(),
  requestedDateText: z.string().trim().default(''),
  requesterName: z.string().trim().min(1).nullable().default(null),
  sourceChannel: channelSchema.nullable().default(null),
  requestedAt: z.iso.datetime().nullable().default(null),
  createdAt: z.iso.datetime().nullable().default(null),
  createdBy: z.string().trim().min(1).nullable().default(null),
  ownerName: z.string().trim().min(1).nullable().default(null),
  internalTargetDate: optionalCalendarDateSchema.nullable().default(null),
})

export const jobListSchema = z.array(jobSchema)

export type JobInput = z.infer<typeof jobInputSchema>
export type Job = z.infer<typeof jobSchema>
