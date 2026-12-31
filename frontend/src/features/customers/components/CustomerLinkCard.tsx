import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../../shared/components/ui/Button'
import { Select } from '../../../shared/components/ui/Select'
import { CustomerForm } from './CustomerForm'
import type { Conversation } from '../../inbox/types'
import type { Customer, CustomerInput } from '../types'

interface CustomerLinkCardProps {
  conversation: Conversation
  customers: Customer[]
  onCreateCustomer: (conversationId: string, input: CustomerInput) => Promise<Customer>
  onLinkCustomer: (conversationId: string, customerId: string | null) => Promise<void>
  onConfirmMatch: (conversationId: string) => Promise<void>
}

type CardMode = 'summary' | 'create' | 'link'

export function CustomerLinkCard({ conversation, customers, onCreateCustomer, onLinkCustomer, onConfirmMatch }: CustomerLinkCardProps) {
  const [mode, setMode] = useState<CardMode>('summary')
  const [selectedCustomerId, setSelectedCustomerId] = useState(() => {
    if (conversation.customerLink.status === 'linked') return conversation.customerLink.customerId
    if (conversation.customerLink.status === 'needs-review') return conversation.customerLink.candidateCustomerId
    return ''
  })
  const [customerInput, setCustomerInput] = useState<CustomerInput>({
    name: conversation.customerName,
    email: '',
    phone: '',
    notes: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const link = conversation.customerLink

  const linkedCustomer = link.status === 'linked'
    ? customers.find((customer) => customer.id === link.customerId)
    : undefined
  const suggestedCustomer = link.status === 'needs-review'
    ? customers.find((customer) => customer.id === link.candidateCustomerId)
    : undefined

  const runAction = async (action: () => Promise<void>, failureMessage: string, successMessage: string) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setMode('summary')
      setNotice(successMessage)
    } catch {
      setError(failureMessage)
    } finally {
      setBusy(false)
    }
  }

  const handleCreateCustomer = async (input: CustomerInput) => {
    await onCreateCustomer(conversation.id, input)
    setMode('summary')
    setNotice('Customer saved and linked.')
  }

  const handleLinkCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedCustomerId) return
    await runAction(
      () => onLinkCustomer(conversation.id, selectedCustomerId),
      'Could not update this link. Please try again.',
      link.status === 'linked' ? 'Customer link updated.' : 'Customer linked.',
    )
  }

  return (
    <section className="customer-link-section" aria-labelledby="customer-link-title">
      <div className="customer-link-heading">
        <div>
          <p className="eyebrow">CUSTOMER RECORD</p>
          <h3 id="customer-link-title">Conversation link</h3>
        </div>
      </div>

      {mode === 'summary' && (
        <div className="customer-link-summary">
          {link.status === 'linked' ? (
            linkedCustomer ? (
              <>
                <span className="customer-link-badge customer-link-badge--linked">Linked</span>
                <strong className="customer-link-name">{linkedCustomer.name}</strong>
                <div className="customer-link-details">
                  {linkedCustomer.email && <span>{linkedCustomer.email}</span>}
                  {linkedCustomer.phone && <span>{linkedCustomer.phone}</span>}
                </div>
                <Button variant="compactPrimary" disabled={busy} onClick={() => { setSelectedCustomerId(linkedCustomer.id); setMode('link'); setError(''); setNotice('') }}>Change link</Button>
              </>
            ) : (
              <>
                <span className="customer-link-badge customer-link-badge--review">Link needs attention</span>
                <p className="customer-link-explanation">This customer record is missing. Choose another profile.</p>
                <Button variant="compactPrimary" disabled={busy} onClick={() => { setSelectedCustomerId(''); setMode('link'); setNotice('') }}>Choose customer</Button>
              </>
            )
          ) : link.status === 'needs-review' ? (
            <>
              <span className="customer-link-badge customer-link-badge--review">Needs review</span>
              <strong className="customer-link-name">{suggestedCustomer?.name ?? 'Suggested customer unavailable'}</strong>
              <p className="customer-link-explanation">Name match only. Check the customer details before confirming.</p>
              <div className="customer-link-actions">
                {suggestedCustomer && <Button variant="compactPrimary" disabled={busy} onClick={() => void runAction(() => onConfirmMatch(conversation.id), 'Could not confirm this match. Please try again.', 'Customer match confirmed.')}>{busy ? 'Saving…' : 'Confirm match'}</Button>}
                <Button variant="compactSecondary" disabled={busy} onClick={() => { setSelectedCustomerId(suggestedCustomer?.id ?? ''); setMode('link'); setError(''); setNotice('') }}>Review or correct</Button>
              </div>
            </>
          ) : (
            <>
              <span className="customer-link-badge customer-link-badge--unlinked">Not linked</span>
              <p className="customer-link-explanation">Save this contact as a customer or link an existing profile.</p>
              <div className="customer-link-actions">
                <Button variant="compactPrimary" disabled={busy} onClick={() => { setMode('create'); setError(''); setNotice('') }}>Save as new customer</Button>
                <Button variant="compactSecondary" disabled={busy} onClick={() => { setSelectedCustomerId(''); setMode('link'); setError(''); setNotice('') }}>Link existing</Button>
              </div>
            </>
          )}
        </div>
      )}

      {mode === 'create' && (
        <CustomerForm
          variant="compact"
          title={null}
          initialValue={customerInput}
          saveLabel="Save customer and link"
          onChange={setCustomerInput}
          onSave={handleCreateCustomer}
          onCancel={() => { setMode('summary'); setError('') }}
        />
      )}

      {mode === 'link' && (
        <form className="customer-link-form" onSubmit={(event) => void handleLinkCustomer(event)}>
          <label htmlFor="existing-customer">Choose customer</label>
          <Select
            variant="compact"
            id="existing-customer"
            required
            value={selectedCustomerId}
            options={[
              { label: 'Select a customer', value: '' },
              ...customers.map((customer) => ({ label: customer.name, value: customer.id })),
            ]}
            onChange={(event) => setSelectedCustomerId(event.currentTarget.value)}
          />
          {customers.length === 0 && <p className="customer-link-explanation">There are no saved customers yet.</p>}
          <div className="customer-link-actions">
            <Button variant="compactSecondary" disabled={busy} onClick={() => { setMode('summary'); setError('') }}>Cancel</Button>
            <Button variant="compactPrimary" type="submit" disabled={busy || !selectedCustomerId}>{busy ? 'Saving…' : link.status === 'linked' ? 'Change link' : 'Link customer'}</Button>
          </div>
        </form>
      )}

      {error && <p className="customer-link-error" role="alert">{error}</p>}
      {notice && <p className="job-proposal-feedback" role="status">{notice}</p>}
    </section>
  )
}
