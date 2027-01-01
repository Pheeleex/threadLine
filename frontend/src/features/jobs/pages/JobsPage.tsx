import { useEffect, useState } from 'react'
import { CalendarDays, Scissors } from 'lucide-react'
import { Button } from '../../../shared/components/ui/Button'
import type { CustomerApi } from '../../customers/api/customerApi'
import type { Customer } from '../../customers/types'
import { inboxApi } from '../../inbox/services/mockInboxApi'
import type { Channel } from '../../inbox/types'
import type { JobApi } from '../api/jobApi'
import { JobForm } from '../components/JobForm'
import type { Job, JobInput } from '../types'

type JobsPageApi = JobApi & Pick<CustomerApi, 'listCustomers'>
const channelLabels: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  email: 'Email',
}

function requestedDateLabel(value: string): string {
  if (!value) return 'No date set'
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function dateTimeLabel(value: string | null): string {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function JobsPage({ api = inboxApi }: { api?: JobsPageApi }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formJob, setFormJob] = useState<Job | null | undefined>(undefined)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    void Promise.all([api.listJobs(), api.listCustomers()]).then(([jobItems, customerItems]) => {
      if (!active) return
      setJobs(jobItems)
      setCustomers(customerItems)
      setSelectedId(jobItems[0]?.id ?? null)
      setStatus('ready')
    }).catch(() => {
      if (active) setStatus('error')
    })
    return () => { active = false }
  }, [api])

  if (status === 'loading') return <div className="page-state" role="status">Loading jobs…</div>
  if (status === 'error') return <div className="page-state page-state--error" role="alert">Job records could not be opened. Refresh to try again.</div>

  const selectedJob = jobs.find((job) => job.id === selectedId) ?? null
  const customerName = (customerId: string) => customers.find((customer) => customer.id === customerId)?.name ?? 'Customer unavailable'

  const saveJob = async (input: JobInput) => {
    const isEditing = Boolean(formJob)
    const saved = formJob
      ? await api.updateJob(formJob.id, input)
      : await api.createJob(input)
    setJobs((current) => formJob
      ? current.map((job) => job.id === saved.id ? saved : job)
      : [saved, ...current])
    setSelectedId(saved.id)
    setFormJob(undefined)
    setNotice(isEditing ? 'Job updated.' : 'Job created.')
  }

  return (
    <section className="records-page" aria-labelledby="jobs-title">
      <header className="records-page__header">
        <div>
          <p className="eyebrow">STUDIO WORK</p>
          <h1 id="jobs-title">Jobs</h1>
          <p>{jobs.length} saved {jobs.length === 1 ? 'job' : 'jobs'}</p>
        </div>
        <Button variant="primary" onClick={() => { setFormJob(null); setNotice('') }}>New job</Button>
      </header>
      {notice && <p className="record-page-feedback" role="status">{notice}</p>}
      <div className="customer-directory-layout">
        <aside className="customer-list-panel" aria-label="Job list">
          <div className="customer-list-panel__heading"><h2>Studio jobs</h2><span>{jobs.length}</span></div>
          {jobs.length > 0 ? (
            <ul className="customer-record-list">
              {jobs.map((job) => (
                <li key={job.id}>
                  <button type="button" className={`customer-record${job.id === selectedId ? ' customer-record--selected' : ''}`} aria-pressed={job.id === selectedId} onClick={() => setSelectedId(job.id)}>
                    <span className="job-record__icon"><Scissors size={16} /></span>
                    <span className="customer-record__copy"><strong>{job.workType}</strong><span>{customerName(job.customerId)} · {job.status}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="customer-list-empty" role="status"><Scissors size={18} /><strong>No saved jobs yet</strong><span>Create a job here and link it to a saved customer.</span></div>
          )}
        </aside>
        {formJob !== undefined ? (
          <div className="customer-profile-panel">
            <JobForm
              key={formJob?.id ?? 'new'}
              customers={customers}
              initialValue={formJob ? { workType: formJob.workType, requestedDate: formJob.requestedDate, status: formJob.status, customerId: formJob.customerId, notes: formJob.notes } : undefined}
              sourceDateText={formJob?.requestedDateText}
              onSave={saveJob}
              onCancel={() => setFormJob(undefined)}
            />
          </div>
        ) : selectedJob ? (
          <article className="customer-profile-panel" aria-labelledby="job-profile-title">
            <header className="customer-profile-panel__header">
              <span className="job-record__profile-icon"><Scissors size={18} /></span>
              <div className="customer-profile-panel__title"><p className="eyebrow">STUDIO JOB</p><h2 id="job-profile-title">{selectedJob.workType}</h2></div>
              <Button variant="secondary" onClick={() => setFormJob(selectedJob)}>Edit job</Button>
            </header>
            <dl className="customer-profile-details job-profile-details">
              <div><dt>Customer</dt><dd>{customerName(selectedJob.customerId)}</dd></div>
              <div><dt>Requester</dt><dd>{selectedJob.requesterName || 'Not recorded'}</dd></div>
              <div><dt>Source</dt><dd>{selectedJob.sourceConversationId ? selectedJob.sourceChannel ? `${channelLabels[selectedJob.sourceChannel]} conversation` : 'Conversation · channel not recorded' : 'Created manually'}</dd></div>
              <div><dt>Status</dt><dd><span className="job-status-badge">{selectedJob.status}</span></dd></div>
              <div><dt><CalendarDays size={14} />{selectedJob.requestedDateText && !selectedJob.requestedDate ? 'Date from conversation' : 'Requested date'}</dt><dd>{selectedJob.requestedDateText && !selectedJob.requestedDate ? selectedJob.requestedDateText : requestedDateLabel(selectedJob.requestedDate)}</dd></div>
              <div><dt>Requested at</dt><dd>{dateTimeLabel(selectedJob.requestedAt)}</dd></div>
              <div><dt>Job record created</dt><dd>{dateTimeLabel(selectedJob.createdAt)}</dd></div>
              <div><dt>Created by</dt><dd>{selectedJob.createdBy || 'Not recorded'}</dd></div>
              <div><dt>Current owner</dt><dd>{selectedJob.ownerName || 'Unassigned'}</dd></div>
              <div><dt><CalendarDays size={14} />Internal target</dt><dd>{selectedJob.internalTargetDate ? requestedDateLabel(selectedJob.internalTargetDate) : 'No target set'}</dd></div>
            </dl>
            <section className="customer-profile-notes" aria-labelledby="job-notes-title">
              <h3 id="job-notes-title">Job notes</h3>
              <p>{selectedJob.notes || 'No notes added yet.'}</p>
            </section>
            <p className="customer-profile-footnote">Studio job · prototype data</p>
          </article>
        ) : (
          <div className="customer-profile-empty"><Scissors size={22} /><h2>{customers.length ? 'Create your first job' : 'Add a customer first'}</h2><p>{customers.length ? 'Start with a garment or service, then choose the customer it belongs to.' : 'Save a customer profile before creating a job for them.'}</p></div>
        )}
      </div>
    </section>
  )
}
