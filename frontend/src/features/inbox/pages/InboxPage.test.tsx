import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { InboxApi } from '../api/inboxApi'
import { InboxPage } from './InboxPage'
import { createMockInboxApi } from '../services/mockInboxApi'

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  if (originalClipboardDescriptor) {
    Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor)
  } else {
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})

describe('InboxPage', () => {
  it('opens a conversation and shows its sample classification', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: /Zainab Bello/i }))

    expect(screen.getByRole('heading', { name: 'Zainab Bello' })).toBeInTheDocument()
    expect(within(screen.getByRole('complementary', { name: 'Sample classification' })).getByText('Fitting / appointment')).toBeInTheDocument()
    expect(screen.getByText('Normal priority')).toBeInTheDocument()
    expect(screen.getByText('Needs reply')).toBeInTheDocument()
    expect(screen.getByText('1 unread')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Conversation list' })).getAllByText('Unread', { exact: true })).toHaveLength(1)
    expect(screen.getByText('Private sample draft · not sent')).toBeInTheDocument()
    expect(screen.getByText('Draft only')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send reply' })).not.toBeInTheDocument()
  })

  it('searches message content and offers a way to clear an empty result', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    const search = await screen.findByRole('searchbox', { name: 'Search conversations' })
    await user.type(search, 'fabric')

    expect(screen.getByRole('button', { name: /Amara Okeke/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Zainab Bello/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chika Nwosu/i })).not.toBeInTheDocument()

    await user.clear(search)
    await user.type(search, 'nobody with this name')
    expect(screen.getByText('No matches found')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(screen.getByRole('button', { name: /Zainab Bello/i })).toBeInTheDocument()
  })

  it('filters by category and combines it with unread and search filters', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    const categoryFilter = await screen.findByRole('combobox', { name: 'Filter by category' })
    expect(screen.getByRole('button', { name: /Oyin Bello/ })).toBeInTheDocument()
    await user.click(categoryFilter)
    await user.click(screen.getByRole('option', { name: 'Incident report' }))
    expect(screen.getByRole('button', { name: /Oyin Bello/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Dara Okafor/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Unread 2' }))
    expect(screen.getByText('No matches found')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(categoryFilter).toHaveTextContent('All categories')

    const search = screen.getByRole('searchbox', { name: 'Search conversations' })
    await user.type(search, 'payment')
    expect(screen.getByRole('button', { name: /Dara Okafor/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Oyin Bello/ })).not.toBeInTheDocument()
  })

  it('filters unread conversations and marks a conversation read when opened', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    await screen.findByRole('button', { name: /Zainab Bello/i })
    expect(within(screen.getByRole('list', { name: 'Conversation list' })).getAllByText('Unread', { exact: true })).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Unread 2' }))
    expect(screen.getByRole('button', { name: /Amara Okeke/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zainab Bello/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chika Nwosu/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Zainab Bello/i }))
    expect(screen.getByRole('heading', { name: 'Zainab Bello' })).toBeInTheDocument()
    expect(screen.getByText('1 unread')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Zainab Bello/i })).not.toBeInTheDocument()
  })

  it('adds an incoming message as unread and marks it read when opened', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    await screen.findByRole('button', { name: /Zainab Bello/i })
    await user.click(screen.getByRole('button', { name: 'Simulate incoming message' }))

    const incomingRow = await screen.findByRole('button', { name: /Amina Yusuf/i })
    expect(await screen.findByText('New unread message from Amina Yusuf')).toBeInTheDocument()
    expect(incomingRow).toHaveAttribute('aria-pressed', 'false')
    expect(within(incomingRow).getByText('Unread', { exact: true })).toBeInTheDocument()
    expect(screen.getByText('3 unread')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Amara Okeke' })).toBeInTheDocument()

    await user.click(incomingRow)

    expect(screen.getByRole('heading', { name: 'Amina Yusuf' })).toBeInTheDocument()
    expect(screen.getByText('via Instagram')).toBeInTheDocument()
    expect(screen.getByText('2 unread')).toBeInTheDocument()
    expect(within(screen.getByRole('button', { name: /Amina Yusuf/i })).getByText('Read', { exact: true })).toBeInTheDocument()
  })

  it('lets the user review and correct an uncertain customer match', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    const linkCard = await screen.findByRole('region', { name: 'Conversation link' })
    expect(within(linkCard).getByText('Needs review')).toBeInTheDocument()
    expect(within(linkCard).getByText('Amara Okeke')).toBeInTheDocument()
    expect(within(linkCard).getByText(/Name match only/)).toBeInTheDocument()

    await user.click(within(linkCard).getByRole('button', { name: 'Review or correct' }))
    await user.click(within(linkCard).getByRole('combobox', { name: 'Choose customer' }))
    await user.click(screen.getByRole('option', { name: 'Chika Nwosu' }))
    await user.click(within(linkCard).getByRole('button', { name: 'Link customer' }))

    await waitFor(() => expect(within(linkCard).getByText('Linked')).toBeInTheDocument())
    expect(within(linkCard).getByText('Chika Nwosu')).toBeInTheDocument()
    expect(within(linkCard).queryByText('Needs review')).not.toBeInTheDocument()
  })

  it('saves a new customer from an unlinked conversation and links it', async () => {
    const user = userEvent.setup()
    const api = createMockInboxApi(window.localStorage)
    render(<MemoryRouter><InboxPage api={api} /></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: /Zainab Bello/i }))
    const linkCard = screen.getByRole('region', { name: 'Conversation link' })
    expect(within(linkCard).getByText('Not linked')).toBeInTheDocument()
    await user.click(within(linkCard).getByRole('button', { name: 'Save as new customer' }))
    expect(within(linkCard).getByRole('textbox', { name: 'Name' })).toHaveValue('Zainab Bello')
    fireEvent.change(within(linkCard).getByRole('textbox', { name: /Email/ }), { target: { value: 'zainab.bello@example.com' } })
    await user.click(within(linkCard).getByRole('button', { name: 'Save customer and link' }))

    await waitFor(() => expect(within(linkCard).getByText('Linked')).toBeInTheDocument())
    expect(within(linkCard).getByText('Zainab Bello')).toBeInTheDocument()
    expect((await api.listCustomers()).some((customer) => customer.email === 'zainab.bello@example.com')).toBe(true)
  })

  it('links an existing customer and lets the user change that link', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: /Zainab Bello/i }))
    const linkCard = screen.getByRole('region', { name: 'Conversation link' })
    await user.click(within(linkCard).getByRole('button', { name: 'Link existing' }))
    await user.click(within(linkCard).getByRole('combobox', { name: 'Choose customer' }))
    await user.click(screen.getByRole('option', { name: 'Amara Okeke' }))
    await user.click(within(linkCard).getByRole('button', { name: 'Link customer' }))

    await waitFor(() => expect(within(linkCard).getByText('Amara Okeke')).toBeInTheDocument())
    await user.click(within(linkCard).getByRole('button', { name: 'Change link' }))
    await user.click(within(linkCard).getByRole('combobox', { name: 'Choose customer' }))
    await user.click(screen.getByRole('option', { name: 'Chika Nwosu' }))
    await user.click(within(linkCard).getByRole('button', { name: 'Change link' }))

    await waitFor(() => expect(within(linkCard).getByText('Chika Nwosu')).toBeInTheDocument())
  })

  it('edits a proposal and uses the confirmed conversation customer for acceptance', async () => {
    const user = userEvent.setup()
    const api = createMockInboxApi(window.localStorage)
    render(<MemoryRouter><InboxPage api={api} /></MemoryRouter>)

    const proposalCard = await screen.findByRole('region', { name: 'Detected job' })
    expect(within(proposalCard).getByText('Proposed · needs review')).toBeInTheDocument()
    expect(within(proposalCard).getByText('Custom occasion dress')).toBeInTheDocument()
    expect(within(proposalCard).getByText('18 May')).toBeInTheDocument()
    expect(within(proposalCard).getByText('Needs review · Amara Okeke')).toBeInTheDocument()
    expect(within(proposalCard).getByRole('button', { name: 'Accept job' })).toBeDisabled()

    await user.click(within(proposalCard).getByRole('button', { name: 'Edit proposal' }))
    await user.clear(within(proposalCard).getByRole('textbox', { name: 'Garment or work type' }))
    await user.type(within(proposalCard).getByRole('textbox', { name: 'Garment or work type' }), 'Made-to-measure wedding dress')
    await user.clear(within(proposalCard).getByRole('textbox', { name: /Requested date/ }))
    await user.type(within(proposalCard).getByRole('textbox', { name: /Requested date/ }), '18 May 2027')
    await user.click(within(proposalCard).getByRole('combobox', { name: 'Job status' }))
    await user.click(screen.getByRole('option', { name: 'Ready to schedule' }))
    await user.click(within(proposalCard).getByRole('button', { name: 'Save proposal' }))

    await waitFor(() => expect(within(proposalCard).getByText('Made-to-measure wedding dress')).toBeInTheDocument())
    expect(within(proposalCard).getByText('18 May 2027')).toBeInTheDocument()
    expect(within(proposalCard).getByText('Ready to schedule')).toBeInTheDocument()
    expect(within(proposalCard).getByText('Needs review · Amara Okeke')).toBeInTheDocument()
    expect(within(proposalCard).queryByRole('combobox', { name: 'Customer profile' })).not.toBeInTheDocument()
    expect(within(proposalCard).getByRole('button', { name: 'Accept job' })).toBeDisabled()

    const linkCard = screen.getByRole('region', { name: 'Conversation link' })
    await user.click(within(linkCard).getByRole('button', { name: 'Review or correct' }))
    await user.click(within(linkCard).getByRole('combobox', { name: 'Choose customer' }))
    await user.click(screen.getByRole('option', { name: 'Chika Nwosu' }))
    await user.click(within(linkCard).getByRole('button', { name: 'Link customer' }))

    await waitFor(() => expect(within(proposalCard).getByText('Chika Nwosu')).toBeInTheDocument())
    expect(within(proposalCard).getByRole('button', { name: 'Accept job' })).toBeEnabled()

    await user.click(within(proposalCard).getByRole('button', { name: 'Accept job' }))
    await waitFor(() => expect(within(proposalCard).getByText('Accepted', { exact: true })).toBeInTheDocument())
    expect(within(proposalCard).getByText('This proposal is now accepted as a studio job.')).toBeInTheDocument()
    expect((await api.listJobProposals())[0]?.reviewState).toBe('accepted')
  })

  it('dismisses a detected job proposal without accepting it', async () => {
    const user = userEvent.setup()
    const api = createMockInboxApi(window.localStorage)
    render(<MemoryRouter><InboxPage api={api} /></MemoryRouter>)

    const proposalCard = await screen.findByRole('region', { name: 'Detected job' })
    await user.click(within(proposalCard).getByRole('button', { name: 'Dismiss' }))

    expect(within(proposalCard).getByText('Dismissed', { exact: true })).toBeInTheDocument()
    expect(within(proposalCard).getByText('This suggestion was dismissed and was not accepted as a job.')).toBeInTheDocument()
    expect(within(proposalCard).queryByRole('button', { name: 'Accept job' })).not.toBeInTheDocument()
    expect((await api.listJobProposals())[0]?.reviewState).toBe('dismissed')
  })

  it('shows the empty inbox state when there are no conversations', async () => {
    const emptyApi: InboxApi = {
      listConversations: async () => [],
      listCustomers: async () => [],
      createCustomer: async () => { throw new Error('No customer available') },
      updateCustomer: async () => { throw new Error('No customer available') },
      listJobs: async () => [],
      createJob: async () => { throw new Error('No customer available') },
      updateJob: async () => { throw new Error('No job available') },
      listJobProposals: async () => [],
      detectJobProposalFromConversation: async () => null,
      updateJobProposal: async () => { throw new Error('No proposal available') },
      acceptJobProposal: async () => { throw new Error('No proposal available') },
      dismissJobProposal: async () => { throw new Error('No proposal available') },
      markConversationRead: async () => undefined,
      saveDraft: async () => undefined,
      simulateIncomingMessage: async () => { throw new Error('No sample messages available') },
      createCustomerFromConversation: async () => { throw new Error('No conversation available') },
      linkConversationToCustomer: async () => undefined,
      confirmSuggestedMatch: async () => undefined,
    }
    render(<MemoryRouter><InboxPage api={emptyApi} /></MemoryRouter>)

    expect(await screen.findByText('No conversations yet')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your inbox is clear' })).toBeInTheDocument()
  })

  it('saves an edited reply draft in browser storage', async () => {
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    const draft = await screen.findByRole('textbox', { name: 'Edit suggested reply' })
    const updatedText = 'I will check our fitting calendar and follow up.'
    fireEvent.change(draft, { target: { value: updatedText } })

    await waitFor(() => expect(screen.getByText('Saved in this browser')).toBeInTheDocument())
    const savedConversations = await createMockInboxApi(window.localStorage).listConversations()
    expect(savedConversations.find((conversation) => conversation.id === 'amara-okeke')?.replyDraft).toBe(updatedText)
  })

  it('copies the current edited draft and confirms the copy', async () => {
    const user = userEvent.setup()
    let copiedText = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => { copiedText = text } },
    })
    render(<MemoryRouter><InboxPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

    const draft = await screen.findByRole('textbox', { name: 'Edit suggested reply' })
    const updatedText = 'Thanks Amina, I will follow up.'
    fireEvent.change(draft, { target: { value: updatedText } })
    await user.click(screen.getByRole('button', { name: 'Copy draft' }))

    expect(await screen.findByText('Copied to clipboard')).toBeInTheDocument()
    expect(copiedText).toBe(updatedText)
  })
})
