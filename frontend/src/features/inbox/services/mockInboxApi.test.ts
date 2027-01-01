import { afterEach, expect, it } from 'vitest'
import { createMockInboxApi } from './mockInboxApi'
import { conversationListSchema } from '../schemas/conversationSchema'

afterEach(() => {
  window.localStorage.clear()
})

it('restores sample conversations when persisted data does not match the domain schema', async () => {
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify([
    { id: 'stale-conversation', messages: [], replyDraft: 42 },
  ]))

  const conversations = await createMockInboxApi(window.localStorage).listConversations()

  expect(conversations.map((conversation) => conversation.id)).toEqual([
    'amara-okeke',
    'zainab-bello',
    'chika-nwosu',
    'oyin-bello-incident',
    'dara-okafor-payment',
    'nneka-eze-other',
  ])
  const saved = window.localStorage.getItem('threadline.inbox.v1')
  expect(saved).not.toBeNull()
  const persisted: unknown = JSON.parse(saved ?? 'null')
  expect(conversationListSchema.safeParse(persisted).success).toBe(true)
})

it('migrates the previous fitting category to the expanded category set', async () => {
  const original = await createMockInboxApi(window.localStorage).listConversations()
  const saved = original.map((conversation) => conversation.id === 'zainab-bello'
    ? { ...conversation, classification: { ...conversation.classification, category: 'Fitting request' } }
    : conversation)
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify(saved))

  const restored = await createMockInboxApi(window.localStorage).listConversations()

  expect(restored.find((conversation) => conversation.id === 'zainab-bello')?.classification.category).toBe('Fitting / appointment')
})

it('adds new sample categories to an older saved inbox while preserving saved conversations', async () => {
  const original = await createMockInboxApi(window.localStorage).listConversations()
  const saved = original
    .filter((conversation) => !['oyin-bello-incident', 'dara-okafor-payment', 'nneka-eze-other'].includes(conversation.id))
    .map((conversation) => conversation.id === 'amara-okeke' ? { ...conversation, unread: false } : conversation)
  saved.push({
    ...original[0],
    id: 'saved-simulated-message',
    customerName: 'Amina Yusuf',
    unread: true,
  })
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify(saved))

  const restored = await createMockInboxApi(window.localStorage).listConversations()

  expect(restored.map((conversation) => conversation.id)).toEqual([
    'amara-okeke',
    'zainab-bello',
    'chika-nwosu',
    'saved-simulated-message',
    'oyin-bello-incident',
    'dara-okafor-payment',
    'nneka-eze-other',
  ])
  expect(restored.find((conversation) => conversation.id === 'amara-okeke')?.unread).toBe(false)
  expect(restored.find((conversation) => conversation.id === 'saved-simulated-message')?.unread).toBe(true)
  expect(restored.map((conversation) => conversation.classification.category)).toContain('Incident report')
  expect(restored.map((conversation) => conversation.classification.category)).toContain('Payment / invoice')
  expect(restored.map((conversation) => conversation.classification.category)).toContain('Other')
})

it('keeps a deliberately empty inbox empty during sample-data migration', async () => {
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify([]))

  const restored = await createMockInboxApi(window.localStorage).listConversations()

  expect(restored).toEqual([])
})

it('uses the sample draft when an older saved conversation has no draft field', async () => {
  const api = createMockInboxApi(window.localStorage)
  const original = await api.listConversations()
  const originalDraft = original.find((conversation) => conversation.id === 'amara-okeke')?.replyDraft
  const withoutAmaraDraft = original.map(({ replyDraft, ...conversation }) => conversation.id === 'amara-okeke'
    ? conversation
    : { ...conversation, replyDraft })
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify(withoutAmaraDraft))

  const restored = await api.listConversations()

  expect(restored).toHaveLength(original.length)
  expect(restored.find((conversation) => conversation.id === 'amara-okeke')?.replyDraft).toBe(originalDraft)
})

