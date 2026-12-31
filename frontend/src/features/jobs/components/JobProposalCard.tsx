import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../../shared/components/ui/Button'
import { Select } from '../../../shared/components/ui/Select'
import type { Conversation } from '../../inbox/types'
import type { Customer } from '../../customers/types'
import { jobStatusSchema } from '../schemas/jobProposalSchema'
import type { JobProposal, JobProposalInput, JobStatus } from '../types'

const jobStatuses: JobStatus[] = jobStatusSchema.options

interface JobProposalCardProps {
  conversation: Conversation
  proposal: JobProposal | undefined
  customers: Customer[]
  onDetect: (conversationId: string) => Promise<JobProposal | null>
  onUpdate: (proposalId: string, input: JobProposalInput) => Promise<JobProposal>
  onAccept: (proposalId: string) => Promise<JobProposal>
  onDismiss: (proposalId: string) => Promise<JobProposal>
}

export function JobProposalCard({ conversation, proposal, customers, onDetect, onUpdate, onAccept, onDismiss }: JobProposalCardProps) {
  const [editing, setEditing] = useState(false)
  const [input, setInput] = useState<JobProposalInput>({
    workType: '',
    requestedDate: '',
    status: 'Awaiting details',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const customerLink = conversation.customerLink
  const linkedCustomer = customerLink.status === 'linked'
    ? customers.find((customer) => customer.id === customerLink.customerId)
    : undefined
  const suggestedCustomer = customerLink.status === 'needs-review'
    ? customers.find((customer) => customer.id === customerLink.candidateCustomerId)
    : undefined
  const customerSummary = customerLink.status === 'linked'
    ? linkedCustomer?.name ?? 'Linked profile unavailable'
    : customerLink.status === 'needs-review'
      ? `Needs review · ${suggestedCustomer?.name ?? conversation.customerName}`
      : `${conversation.customerName} · not saved as a customer`
  const canAccept = customerLink.status === 'linked' && Boolean(linkedCustomer)
  const customerLinkHint = customerLink.status === 'needs-review'
    ? 'Review or correct the customer match above before accepting.'
    : customerLink.status === 'unlinked'
      ? `Save or link ${conversation.customerName} above before accepting.`
      : 'Choose a saved customer in the conversation link above before accepting.'

  const startEditing = () => {
    if (!proposal) return
    setInput({
      workType: proposal.workType,
      requestedDate: proposal.requestedDate,
      status: proposal.status,
    })
    setEditing(true)
    setError('')
    setNotice('')
  }

  const handleDetect = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const detected = await onDetect(conversation.id)
      if (!detected) setNotice('No likely job details were found in these messages.')
    } catch {
      setError('Could not check this conversation. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!proposal) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await onUpdate(proposal.id, input)
      setEditing(false)
      setNotice('Proposal saved. It remains unaccepted until you accept it.')
    } catch {
      setError('Could not save this proposal. Check its details and try again.')
    } finally {
      setBusy(false)
    }
  }

  const runReviewAction = async (action: () => Promise<JobProposal>, failureMessage: string, successMessage: string) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(successMessage)
    } catch {
      setError(failureMessage)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="job-proposal-section" aria-labelledby="job-proposal-title">
      <div className="job-proposal-heading">
        <div>
          <p className="eyebrow">JOB SUGGESTION</p>
          <h3 id="job-proposal-title">Detected job</h3>
        </div>
      </div>

      {!proposal ? (
        <div className="job-proposal-empty">
          <p>No job proposal has been reviewed for this conversation.</p>
          <Button variant="compactPrimary" disabled={busy} onClick={() => void handleDetect()}>
            {busy ? 'Checking…' : 'Check for a job proposal'}
          </Button>
        </div>
      ) : editing && proposal.reviewState === 'proposed' ? (
        <form className="job-proposal-form" onSubmit={(event) => void handleSave(event)}>
          <label htmlFor="job-work-type">Garment or work type</label>
          <input id="job-work-type" required maxLength={120} value={input.workType} onChange={(event) => setInput((current) => ({ ...current, workType: event.target.value }))} />
          <label htmlFor="job-requested-date">Requested date <span>Optional</span></label>
          <input id="job-requested-date" value={input.requestedDate} placeholder="For example, 18 May" onChange={(event) => setInput((current) => ({ ...current, requestedDate: event.target.value }))} />
          <p className="job-proposal-form-note">Keep the date as written when the year is not confirmed.</p>
          <label htmlFor="job-status">Job status</label>
          <Select
            variant="compact"
            id="job-status"
            value={input.status}
            sortOptionsAlphabetically={false}
            options={jobStatuses.map((status) => ({ label: status, value: status }))}
            onChange={(event) => {
              const status = jobStatuses.find((item) => item === event.currentTarget.value)
              if (status) setInput((current) => ({ ...current, status }))
            }}
          />
          <div className="job-proposal-customer-context">
            <span>Customer from conversation</span>
            <strong>{customerSummary}</strong>
            <p>Manage this link in the Conversation link panel above.</p>
          </div>
          <div className="job-proposal-actions">
            <Button variant="compactSecondary" disabled={busy} onClick={() => { setEditing(false); setError('') }}>Cancel</Button>
            <Button variant="compactPrimary" type="submit" disabled={busy || !input.workType.trim()}>{busy ? 'Saving…' : 'Save proposal'}</Button>
          </div>
        </form>
      ) : (
        <div className="job-proposal-summary">
          <span className={`job-proposal-badge job-proposal-badge--${proposal.reviewState}`}>
            {proposal.reviewState === 'proposed' ? 'Proposed · needs review' : proposal.reviewState === 'accepted' ? 'Accepted' : 'Dismissed'}
          </span>
          <dl className="job-proposal-details">
            <div><dt>Garment / work type</dt><dd>{proposal.workType}</dd></div>
            <div><dt>Requested date</dt><dd>{proposal.requestedDate || 'Not provided'}</dd></div>
            <div><dt>Job status</dt><dd>{proposal.status}</dd></div>
            <div><dt>Customer from conversation</dt><dd>{customerSummary}</dd></div>
          </dl>
          <blockquote className="job-proposal-source"><span>From the conversation</span>{proposal.sourceExcerpt}</blockquote>
          {proposal.reviewState === 'proposed' && <p className="job-proposal-note">{proposal.reviewNote || 'Check unclear details with the customer before accepting.'}</p>}
          {proposal.reviewState === 'accepted' && <p className="job-proposal-note">This proposal is now accepted as a studio job.</p>}
          {proposal.reviewState === 'dismissed' && <p className="job-proposal-note">This suggestion was dismissed and was not accepted as a job.</p>}
          {proposal.reviewState === 'proposed' && (
            <div className="job-proposal-actions">
              <Button variant="compactSecondary" disabled={busy} onClick={startEditing}>Edit proposal</Button>
              <Button
                variant="compactPrimary"
                disabled={busy || !canAccept}
                title={!canAccept ? 'Link a saved customer to the conversation before accepting' : undefined}
                onClick={() => void runReviewAction(() => onAccept(proposal.id), 'Could not accept this proposal. Link a saved customer to its conversation first.', 'Job accepted and saved in this browser.')}
              >Accept job</Button>
              <Button variant="compactSecondary" disabled={busy} onClick={() => void runReviewAction(() => onDismiss(proposal.id), 'Could not dismiss this proposal. Please try again.', 'Proposal dismissed.')}>Dismiss</Button>
            </div>
          )}
          {proposal.reviewState === 'proposed' && !canAccept && <p className="job-proposal-action-hint">{customerLinkHint}</p>}
        </div>
      )}

      {notice && <p className="job-proposal-feedback" role="status">{notice}</p>}
      {error && <p className="customer-link-error" role="alert">{error}</p>}
    </section>
  )
}
