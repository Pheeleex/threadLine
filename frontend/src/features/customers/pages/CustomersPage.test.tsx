import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { createMockInboxApi } from '../../inbox/services/mockInboxApi'
import { CustomersPage } from './CustomersPage'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('lists saved customers and shows the selected customer profile', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><CustomersPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

  expect(await screen.findByRole('heading', { name: 'Customers' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Amara Okeke/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('heading', { name: 'Amara Okeke' })).toBeInTheDocument()
  expect(within(screen.getByRole('article', { name: 'Amara Okeke' })).getByText('amara.okeke@example.com')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: /Sade Abiola/ }))

  const profile = screen.getByRole('article', { name: 'Sade Abiola' })
  expect(within(profile).getByText('+234 800 000 0104')).toBeInTheDocument()
  expect(within(profile).getByText('Occasion wear · prefers WhatsApp')).toBeInTheDocument()
})

it('creates a customer without a conversation, then edits the saved profile', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><CustomersPage api={createMockInboxApi(window.localStorage)} /></MemoryRouter>)

  await screen.findByRole('heading', { name: 'Customers' })
  await user.click(screen.getByRole('button', { name: 'New customer' }))
  await user.type(screen.getByLabelText('Name'), 'Mina Bello')
  await user.type(screen.getByLabelText('Email', { exact: true }), 'not-an-email')
  await user.click(screen.getByRole('button', { name: 'Save customer' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address')
  await user.clear(screen.getByLabelText('Email', { exact: true }))
  await user.type(screen.getByLabelText('Email', { exact: true }), 'mina@example.com')
  await user.type(screen.getByLabelText('Phone', { exact: true }), '+234 800 111 2233')
  await user.type(screen.getByLabelText('Studio notes', { exact: true }), 'Prefers email')
  await user.click(screen.getByRole('button', { name: 'Save customer' }))

  expect(await screen.findByRole('heading', { name: 'Mina Bello' })).toBeInTheDocument()
  expect(within(screen.getByRole('article', { name: 'Mina Bello' })).getByText('mina@example.com')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Edit customer' }))
  const name = screen.getByLabelText('Name')
  await user.clear(name)
  await user.type(name, 'Mina Bello-Smith')
  await user.click(screen.getByRole('button', { name: 'Save customer' }))

  expect(await screen.findByRole('heading', { name: 'Mina Bello-Smith' })).toBeInTheDocument()
  expect((await createMockInboxApi(window.localStorage).listCustomers()).some((customer) => customer.name === 'Mina Bello-Smith')).toBe(true)
})

it('shows a helpful error when customer records cannot be loaded', async () => {
  const baseApi = createMockInboxApi(window.localStorage)
  const api = { ...baseApi, listCustomers: async () => { throw new Error('Storage unavailable') } }
  render(<MemoryRouter><CustomersPage api={api} /></MemoryRouter>)

  expect(await screen.findByRole('alert')).toHaveTextContent('Customer records could not be opened')
})
