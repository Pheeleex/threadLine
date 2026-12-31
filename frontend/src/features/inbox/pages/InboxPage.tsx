import { useState } from 'react'
import { MessageSquareText } from 'lucide-react'
import { useInbox } from '../hooks/useInbox'
import type { InboxApi } from '../api/inboxApi'
import { inboxApi } from '../services/mockInboxApi'
import { ConversationList } from '../components/ConversationList'
import { MessageThread } from '../components/MessageThread'
import { ClassificationCard } from '../components/ClassificationCard'
import { CustomerLinkCard } from '../../customers/components/CustomerLinkCard'
import { JobProposalCard } from '../../jobs/components/JobProposalCard'

export function InboxPage({ api = inboxApi }: { api?: InboxApi }) {
  const inbox = useInbox(api)
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false)

  if (inbox.status === 'loading') return <div className="page-state" role="status">Loading conversations…</div>
  if (inbox.status === 'error') return <div className="page-state page-state--error" role="alert">Your sample inbox could not be opened. Refresh to try again.</div>

  const handleSelect = (id: string) => {
    inbox.selectConversation(id)
    setMobileThreadOpen(true)
  }

  return (
    <div className={`inbox-workspace${mobileThreadOpen ? ' inbox-workspace--mobile-thread' : ''}`}>
      <ConversationList
        conversations={inbox.visibleConversations}
        totalCount={inbox.conversations.length}
        unreadCount={inbox.unreadCount}
        selectedId={inbox.selectedConversation?.id ?? null}
        searchQuery={inbox.searchQuery}
        filter={inbox.filter}
        categoryFilter={inbox.categoryFilter}
        categoryCounts={inbox.categoryCounts}
        onSearchQueryChange={inbox.setSearchQuery}
        onFilterChange={inbox.setFilter}
        onCategoryFilterChange={inbox.setCategoryFilter}
        onClearFilters={inbox.clearFilters}
        onSelect={handleSelect}
        onSimulateIncoming={() => void inbox.simulateIncomingMessage()}
        incomingNotice={inbox.incomingNotice}
        isSimulatingIncoming={inbox.isSimulatingIncoming}
      />
      {inbox.selectedConversation ? (
        <>
          <MessageThread conversation={inbox.selectedConversation} draftStatus={inbox.draftStatus} onDraftChange={(draft) => void inbox.updateDraft(draft)} onBack={() => setMobileThreadOpen(false)} />
          <ClassificationCard classification={inbox.selectedConversation.classification}>
            <CustomerLinkCard
              key={`${inbox.selectedConversation.id}-customer-link`}
              conversation={inbox.selectedConversation}
              customers={inbox.customers}
              onCreateCustomer={inbox.createCustomerFromConversation}
              onLinkCustomer={inbox.linkConversationToCustomer}
              onConfirmMatch={inbox.confirmSuggestedMatch}
            />
            <div className="insight-divider" />
            <JobProposalCard
              key={`${inbox.selectedConversation.id}-job-proposal`}
              conversation={inbox.selectedConversation}
              proposal={inbox.jobProposals.find((proposal) => proposal.sourceConversationId === inbox.selectedConversation?.id)}
              customers={inbox.customers}
              onDetect={inbox.detectJobProposalFromConversation}
              onUpdate={inbox.updateJobProposal}
              onAccept={inbox.acceptJobProposal}
              onDismiss={inbox.dismissJobProposal}
            />
          </ClassificationCard>
        </>
      ) : (
        <div className="thread-empty"><MessageSquareText size={25} /><h2>Your inbox is clear</h2><p>When a customer starts a conversation, it will show up here.</p></div>
      )}
    </div>
  )
}
