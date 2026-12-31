import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { createMockInboxApi } from '../../inbox/services/mockInboxApi'
import { JobsPage } from './JobsPage'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('creates a job from scratch with a selected customer, then edits it', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><JobsPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

  await screen.findByRole('heading', { name: 'Jobs' })
  await user.click(screen.getByRole('button', { name: 'New job' }))
  await user.type(screen.getByLabelText('Job type'), 'Linen two-piece set')
  await user.click(screen.getByLabelText('Customer'))
  await user.click(screen.getByRole('option', { name: 'Amara Okeke' }))
  fireEvent.change(screen.getByLabelText('Requested date', { exact: true }), { target: { value: '2027-04-12' } })
  await user.click(screen.getByLabelText('Status'))
  await user.click(screen.getByRole('option', { name: 'Ready to schedule' }))
  await user.type(screen.getByLabelText('Job notes', { exact: true }), 'Natural linen, relaxed fit')
  await user.click(screen.getByRole('button', { name: 'Save job' }))

  expect(await screen.findByRole('heading', { name: 'Linen two-piece set' })).toBeInTheDocument()
  expect(screen.getByText('Amara Okeke', { exact: true })).toBeInTheDocument()
  expect(screen.getByText('Apr 12, 2027')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Edit job' }))
  await user.click(screen.getByLabelText('Customer'))
  await user.click(screen.getByRole('option', { name: 'Sade Abiola' }))
  await user.click(screen.getByLabelText('Status'))
  await user.click(screen.getByRole('option', { name: 'In progress' }))
  await user.click(screen.getByRole('button', { name: 'Save job' }))

  expect(await screen.findByText('Sade Abiola', { exact: true })).toBeInTheDocument()
  expect(screen.getByText('In progress')).toBeInTheDocument()
  const jobs = await createMockInboxApi(window.localStorage).listJobs()
  expect(jobs).toHaveLength(1)
  expect(jobs[0]?.customerId).toBe('customer-sade-abiola')
})

it('requires a job type and a saved customer before saving', async () => {
  const user = userEvent.setup()
  window.localStorage.setItem('threadline.customers.v1', JSON.stringify([]))
  render(<MemoryRouter><JobsPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

  await screen.findByRole('heading', { name: 'Jobs' })
  await user.click(screen.getByRole('button', { name: 'New job' }))

  expect(screen.getByRole('button', { name: 'Save job' })).toBeDisabled()
  expect(screen.getByText('Create a customer profile before adding a job.')).toBeInTheDocument()
})

it('shows a helpful error when job records cannot be loaded', async () => {
  const baseApi = createMockInboxApi(window.localStorage)
  const api = { ...baseApi, listJobs: async () => { throw new Error('Storage unavailable') } }
  render(<MemoryRouter><JobsPage api={api} /></MemoryRouter>)

  expect(await screen.findByRole('alert')).toHaveTextContent('Job records could not be opened')
})
