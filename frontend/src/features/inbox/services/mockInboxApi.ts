import { sampleCustomers } from '../../../data/customers'
import { sampleConversations, simulatedIncomingExamples } from '../../../data/conversations'
import { sampleJobProposals } from '../../../data/jobProposals'
import { customerInputSchema, customerListSchema } from '../../customers/schemas/customerSchema'
import type { Customer, CustomerInput } from '../../customers/types'
import { jobProposalInputSchema, jobProposalListSchema } from '../../jobs/schemas/jobProposalSchema'
import { jobInputSchema, jobListSchema, jobSchema } from '../../jobs/schemas/jobSchema'
import type { Job, JobInput } from '../../jobs/types'
import type { JobProposal } from '../../jobs/types'
import { z } from 'zod'
import { conversationCategorySchema, conversationListSchema, customerLinkSchema, type ConversationCategory } from '../schemas/conversationSchema'
import type { Conversation } from '../types'
import type { InboxApi } from '../api/inboxApi'
import { DEMO_STORAGE_KEYS } from '../../../shared/demoData'

const STORAGE_KEY = DEMO_STORAGE_KEYS.conversations
const CUSTOMER_STORAGE_KEY = DEMO_STORAGE_KEYS.customers
const JOB_PROPOSAL_STORAGE_KEY = DEMO_STORAGE_KEYS.jobProposals
const JOB_STORAGE_KEY = DEMO_STORAGE_KEYS.jobs
const PROTOTYPE_STAFF_NAME = 'Studio Ade'
const sampleConversationIds = new Set(sampleConversations.map((conversation) => conversation.id))
const persistedConversationListSchema = z.array(
  conversationListSchema.element.extend({
    classification: conversationListSchema.element.shape.classification.extend({ category: z.string().min(1) }),
    replyDraft: z.unknown().optional(),
    customerLink: z.unknown().optional(),
  }),
)
const legacyCategoryMigrations: Record<string, ConversationCategory> = {
  'Fitting request': 'Fitting / appointment',
}

function copyConversations(conversations: Conversation[]): Conversation[] {
  return structuredClone(conversations)
}

function readConversations(storage: Storage): Conversation[] {
  const saved = storage.getItem(STORAGE_KEY)
  if (!saved) {
    return resetConversations(storage)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(saved)
  } catch {
    return resetConversations(storage)
  }

  const result = persistedConversationListSchema.safeParse(parsed)
  if (!result.success) return resetConversations(storage)

  const sampleDrafts = new Map(sampleConversations.map((conversation) => [conversation.id, conversation.replyDraft]))
  const defaultCustomerLinks = new Map(sampleConversations.map((conversation) => [conversation.id, conversation.customerLink]))
  const normalized = result.data.map((conversation) => {
    const customerLink = customerLinkSchema.safeParse(conversation.customerLink)
    const category = conversationCategorySchema.safeParse(conversation.classification.category)
    return {
      ...conversation,
      classification: {
        ...conversation.classification,
        category: category.success
          ? category.data
          : legacyCategoryMigrations[conversation.classification.category] ?? 'Other',
      },
      replyDraft: typeof conversation.replyDraft === 'string'
        ? conversation.replyDraft
        : sampleDrafts.get(conversation.id) ?? '',
      customerLink: customerLink.success
        ? customerLink.data
        : defaultCustomerLinks.get(conversation.id) ?? { status: 'unlinked' },
    }
  })
  const savedIds = new Set(normalized.map((conversation) => conversation.id))
  const hasSavedSampleConversation = normalized.some((conversation) => sampleConversationIds.has(conversation.id))
  const missingSamples = hasSavedSampleConversation
    ? sampleConversations.filter((conversation) => !savedIds.has(conversation.id))
    : []
  const migrated = [...normalized, ...copyConversations(missingSamples)]
  if (missingSamples.length > 0 || result.data.some((conversation) => !conversationCategorySchema.safeParse(conversation.classification.category).success)) {
    storage.setItem(STORAGE_KEY, JSON.stringify(migrated))
  }
  return migrated
}

