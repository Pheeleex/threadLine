import type { Customer, CustomerInput } from '../types'

export interface CustomerApi {
  listCustomers(): Promise<Customer[]>
  createCustomer(input: CustomerInput): Promise<Customer>
  updateCustomer(customerId: string, input: CustomerInput): Promise<Customer>
  createCustomerFromConversation(conversationId: string, input: CustomerInput): Promise<Customer>
  linkConversationToCustomer(conversationId: string, customerId: string | null): Promise<void>
  confirmSuggestedMatch(conversationId: string): Promise<void>
}