it('replaces a stale non-text draft without dropping the saved conversation state', async () => {
  const api = createMockInboxApi(window.localStorage)
  const original = await api.listConversations()
  const originalDraft = original.find((conversation) => conversation.id === 'amara-okeke')?.replyDraft
  const withStaleAmaraDraft = original.map((conversation) => conversation.id === 'amara-okeke'
    ? { ...conversation, unread: false, replyDraft: 42 }
    : conversation)
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify(withStaleAmaraDraft))

  const restored = await api.listConversations()
  const amara = restored.find((conversation) => conversation.id === 'amara-okeke')

  expect(amara?.unread).toBe(false)
  expect(amara?.replyDraft).toBe(originalDraft)
  expect(restored).toHaveLength(original.length)
})

it('restores sample customer links when an older saved conversation has no link field', async () => {
  const api = createMockInboxApi(window.localStorage)
  const original = await api.listConversations()
  const legacyConversations = original.map(({ customerLink, ...conversation }) => conversation.id === 'amara-okeke'
    ? conversation
    : { ...conversation, customerLink })
  window.localStorage.setItem('threadline.inbox.v1', JSON.stringify(legacyConversations))

  const restored = await api.listConversations()

  expect(restored.find((conversation) => conversation.id === 'amara-okeke')?.customerLink).toEqual({
    status: 'needs-review',
    candidateCustomerId: 'customer-amara-okeke',
  })
  expect(restored.find((conversation) => conversation.id === 'chika-nwosu')?.customerLink).toEqual({
    status: 'linked',
    customerId: 'customer-chika-nwosu',
  })
})

it('creates a customer from a conversation and persists the profile and link after reload', async () => {
  const api = createMockInboxApi(window.localStorage)
  const customer = await api.createCustomerFromConversation('zainab-bello', {
    name: 'Zainab Bello',
    email: 'zainab.bello@example.com',
    phone: '+234 800 000 0102',
    notes: 'Fitting requested',
  })

  const refreshedApi = createMockInboxApi(window.localStorage)
  const customers = await refreshedApi.listCustomers()
  const conversations = await refreshedApi.listConversations()

  expect(customers.find((item) => item.id === customer.id)).toEqual(customer)
  expect(conversations.find((item) => item.id === 'zainab-bello')?.customerLink).toEqual({
    status: 'linked',
    customerId: customer.id,
  })
})

it('creates and updates a customer without a conversation, and rejects invalid details', async () => {
  const api = createMockInboxApi(window.localStorage)
  const customer = await api.createCustomer({
    name: 'Mina Bello',
    email: 'mina@example.com',
    phone: '+234 800 111 2233',
    notes: 'Prefers email',
  })
  await expect(api.createCustomer({ name: 'Invalid Email', email: 'mina-at-example.com', phone: '', notes: '' })).rejects.toThrow('Customer details are invalid')
  await api.updateCustomer(customer.id, { name: 'Mina Bello-Smith', email: '', phone: '+234 800 111 2233', notes: 'Updated profile' })

  const refreshed = await createMockInboxApi(window.localStorage).listCustomers()
  expect(refreshed.find((item) => item.id === customer.id)).toMatchObject({
    name: 'Mina Bello-Smith',
    email: '',
    phone: '+234 800 111 2233',
    notes: 'Updated profile',
  })
  expect(refreshed.some((item) => item.name === 'Invalid Email')).toBe(false)
})

it('creates and updates a job linked to a saved customer and persists after reload', async () => {
  const api = createMockInboxApi(window.localStorage)
  const created = await api.createJob({
    workType: 'Linen two-piece set',
    requestedDate: '2027-04-12',
    status: 'Ready to schedule',
    customerId: 'customer-amara-okeke',
    notes: 'Natural linen, relaxed fit',
  })
  await api.updateJob(created.id, {
    workType: 'Linen occasion set',
    requestedDate: '2027-04-18',
    status: 'In progress',
    customerId: 'customer-sade-abiola',
    notes: 'Switched to the darker swatch',
  })

  const refreshed = await createMockInboxApi(window.localStorage).listJobs()
  expect(refreshed).toHaveLength(1)
  expect(refreshed[0]).toMatchObject({
    id: created.id,
    workType: 'Linen occasion set',
    requestedDate: '2027-04-18',
    status: 'In progress',
    customerId: 'customer-sade-abiola',
    notes: 'Switched to the darker swatch',
    sourceConversationId: null,
    requesterName: 'Amara Okeke',
    sourceChannel: null,
    requestedAt: expect.any(String),
    createdAt: expect.any(String),
    createdBy: 'Studio Ade',
    ownerName: null,
    internalTargetDate: null,
  })
})

