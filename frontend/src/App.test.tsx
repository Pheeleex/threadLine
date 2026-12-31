import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the inbox shell from the default route', async () => {
  render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)

  expect(await screen.findByRole('heading', { name: 'Conversations' })).toBeInTheDocument()
})
