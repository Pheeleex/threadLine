import { MessageSquarePlus, Search } from 'lucide-react'
import { Select } from '../../../shared/components/ui/Select'
import { conversationCategoryValues, type Conversation, type ConversationCategory } from '../types'
import { ChannelMark } from './ChannelMark'

interface ConversationListProps {
  conversations: Conversation[]
  totalCount: number
  unreadCount: number
  selectedId: string | null
  searchQuery: string
  filter: 'all' | 'unread'
  categoryFilter: 'all' | ConversationCategory
  categoryCounts: { category: ConversationCategory; count: number }[]
  onSearchQueryChange: (query: string) => void
  onFilterChange: (filter: 'all' | 'unread') => void
  onCategoryFilterChange: (category: 'all' | ConversationCategory) => void
  onClearFilters: () => void
  onSelect: (id: string) => void
  onSimulateIncoming: () => void
  incomingNotice: string
  isSimulatingIncoming: boolean
}

export function ConversationList({
  conversations,
  totalCount,
  unreadCount,
  selectedId,
  searchQuery,
  filter,
  categoryFilter,
  categoryCounts,
  onSearchQueryChange,
  onFilterChange,
  onCategoryFilterChange,
  onClearFilters,
  onSelect,
  onSimulateIncoming,
  incomingNotice,
  isSimulatingIncoming,
}: ConversationListProps) {
  const filtersAreActive = searchQuery.trim().length > 0 || filter === 'unread' || categoryFilter !== 'all'
  return (
    <aside className="conversation-panel" aria-label="Conversations">
      <div className="conversation-panel__heading">
        <div>
          <p className="eyebrow">YOUR STUDIO</p>
          <h1>Conversations</h1>
          <p className="muted-copy">{totalCount} conversations · all channels</p>
        </div>
      </div>
      <button type="button" className="simulate-incoming-button" onClick={onSimulateIncoming} disabled={isSimulatingIncoming}>
        <MessageSquarePlus size={14} aria-hidden="true" />
        {isSimulatingIncoming ? 'Adding sample message…' : 'Simulate incoming message'}
      </button>
      {incomingNotice && <p className="simulate-incoming-notice" role="status">{incomingNotice}</p>}
      <label className="search-box">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          placeholder="Search name, message or channel"
          aria-label="Search conversations"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
        />
      </label>
      <div className="list-filter-row">
        <div className="list-filters" role="group" aria-label="Filter conversations">
          <button
            className={`filter-chip${filter === 'all' ? ' filter-chip--active' : ''}`}
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => onFilterChange('all')}
          >All <span>{totalCount}</span></button>
          <button
            className={`filter-chip${filter === 'unread' ? ' filter-chip--active' : ''}`}
            type="button"
            aria-pressed={filter === 'unread'}
            onClick={() => onFilterChange('unread')}
          >Unread <span>{unreadCount}</span></button>
        </div>
        <span className="unread-count" aria-live="polite">{unreadCount} unread</span>
      </div>
      <div className="category-filter-row">
        <label htmlFor="conversation-category-filter">Category</label>
        <Select
          variant="filter"
          id="conversation-category-filter"
          aria-label="Filter by category"
          value={categoryFilter}
          sortOptionsAlphabetically={false}
          options={[
            { label: 'All categories', value: 'all', count: totalCount },
            ...categoryCounts.map(({ category, count }) => ({ label: category, value: category, count })),
          ]}
          onChange={(event) => {
            const value = event.currentTarget.value
            onCategoryFilterChange(value === 'all' ? 'all' : conversationCategoryValues.find((category) => category === value) ?? 'all')
          }}
        />
      </div>
      <ul className="conversation-items" aria-label="Conversation list">
        {conversations.length > 0 ? conversations.map((conversation) => {
          const selected = conversation.id === selectedId
          const lastMessage = conversation.messages.at(-1)
          return (
            <li key={conversation.id} className="conversation-list-item">
              <button
                type="button"
                className={`conversation-item${selected ? ' conversation-item--selected' : ''}`}
                aria-pressed={selected}
                onClick={() => onSelect(conversation.id)}
              >
                <span className="avatar">{conversation.initials}<ChannelMark channel={conversation.channel} /></span>
                <span className="conversation-item__copy">
                  <span className="conversation-item__topline">
                    <span className={`conversation-item__name${conversation.unread ? ' conversation-item__name--unread' : ''}`}>{conversation.customerName}</span>
                    <span className="conversation-item__time">{conversation.lastMessageTime}</span>
                  </span>
                  <span className="conversation-item__category-line">
                    <span className="conversation-category-badge">{conversation.classification.category}</span>
                  </span>
                  <span className="conversation-item__bottomline">
                    <span className="conversation-item__preview">{lastMessage?.body ?? conversation.preview}</span>
                    <span className={`conversation-state conversation-state--${conversation.unread ? 'unread' : 'read'}`}>
                      {conversation.unread && <span className="unread-dot" aria-hidden="true" />}
                      {conversation.unread ? 'Unread' : 'Read'}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        }) : (
          <li className="conversation-empty" role="status">
            <span className="conversation-empty__icon"><Search size={17} /></span>
            <strong>{totalCount === 0 ? 'No conversations yet' : 'No matches found'}</strong>
            <span>{totalCount === 0 ? 'New messages will appear here.' : 'Try a different search or filter.'}</span>
            {filtersAreActive && <button type="button" className="clear-filters-button" onClick={onClearFilters}>Clear search and filters</button>}
          </li>
        )}
      </ul>
      <div className="inbox-note"><span className="status-dot" /> Sample conversations <span>Prototype data</span></div>
    </aside>
  )
}