function readCustomers(storage: Storage): Customer[] {
  const saved = storage.getItem(CUSTOMER_STORAGE_KEY)
  if (!saved) return resetCustomers(storage)

  let parsed: unknown
  try {
    parsed = JSON.parse(saved)
  } catch {
    return resetCustomers(storage)
  }

  const result = customerListSchema.safeParse(parsed)
  return result.success ? result.data : resetCustomers(storage)
}

function resetConversations(storage: Storage): Conversation[] {
  const initial = copyConversations(sampleConversations)
  storage.setItem(STORAGE_KEY, JSON.stringify(initial))
  return initial
}

function resetCustomers(storage: Storage): Customer[] {
  const initial = structuredClone(sampleCustomers)
  storage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(initial))
  return initial
}

function readJobs(storage: Storage): Job[] {
  const saved = storage.getItem(JOB_STORAGE_KEY)
  if (!saved) return resetJobs(storage)

  let parsed: unknown
  try {
    parsed = JSON.parse(saved)
  } catch {
    return resetJobs(storage)
  }

  const result = jobListSchema.safeParse(parsed)
  if (!result.success) return resetJobs(storage)

  const sourceIdsToResolve = result.data
    .filter((job) => job.sourceConversationId && (!job.requesterName || !job.sourceChannel))
    .map((job) => job.sourceConversationId)
  const sourceConversations = sourceIdsToResolve.length > 0
    ? new Map(readConversations(storage).map((conversation) => [conversation.id, conversation]))
    : new Map()
  const normalized = result.data.map((job) => {
    const source = job.sourceConversationId ? sourceConversations.get(job.sourceConversationId) : undefined
    return {
      ...job,
      requesterName: job.requesterName ?? source?.customerName ?? null,
      sourceChannel: job.sourceChannel ?? source?.channel ?? null,
    }
  })

  if (JSON.stringify(normalized) !== saved) storage.setItem(JOB_STORAGE_KEY, JSON.stringify(normalized))
  return normalized
}

function resetJobs(storage: Storage): Job[] {
  storage.setItem(JOB_STORAGE_KEY, JSON.stringify([]))
  return []
}

function readJobProposals(storage: Storage): JobProposal[] {
  const saved = storage.getItem(JOB_PROPOSAL_STORAGE_KEY)
  if (!saved) return resetJobProposals(storage)

  let parsed: unknown
  try {
    parsed = JSON.parse(saved)
  } catch {
    return resetJobProposals(storage)
  }

  const result = jobProposalListSchema.safeParse(parsed)
  if (!result.success) return resetJobProposals(storage)

  const seenSources = new Set<string>()
  const unique = result.data.filter((proposal) => {
    if (seenSources.has(proposal.sourceConversationId)) return false
    seenSources.add(proposal.sourceConversationId)
    return true
  })
  if (unique.length !== result.data.length) storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify(unique))
  return unique
}

function resetJobProposals(storage: Storage): JobProposal[] {
  const initial = structuredClone(sampleJobProposals)
  storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify(initial))
  return initial
}

function detectProposalDetails(conversation: Conversation): Pick<JobProposal, 'workType' | 'requestedDate' | 'status' | 'sourceExcerpt' | 'reviewNote'> | null {
  const weddingMessage = conversation.messages.find((message) => /\bwedding\b/i.test(message.body))
  if (weddingMessage && /\b(dress|custom orders?)\b/i.test(weddingMessage.body)) {
    const requestedDate = weddingMessage.body.match(/wedding\s+(?:on|in)\s+([^?.!]+)/i)?.[1]?.trim() ?? ''
    return {
      workType: /\bdress\b/i.test(weddingMessage.body) ? 'Custom occasion dress' : 'Custom occasion outfit',
      requestedDate,
      status: 'Awaiting details',
      sourceExcerpt: weddingMessage.body,
      reviewNote: 'The year, fabric, and final design are not stated in the conversation.',
    }
  }

  const fittingMessage = conversation.messages.find((message) => /\bfitting\b/i.test(message.body))
  if (fittingMessage) {
    const requestedDate = fittingMessage.body.match(/\b(?:this|next) week\b/i)?.[0] ?? ''
    return {
      workType: 'Fitting appointment',
      requestedDate,
      status: 'Ready to schedule',
      sourceExcerpt: fittingMessage.body,
      reviewNote: 'The exact appointment day and time are not stated in the conversation.',
    }
  }

  const jacketMessage = conversation.messages.find((message) => /\bjacket\b/i.test(message.body) && /\bmeasurements?\b/i.test(message.body))
  if (jacketMessage) {
    return {
      workType: 'Made-to-measure jacket',
      requestedDate: '',
      status: 'In progress',
      sourceExcerpt: jacketMessage.body,
      reviewNote: 'A target completion date is not stated in the conversation.',
    }
  }

  return null
}

