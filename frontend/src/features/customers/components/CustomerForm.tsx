import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../../shared/components/ui/Button'
import { customerInputSchema } from '../schemas/customerSchema'
import type { CustomerInput } from '../types'

interface CustomerFormProps {
  initialValue?: CustomerInput
  variant?: 'record' | 'compact'
  title?: string | null
  saveLabel?: string
  onChange?: (input: CustomerInput) => void
  onSave: (input: CustomerInput) => Promise<void>
  onCancel: () => void
}

const emptyCustomer: CustomerInput = { name: '', email: '', phone: '', notes: '' }

export function CustomerForm({
  initialValue = emptyCustomer,
  variant = 'record',
  title,
  saveLabel = 'Save customer',
  onChange,
  onSave,
  onCancel,
}: CustomerFormProps) {
  const [input, setInput] = useState<CustomerInput>(initialValue)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const formTitle = title === undefined
    ? (initialValue.name ? 'Edit customer' : 'New customer')
    : title
  const formClassName = variant === 'compact' ? 'customer-link-form' : 'record-form'
  const errorClassName = variant === 'compact' ? 'customer-link-error' : 'record-form__error'
  const actionsClassName = variant === 'compact' ? 'customer-link-actions' : 'record-form__actions'

  const updateField = (field: keyof CustomerInput, value: string) => {
    const updated = { ...input, [field]: value }
    setInput(updated)
    onChange?.(updated)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validation = customerInputSchema.safeParse(input)
    if (!validation.success) {
      const issue = validation.error.issues[0]
      setError(issue?.message ?? 'Check the customer details and try again.')
      if (issue?.path[0] === 'email') event.currentTarget.querySelector<HTMLInputElement>('#customer-email')?.focus()
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSave(validation.data)
    } catch {
      setError('Could not save this customer. Check the details and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className={formClassName}
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-labelledby={formTitle ? 'customer-form-title' : undefined}
      aria-label={formTitle ? undefined : 'Save customer from this conversation'}
    >
      {formTitle && <h2 id="customer-form-title">{formTitle}</h2>}
      <label htmlFor="customer-name">Name</label>
      <input id="customer-name" autoComplete="name" required maxLength={100} value={input.name} onChange={(event) => updateField('name', event.target.value)} />
      <label htmlFor="customer-email">Email {variant === 'compact' && <span>Optional</span>}</label>
      <input id="customer-email" type="email" autoComplete="email" maxLength={254} value={input.email} onChange={(event) => updateField('email', event.target.value)} />
      <label htmlFor="customer-phone">Phone {variant === 'compact' && <span>Optional</span>}</label>
      <input id="customer-phone" type="tel" autoComplete="tel" value={input.phone} onChange={(event) => updateField('phone', event.target.value)} />
      <label htmlFor="customer-notes">{variant === 'compact' ? 'Notes' : 'Studio notes'} {variant === 'compact' && <span>Optional</span>}</label>
      <textarea id="customer-notes" rows={variant === 'compact' ? 2 : 3} maxLength={1000} value={input.notes} onChange={(event) => updateField('notes', event.target.value)} />
      {error && <p className={errorClassName} role="alert">{error}</p>}
      <div className={actionsClassName}>
        <Button variant="compactSecondary" disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button variant="compactPrimary" type="submit" disabled={busy || !input.name.trim()}>{busy ? 'Saving…' : saveLabel}</Button>
      </div>
    </form>
  )
}
