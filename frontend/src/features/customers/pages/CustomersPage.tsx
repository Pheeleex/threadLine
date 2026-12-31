import { useEffect, useState } from 'react'
import { Mail, Phone, UserRound } from 'lucide-react'
import { Button } from '../../../shared/components/ui/Button'
import type { CustomerApi } from '../api/customerApi'
import type { Customer, CustomerInput } from '../types'
import { CustomerForm } from '../components/CustomerForm'
import { inboxApi } from '../../inbox/services/mockInboxApi'

function customerInitials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toLocaleUpperCase()
}

export function CustomersPage({ api = inboxApi }: { api?: CustomerApi }) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [formCustomer, setFormCustomer] = useState<Customer | null | undefined>(undefined)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    void api.listCustomers().then((items) => {
      if (!active) return
      setCustomers(items)
      setSelectedId(items[0]?.id ?? null)
      setStatus('ready')
    }).catch(() => {
      if (active) setStatus('error')
    })
    return () => { active = false }
  }, [api])

  if (status === 'loading') return <div className="page-state" role="status">Loading customers…</div>
  if (status === 'error') return <div className="page-state page-state--error" role="alert">Customer records could not be opened. Refresh to try again.</div>

  const selectedCustomer = customers.find((customer) => customer.id === selectedId) ?? null

  const saveCustomer = async (input: CustomerInput) => {
    const isEditing = Boolean(formCustomer)
    const saved = formCustomer
      ? await api.updateCustomer(formCustomer.id, input)
      : await api.createCustomer(input)
    setCustomers((current) => formCustomer
      ? current.map((customer) => customer.id === saved.id ? saved : customer)
      : [saved, ...current])
    setSelectedId(saved.id)
    setFormCustomer(undefined)
    setNotice(isEditing ? 'Customer updated.' : 'Customer created.')
  }

  return (
    <section className="customers-page" aria-labelledby="customers-title">
      <header className="customers-page__header">
        <div>
          <p className="eyebrow">YOUR CLIENT BOOK</p>
          <h1 id="customers-title">Customers</h1>
          <p>{customers.length} saved customer {customers.length === 1 ? 'profile' : 'profiles'}</p>
        </div>
        <Button variant="primary" onClick={() => { setFormCustomer(null); setNotice('') }}>New customer</Button>
      </header>
      {notice && <p className="record-page-feedback" role="status">{notice}</p>}
      <div className="customer-directory-layout">
        <aside className="customer-list-panel" aria-label="Customer list">
          <div className="customer-list-panel__heading"><h2>Saved customers</h2><span>{customers.length}</span></div>
          {customers.length > 0 ? (
            <ul className="customer-record-list">
              {customers.map((customer) => (
                <li key={customer.id}>
                  <button type="button" className={`customer-record${customer.id === selectedId ? ' customer-record--selected' : ''}`} aria-pressed={customer.id === selectedId} onClick={() => setSelectedId(customer.id)}>
                    <span className="customer-record__avatar">{customerInitials(customer.name)}</span>
                    <span className="customer-record__copy"><strong>{customer.name}</strong><span>{customer.email || customer.phone || 'No contact details yet'}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
          <div className="customer-list-empty" role="status"><UserRound size={18} /><strong>No customer profiles yet</strong><span>Create a profile here or save one from a conversation.</span></div>
          )}
        </aside>
        {formCustomer !== undefined ? (
          <div className="customer-profile-panel">
            <CustomerForm
              key={formCustomer?.id ?? 'new'}
              initialValue={formCustomer ? { name: formCustomer.name, email: formCustomer.email, phone: formCustomer.phone, notes: formCustomer.notes } : undefined}
              onSave={saveCustomer}
              onCancel={() => setFormCustomer(undefined)}
            />
          </div>
        ) : selectedCustomer ? (
          <article className="customer-profile-panel" aria-labelledby="customer-profile-title">
            <header className="customer-profile-panel__header">
              <span className="customer-profile-panel__avatar">{customerInitials(selectedCustomer.name)}</span>
              <div className="customer-profile-panel__title"><p className="eyebrow">CUSTOMER PROFILE</p><h2 id="customer-profile-title">{selectedCustomer.name}</h2></div>
              <Button variant="secondary" onClick={() => { setFormCustomer(selectedCustomer); setNotice('') }}>Edit customer</Button>
            </header>
            <dl className="customer-profile-details">
              <div><dt><Mail size={14} />Email</dt><dd>{selectedCustomer.email || 'Not added'}</dd></div>
              <div><dt><Phone size={14} />Phone</dt><dd>{selectedCustomer.phone || 'Not added'}</dd></div>
            </dl>
            <section className="customer-profile-notes" aria-labelledby="customer-notes-title">
              <h3 id="customer-notes-title">Studio notes</h3>
              <p>{selectedCustomer.notes || 'No notes added yet.'}</p>
            </section>
            <p className="customer-profile-footnote">Sample customer record · prototype data</p>
          </article>
        ) : (
          <div className="customer-profile-empty"><UserRound size={22} /><h2>Select a customer</h2><p>Choose a profile to see their contact details and studio notes.</p></div>
        )}
      </div>
    </section>
  )
}
