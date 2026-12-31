import { useCallback, useEffect, useMemo, useState } from 'react'
import { inboxApi } from '../services/mockInboxApi'
import type { InboxApi } from '../api/inboxApi'
import { conversationCategoryValues, type Conversation, type ConversationCategory } from '../types'
import type { Customer, CustomerInput } from '../../customers/types'
import type { JobProposal, JobProposalInput } from '../../jobs/types'

type ConversationFilter = 'all' | 'unread'
type CategoryFilter = 'all' | ConversationCategory

export function useInbox(api: InboxApi = inboxApi) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [jobProposals, setJobProposals] = useState<JobProposal[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<ConversationFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [incomingNotice, setIncomingNotice] = useState('')
  const [isSimulatingIncoming, setIsSimulatingIncoming] = useState(false)

  useEffect(() => {
    let active = true
    void Promise.all([api.listConversations(), api.listCustomers(), api.listJobProposals()]).then(([items, customerItems, proposals]) => {
      if (!active) return
      setConversations(items)
      setCustomers(customerItems)
      setJobProposals(proposals)
      setSelectedId(items[0]?.id ?? null)
      setStatus('ready')
    }).catch(() => {
      if (active) setStatus('error')
    })

    return () => { active = false }
  }, [api])

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedId) ?? null,
    [conversations, selectedId],
  )

  const visibleConversations = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase()
    return conversations.filter((conversation) => {
      if (filter === 'unread' && !conversation.unread) return false
      if (categoryFilter !== 'all' && conversation.classification.category !== categoryFilter) return false
      if (!query) return true

      const text = [
        conversation.customerName,
        conversation.channel,
        conversation.classification.category,
        conversation.preview,
        ...conversation.messages.map((message) => message.body),
      ].join(' ').toLocaleLowerCase()
      return text.includes(query)
    })
  }, [categoryFilter, conversations, filter, searchQuery])
  const categoryCounts = useMemo(
    () => conversationCategoryValues.map((category) => ({
      category,
      count: conversations.filter((conversation) => conversation.classification.category === category).length,
    })),
    [conversations],
  )
  const unreadCount = useMemo(
    () => conversations.filter((conversation) => conversation.unread).length,
    [conversations],
  )

  const selectConversation = useCallback((id: string) => {
    const selected = conversations.find((conversation) => conversation.id === id)
    if (!selected) return
    setSelectedId(id)
    setDraftStatus('idle')
    if (!selected.unread) return

    setConversations((current) => current.map((conversation) => conversation.id === id
      ? { ...conversation, unread: false }
      : conversation))
    void api.markConversationRead(id).catch(() => {
      setConversations((current) => current.map((conversation) => conversation.id === id
        ? { ...conversation, unread: true }
        : conversation))
    })
  }, [api, conversations])

  const updateDraft = useCallback(async (draft: string) => {
    if (!selectedConversation) return
    const conversationId = selectedConversation.id
    setConversations((current) => current.map((conversation) => conversation.id === conversationId
      ? { ...conversation, replyDraft: draft }
      : conversation))
    setDraftStatus('saving')
    try {
      await api.saveDraft(conversationId, draft)
      setDraftStatus('saved')
    } catch {
      setDraftStatus('error')
    }
  }, [api, selectedConversation])

  const clearFilters = useCallback(() => {
    setSearchQuery('')
    setFilter('all')
    setCategoryFilter('all')
  }, [])

  const simulateIncomingMessage = useCallback(async () => {
    setIsSimulatingIncoming(true)
    setIncomingNotice('')
    try {
      const incoming = await api.simulateIncomingMessage()
      setConversations((current) => [incoming, ...current.filter((conversation) => conversation.id !== incoming.id)])
      setSearchQuery('')
      setFilter('all')
      setIncomingNotice(`New unread message from ${incoming.customerName}`)
    } catch {
      setIncomingNotice('Could not add a sample message. Please try again.')
    } finally {
      setIsSimulatingIncoming(false)
    }
  }, [api])

  const createCustomerFromConversation = useCallback(async (conversationId: string, input: CustomerInput) => {
    const customer = await api.createCustomerFromConversation(conversationId, input)
    setCustomers((current) => [customer, ...current.filter((item) => item.id !== customer.id)])
    setConversations((current) => current.map((conversation) => conversation.id === conversationId
      ? { ...conversation, customerLink: { status: 'linked', customerId: customer.id } }
      : conversation))
    return customer
  }, [api])

  const linkConversationToCustomer = useCallback(async (conversationId: string, customerId: string | null) => {
    await api.linkConversationToCustomer(conversationId, customerId)
    setConversations((current) => current.map((conversation) => conversation.id === conversationId
      ? { ...conversation, customerLink: customerId === null ? { status: 'unlinked' } : { status: 'linked', customerId } }
      : conversation))
  }, [api])

  const confirmSuggestedMatch = useCallback(async (conversationId: string) => {
    await api.confirmSuggestedMatch(conversationId)
    setConversations((current) => current.map((conversation) => {
      if (conversation.id !== conversationId || conversation.customerLink.status !== 'needs-review') return conversation
      return { ...conversation, customerLink: { status: 'linked', customerId: conversation.customerLink.candidateCustomerId } }
    }))
  }, [api])

  const detectJobProposalFromConversation = useCallback(async (conversationId: string) => {
    const proposal = await api.detectJobProposalFromConversation(conversationId)
    if (!proposal) return null
    setJobProposals((current) => current.some((item) => item.sourceConversationId === conversationId)
      ? current.map((item) => item.sourceConversationId === conversationId ? proposal : item)
      : [proposal, ...current])
    return proposal
  }, [api])

  const updateJobProposal = useCallback(async (proposalId: string, input: JobProposalInput) => {
    const proposal = await api.updateJobProposal(proposalId, input)
    setJobProposals((current) => current.map((item) => item.id === proposalId ? proposal : item))
    return proposal
  }, [api])

  const acceptJobProposal = useCallback(async (proposalId: string) => {
    const proposal = await api.acceptJobProposal(proposalId)
    setJobProposals((current) => current.map((item) => item.id === proposalId ? proposal : item))
    return proposal
  }, [api])

  const dismissJobProposal = useCallback(async (proposalId: string) => {
    const proposal = await api.dismissJobProposal(proposalId)
    setJobProposals((current) => current.map((item) => item.id === proposalId ? proposal : item))
    return proposal
  }, [api])

  return {
    conversations,
    customers,
    jobProposals,
    visibleConversations,
    unreadCount,
    selectedConversation,
    selectConversation,
    updateDraft,
    status,
    draftStatus,
    searchQuery,
    setSearchQuery,
    filter,
    setFilter,
    categoryFilter,
    setCategoryFilter,
    categoryCounts,
    clearFilters,
    simulateIncomingMessage,
    incomingNotice,
    isSimulatingIncoming,
    createCustomerFromConversation,
    linkConversationToCustomer,
    confirmSuggestedMatch,
    detectJobProposalFromConversation,
    updateJobProposal,
    acceptJobProposal,
    dismissJobProposal,
  }
}
