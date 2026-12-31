import type { Conversation } from '../types'
import type { CustomerApi } from '../../customers/api/customerApi'
import type { JobApi } from '../../jobs/api/jobApi'

/** The UI-facing inbox contract. A real server can implement this later. */
export interface InboxApi extends CustomerApi, JobApi {
  listConversations(): Promise<Conversation[]>
  markConversationRead(conversationId: string): Promise<void>
  saveDraft(conversationId: string, draft: string): Promise<void>
  simulateIncomingMessage(): Promise<Conversation>
}
