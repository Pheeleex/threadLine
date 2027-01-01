import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../../shared/components/ui/Button'
import { DatePicker } from '../../../shared/components/ui/DatePicker'
import { Select } from '../../../shared/components/ui/Select'
import type { Customer } from '../../customers/types'
import { jobStatusSchema } from '../schemas/jobProposalSchema'
import type { JobInput, JobStatus } from '../types'

interface JobFormProps {
  customers: Customer[]
  initialValue?: JobInput
  sourceDateText?: string
  onSave: (input: JobInput) => Promise<void>
  onCancel: () => void
}

const jobStatuses: JobStatus[] = jobStatusSchema.options

export function JobForm({ customers, initialValue, sourceDateText = '', onSave, onCancel }: JobFormProps) {
  const [input, setInput] = useState<JobInput>(initialValue ?? {
    workType: '',
    requestedDate: '',
    status: 'Awaiting details',
    customerId: '',
    notes: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSave(input)
    } catch {
      setError('Could not save this job. Check its details and customer, then try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="record-form" onSubmit={(event) => void submit(event)} aria-labelledby="job-form-title">
      <h2 id="job-form-title">{initialValue ? 'Edit job' : 'New job'}</h2>
      <label htmlFor="job-work-type">Job type</label>
      <input id="job-work-type" required maxLength={120} value={input.workType} onChange={(event) => setInput((current) => ({ ...current, workType: event.target.value }))} />
      <label htmlFor="job-customer">Customer</label>
      <Select
        variant="regular"
        id="job-customer"
        required
        value={input.customerId}
        options={[
          { label: 'Choose a customer', value: '' },
          ...customers.map((customer) => ({ label: customer.name, value: customer.id })),
        ]}
        onChange={(event) => setInput((current) => ({ ...current, customerId: event.currentTarget.value }))}
      />
      {customers.length === 0 && <p className="record-form__hint">Create a customer profile before adding a job.</p>}
      <label htmlFor="job-requested-date">Requested date</label>
      <DatePicker
        id="job-requested-date"
        value={input.requestedDate}
        onChange={(requestedDate) => setInput((current) => ({ ...current, requestedDate }))}
        clearLabel="Clear requested date"
      />
      {sourceDateText && !input.requestedDate && <p className="record-form__hint">The conversation mentioned “{sourceDateText}”. Choose a calendar date if it has been confirmed.</p>}
      <label htmlFor="job-status">Status</label>
      <Select
        variant="regular"
        id="job-status"
        value={input.status}
        sortOptionsAlphabetically={false}
        options={jobStatuses.map((status) => ({ label: status, value: status }))}
        onChange={(event) => {
          const status = jobStatuses.find((item) => item === event.currentTarget.value)
          if (status) setInput((current) => ({ ...current, status }))
        }}
      />
      <label htmlFor="job-notes">Job notes</label>
      <textarea id="job-notes" rows={3} maxLength={1000} value={input.notes} onChange={(event) => setInput((current) => ({ ...current, notes: event.target.value }))} />
      {error && <p className="record-form__error" role="alert">{error}</p>}
      <div className="record-form__actions">
        <Button variant="compactSecondary" disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button variant="compactPrimary" type="submit" disabled={busy || !input.workType.trim() || !input.customerId}>{busy ? 'Saving…' : 'Save job'}</Button>
      </div>
    </form>
  )
}