it('migrates older job records without inventing missing dates or ownership', async () => {
  const legacyJob = {
    id: 'job-legacy-blouse',
    workType: 'Custom blouse',
    requestedDate: '2027-04-12',
    requestedDateText: '',
    status: 'Awaiting details',
    customerId: 'customer-amara-okeke',
    notes: '',
    sourceConversationId: null,
  }
  window.localStorage.setItem('threadline.jobs.v1', JSON.stringify([legacyJob]))

  const jobs = await createMockInboxApi(window.localStorage).listJobs()
  const saved = JSON.parse(window.localStorage.getItem('threadline.jobs.v1') ?? '[]') as Array<Record<string, unknown>>

  expect(jobs[0]).toMatchObject({
    id: 'job-legacy-blouse',
    requestedDate: '2027-04-12',
    requesterName: null,
    sourceChannel: null,
    requestedAt: null,
    createdAt: null,
    createdBy: null,
    ownerName: null,
    internalTargetDate: null,
  })
  expect(saved[0]).toMatchObject({ requestedAt: null, internalTargetDate: null })
})

it('rejects missing job fields, invalid dates, and unknown customer links', async () => {
  const api = createMockInboxApi(window.localStorage)
  const validJob = {
    workType: 'Custom blouse',
    requestedDate: '',
    status: 'Awaiting details' as const,
    customerId: 'customer-amara-okeke',
    notes: '',
  }

  await expect(api.createJob({ ...validJob, workType: '  ' })).rejects.toThrow('Job details are invalid')
  await expect(api.createJob({ ...validJob, requestedDate: '2027-02-30' })).rejects.toThrow('Job details are invalid')
  await expect(api.createJob({ ...validJob, customerId: 'missing-customer' })).rejects.toThrow('Choose a saved customer')
  expect(await api.listJobs()).toEqual([])
})

it('changes an existing conversation link and confirms an uncertain match', async () => {
  const api = createMockInboxApi(window.localStorage)
  const initial = await api.listConversations()
  expect(initial.find((conversation) => conversation.id === 'amara-okeke')?.customerLink.status).toBe('needs-review')

  await api.linkConversationToCustomer('zainab-bello', 'customer-amara-okeke')
  await api.linkConversationToCustomer('zainab-bello', 'customer-chika-nwosu')
  await api.confirmSuggestedMatch('amara-okeke')

  const refreshed = await createMockInboxApi(window.localStorage).listConversations()
  expect(refreshed.find((conversation) => conversation.id === 'zainab-bello')?.customerLink).toEqual({
    status: 'linked',
    customerId: 'customer-chika-nwosu',
  })
  expect(refreshed.find((conversation) => conversation.id === 'amara-okeke')?.customerLink).toEqual({
    status: 'linked',
    customerId: 'customer-amara-okeke',
  })
})

it('detects a job proposal once per source conversation', async () => {
  window.localStorage.setItem('threadline.job-proposals.v1', JSON.stringify([]))
  const api = createMockInboxApi(window.localStorage)

  const first = await api.detectJobProposalFromConversation('amara-okeke')
  const repeated = await api.detectJobProposalFromConversation('amara-okeke')

  expect(first?.workType).toBe('Custom occasion dress')
  expect(repeated?.id).toBe(first?.id)
  expect((await api.listJobProposals()).filter((proposal) => proposal.sourceConversationId === 'amara-okeke')).toHaveLength(1)
})