function makeCustomerId(name: string, customers: Customer[]): string {
  const slug = name.toLocaleLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-customer'
  const base = `customer-${slug}`
  let id = base
  let suffix = 2
  while (customers.some((customer) => customer.id === id)) {
    id = `${base}-${suffix}`
    suffix += 1
  }
  return id
}

function parseCustomerInput(input: CustomerInput): CustomerInput {
  const parsedInput = customerInputSchema.safeParse(input)
  if (!parsedInput.success) throw new Error('Customer details are invalid')
  return parsedInput.data
}

function makeCustomer(input: CustomerInput, customers: Customer[]): Customer {
  return { id: makeCustomerId(input.name, customers), ...input }
}

function makeJobId(workType: string, jobs: Job[]): string {
  const slug = workType.toLocaleLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-job'
  const base = `job-${slug}`
  let id = base
  let suffix = 2
  while (jobs.some((job) => job.id === id)) {
    id = `${base}-${suffix}`
    suffix += 1
  }
  return id
}

function parseJobInput(input: JobInput, storage: Storage) {
  const parsed = jobInputSchema.safeParse(input)
  if (!parsed.success) throw new Error('Job details are invalid')
  const customerExists = readCustomers(storage).some((customer) => customer.id === parsed.data.customerId)
  if (!customerExists) throw new Error('Choose a saved customer')
  return parsed.data
}

function ensureJobForAcceptedProposal(proposal: JobProposal, storage: Storage): Job[] {
  const jobs = readJobs(storage)
  const existing = jobs.find((job) => job.sourceConversationId === proposal.sourceConversationId)
  if (existing) return jobs

  const conversation = readConversations(storage).find((item) => item.id === proposal.sourceConversationId)
  if (!conversation) return jobs
  const link = conversation.customerLink
  if (link.status !== 'linked') return jobs
  const customerId = link.customerId
  const customerExists = readCustomers(storage).some((customer) => customer.id === customerId)
  if (!customerExists) return jobs

  const dateResult = jobInputSchema.shape.requestedDate.safeParse(proposal.requestedDate)
  const requestedDate = dateResult.success ? dateResult.data : ''
  const job: Job = jobSchema.parse({
    id: makeJobId(proposal.workType, jobs),
    sourceConversationId: proposal.sourceConversationId,
    sourceChannel: conversation.channel,
    requesterName: conversation.customerName,
    requestedAt: null,
    createdAt: new Date().toISOString(),
    createdBy: PROTOTYPE_STAFF_NAME,
    ownerName: null,
    internalTargetDate: null,
    workType: proposal.workType,
    requestedDate,
    requestedDateText: requestedDate ? '' : proposal.requestedDate,
    status: proposal.status,
    customerId,
    notes: '',
  })
  const nextJobs = [job, ...jobs]
  storage.setItem(JOB_STORAGE_KEY, JSON.stringify(nextJobs))
  return nextJobs
}

function reconcileAcceptedProposalJobs(storage: Storage): Job[] {
  let jobs = readJobs(storage)
  const proposals = readJobProposals(storage)
  for (const proposal of proposals) {
    if (proposal.reviewState === 'accepted') jobs = ensureJobForAcceptedProposal(proposal, storage)
  }
  return jobs
}

export function createMockInboxApi(storage: Storage = window.localStorage): InboxApi {
  return {
    async listConversations() {
      return copyConversations(readConversations(storage))
    },
    async listCustomers() {
      return structuredClone(readCustomers(storage))
    },
    async createCustomer(input) {
      const validInput = parseCustomerInput(input)
      const customers = readCustomers(storage)
      const customer = makeCustomer(validInput, customers)
      storage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify([customer, ...customers]))
      return structuredClone(customer)
    },
    async updateCustomer(customerId, input) {
      const validInput = parseCustomerInput(input)
      const customers = readCustomers(storage)
      if (!customers.some((customer) => customer.id === customerId)) throw new Error('Customer not found')
      const updated: Customer = { id: customerId, ...validInput }
      storage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customers.map((customer) => customer.id === customerId ? updated : customer)))
      return structuredClone(updated)
    },
    async listJobs() {
      return structuredClone(reconcileAcceptedProposalJobs(storage))
    },
    async createJob(input) {
      const parsedInput = parseJobInput(input, storage)
      const jobs = readJobs(storage)
      const customer = readCustomers(storage).find((item) => item.id === parsedInput.customerId)
      const now = new Date().toISOString()
      const job: Job = {
        id: makeJobId(parsedInput.workType, jobs),
        sourceConversationId: null,
        sourceChannel: null,
        requesterName: customer?.name ?? null,
        requestedAt: now,
        createdAt: now,
        createdBy: PROTOTYPE_STAFF_NAME,
        ownerName: null,
        internalTargetDate: null,
        requestedDateText: '',
        ...parsedInput,
      }
      storage.setItem(JOB_STORAGE_KEY, JSON.stringify([job, ...jobs]))
      return structuredClone(job)
    },
    async updateJob(jobId, input) {
      const parsedInput = parseJobInput(input, storage)
      const jobs = readJobs(storage)
      const existing = jobs.find((job) => job.id === jobId)
      if (!existing) throw new Error('Job not found')
      const updated: Job = { ...existing, ...parsedInput }
      storage.setItem(JOB_STORAGE_KEY, JSON.stringify(jobs.map((job) => job.id === jobId ? updated : job)))
      return structuredClone(updated)
    },
    async listJobProposals() {
      return structuredClone(readJobProposals(storage))
    },
    async detectJobProposalFromConversation(conversationId) {
      const proposals = readJobProposals(storage)
      const existing = proposals.find((proposal) => proposal.sourceConversationId === conversationId)
      if (existing) return structuredClone(existing)

      const conversation = readConversations(storage).find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')
      const details = detectProposalDetails(conversation)
      if (!details) return null

      const proposal: JobProposal = {
        id: `job-proposal-${conversation.id}`,
        sourceConversationId: conversation.id,
        ...details,
        reviewState: 'proposed',
      }
      storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify([...proposals, proposal]))
      return structuredClone(proposal)
    },
    async updateJobProposal(proposalId, input) {
      const parsedInput = jobProposalInputSchema.safeParse(input)
      if (!parsedInput.success) throw new Error('Job proposal details are invalid')

      const proposals = readJobProposals(storage)
      const proposal = proposals.find((item) => item.id === proposalId)
      if (!proposal) throw new Error('Job proposal not found')
      if (proposal.reviewState !== 'proposed') throw new Error('Only proposed jobs can be edited')

      const updated: JobProposal = { ...proposal, ...parsedInput.data }
      storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify(proposals.map((item) => item.id === proposalId ? updated : item)))
      return structuredClone(updated)
    },
    async acceptJobProposal(proposalId) {
      const proposals = readJobProposals(storage)
      const proposal = proposals.find((item) => item.id === proposalId)
      if (!proposal) throw new Error('Job proposal not found')
      if (proposal.reviewState !== 'proposed') throw new Error('Only proposed jobs can be accepted')
      const sourceConversation = readConversations(storage).find((item) => item.id === proposal.sourceConversationId)
      if (!sourceConversation) throw new Error('Source conversation not found')
      const customerLink = sourceConversation.customerLink
      if (customerLink.status !== 'linked') {
        throw new Error('Link this conversation to a customer before accepting the job')
      }
      const customerExists = readCustomers(storage).some((customer) => customer.id === customerLink.customerId)
      if (!customerExists) throw new Error('Customer not found')

      ensureJobForAcceptedProposal(proposal, storage)
      const accepted: JobProposal = { ...proposal, reviewState: 'accepted' }
      storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify(proposals.map((item) => item.id === proposalId ? accepted : item)))
      return structuredClone(accepted)
    },
    async dismissJobProposal(proposalId) {
      const proposals = readJobProposals(storage)
      const proposal = proposals.find((item) => item.id === proposalId)
      if (!proposal) throw new Error('Job proposal not found')
      if (proposal.reviewState !== 'proposed') throw new Error('Only proposed jobs can be dismissed')

      const dismissed: JobProposal = { ...proposal, reviewState: 'dismissed' }
      storage.setItem(JOB_PROPOSAL_STORAGE_KEY, JSON.stringify(proposals.map((item) => item.id === proposalId ? dismissed : item)))
      return structuredClone(dismissed)
    },
    async markConversationRead(conversationId) {
      const conversations = readConversations(storage)
      const conversation = conversations.find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')
      if (!conversation.unread) return
      conversation.unread = false
      storage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    },
    async saveDraft(conversationId, draft) {
      const conversations = readConversations(storage)
      const conversation = conversations.find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')
      conversation.replyDraft = draft
      storage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    },
    async simulateIncomingMessage() {
      const conversations = readConversations(storage)
      const sequence = conversations.reduce((largest, conversation) => {
        const match = /^simulated-incoming-(\d+)$/.exec(conversation.id)
        return Math.max(largest, match ? Number(match[1]) : 0)
      }, 0) + 1
      const example = simulatedIncomingExamples[(sequence - 1) % simulatedIncomingExamples.length]
      if (!example) throw new Error('No incoming message examples are configured')
      const id = `simulated-incoming-${sequence}`
      const incoming: Conversation = {
        ...example,
        id,
        lastMessageTime: 'Just now',
        unread: true,
        customerLink: { status: 'unlinked' },
        messages: [{ id: `${id}-message`, direction: 'inbound', body: example.preview, time: 'Just now' }],
      }
      storage.setItem(STORAGE_KEY, JSON.stringify([incoming, ...conversations]))
      return structuredClone(incoming)
    },
    async createCustomerFromConversation(conversationId, input) {
      const validInput = parseCustomerInput(input)

      const conversations = readConversations(storage)
      const conversation = conversations.find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')

      const customers = readCustomers(storage)
      const customer = makeCustomer(validInput, customers)
      conversation.customerLink = { status: 'linked', customerId: customer.id }
      storage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify([customer, ...customers]))
      storage.setItem(STORAGE_KEY, JSON.stringify(conversations))
      return structuredClone(customer)
    },
    async linkConversationToCustomer(conversationId, customerId) {
      const conversations = readConversations(storage)
      const conversation = conversations.find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')

      if (customerId === null) {
        conversation.customerLink = { status: 'unlinked' }
      } else {
        const customerExists = readCustomers(storage).some((customer) => customer.id === customerId)
        if (!customerExists) throw new Error('Customer not found')
        conversation.customerLink = { status: 'linked', customerId }
      }
      storage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    },
    async confirmSuggestedMatch(conversationId) {
      const conversations = readConversations(storage)
      const conversation = conversations.find((item) => item.id === conversationId)
      if (!conversation) throw new Error('Conversation not found')
      const link = conversation.customerLink
      if (link.status !== 'needs-review') throw new Error('Conversation has no suggested customer match')

      const customerExists = readCustomers(storage).some((customer) => customer.id === link.candidateCustomerId)
      if (!customerExists) throw new Error('Suggested customer not found')
      conversation.customerLink = { status: 'linked', customerId: link.candidateCustomerId }
      storage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    },
  }
}

export const inboxApi = createMockInboxApi()