it('edits proposal details while its customer association follows the source conversation', async () => {
  const api = createMockInboxApi(window.localStorage)
  const proposal = (await api.listJobProposals())[0]
  expect(proposal).toBeDefined()
  if (!proposal) throw new Error('Expected the sample job proposal')

  await api.updateJobProposal(proposal.id, {
    workType: 'Made-to-measure wedding dress',
    requestedDate: '18 May 2027',
    status: 'Ready to schedule',
  })
  await api.linkConversationToCustomer(proposal.sourceConversationId, 'customer-chika-nwosu')

  const refreshedApi = createMockInboxApi(window.localStorage)
  const refreshed = await refreshedApi.listJobProposals()
  const conversations = await refreshedApi.listConversations()
  expect(refreshed.find((item) => item.id === proposal.id)).toMatchObject({
    workType: 'Made-to-measure wedding dress',
    requestedDate: '18 May 2027',
    status: 'Ready to schedule',
    reviewState: 'proposed',
  })
  expect(refreshed.find((item) => item.id === proposal.id)).not.toHaveProperty('customerId')
  expect(conversations.find((item) => item.id === proposal.sourceConversationId)?.customerLink).toEqual({
    status: 'linked',
    customerId: 'customer-chika-nwosu',
  })
})

it('accepts a proposal only after it is linked to a saved customer', async () => {
  const api = createMockInboxApi(window.localStorage)
  const proposal = (await api.listJobProposals())[0]
  expect(proposal).toBeDefined()
  if (!proposal) throw new Error('Expected the sample job proposal')

  await expect(api.acceptJobProposal(proposal.id)).rejects.toThrow('Link this conversation')
  await api.confirmSuggestedMatch(proposal.sourceConversationId)

  const accepted = await api.acceptJobProposal(proposal.id)
  const refreshedApi = createMockInboxApi(window.localStorage)
  const refreshed = await refreshedApi.listJobProposals()
  const conversations = await refreshedApi.listConversations()
  const jobs = await refreshedApi.listJobs()
  expect(accepted).toMatchObject({ reviewState: 'accepted' })
  expect(accepted).not.toHaveProperty('customerId')
  expect(refreshed.find((item) => item.id === proposal.id)?.reviewState).toBe('accepted')
  expect(conversations.find((item) => item.id === proposal.sourceConversationId)?.customerLink).toEqual({
    status: 'linked',
    customerId: 'customer-amara-okeke',
  })
  expect(jobs).toHaveLength(1)
  expect(jobs[0]).toMatchObject({
    workType: proposal.workType,
    requestedDate: '',
    requestedDateText: '18 May',
    customerId: 'customer-amara-okeke',
    sourceConversationId: proposal.sourceConversationId,
    requesterName: 'Amara Okeke',
    sourceChannel: 'whatsapp',
    requestedAt: null,
    createdAt: expect.any(String),
    createdBy: 'Studio Ade',
    ownerName: null,
    internalTargetDate: null,
  })
})

it('reconciles accepted proposals into jobs after an interrupted or older save', async () => {
  const api = createMockInboxApi(window.localStorage)
  const proposal = (await api.listJobProposals())[0]
  expect(proposal).toBeDefined()
  if (!proposal) throw new Error('Expected the sample job proposal')
  await api.confirmSuggestedMatch(proposal.sourceConversationId)
  await api.acceptJobProposal(proposal.id)
  window.localStorage.removeItem('threadline.jobs.v1')

  const jobs = await createMockInboxApi(window.localStorage).listJobs()

  expect(jobs).toHaveLength(1)
  expect(jobs[0]?.sourceConversationId).toBe(proposal.sourceConversationId)
  expect((await createMockInboxApi(window.localStorage).listJobs())).toHaveLength(1)
})

it('dismisses a proposal and does not recreate it when detection runs again', async () => {
  const api = createMockInboxApi(window.localStorage)
  const proposal = (await api.listJobProposals())[0]
  expect(proposal).toBeDefined()
  if (!proposal) throw new Error('Expected the sample job proposal')

  const dismissed = await api.dismissJobProposal(proposal.id)
  const detectedAgain = await api.detectJobProposalFromConversation(proposal.sourceConversationId)
  const refreshed = await createMockInboxApi(window.localStorage).listJobProposals()

  expect(dismissed.reviewState).toBe('dismissed')
  expect(detectedAgain?.reviewState).toBe('dismissed')
  expect(refreshed.filter((item) => item.sourceConversationId === proposal.sourceConversationId)).toHaveLength(1)
})

it('rejects draft updates for conversations that are not in the inbox', async () => {
  const api = createMockInboxApi(window.localStorage)

  await expect(api.saveDraft('missing-conversation', 'A sample reply')).rejects.toThrow()
})
