import { expect, test } from '@playwright/test'

test('opens a conversation and shows its source and current state', async ({ page }) => {
  await page.goto('/inbox')
  await expect(page.getByRole('heading', { name: 'Conversations' })).toBeVisible()

  await page.getByRole('button', { name: /Zainab Bello/ }).click()

  await expect(page.getByRole('heading', { name: 'Zainab Bello' })).toBeVisible()
  await expect(page.getByText('via Instagram')).toBeVisible()
  await expect(page.getByText('1 unread')).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Sample classification' }).getByText('Fitting / appointment')).toBeVisible()
  await expect(page.getByText('Normal priority')).toBeVisible()
  await expect(page.getByText('Needs reply')).toBeVisible()
  await expect(page.getByText('Private sample draft · not sent')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy draft' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send reply' })).toHaveCount(0)
})

test('shows the empty inbox clearly at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript("localStorage.setItem('threadline.inbox.v1', '[]')")
  await page.goto('/inbox')

  await expect(page.getByText('No conversations yet')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your inbox is clear' })).toBeVisible()
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
})

test('shows category labels and filters conversations by category on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/inbox')

  const categoryFilter = page.getByRole('combobox', { name: 'Filter by category' })
  await expect(categoryFilter).toBeVisible()
  await expect(page.getByText('Incident report', { exact: true })).toBeVisible()
  await expect(page.getByText('Payment / invoice', { exact: true })).toBeVisible()

  await categoryFilter.click()
  await page.getByRole('option', { name: /Payment \/ invoice/ }).click()
  await expect(page.getByRole('button', { name: /Dara Okafor/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Oyin Bello/ })).toHaveCount(0)

  await categoryFilter.click()
  await page.getByRole('option', { name: /Fitting \/ appointment/ }).click()
  await page.getByRole('button', { name: 'Unread 2' }).click()
  await expect(page.getByRole('button', { name: /Zainab Bello/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Amara Okeke/ })).toHaveCount(0)
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
})

test('creates a customer and a job from scratch, edits both, and keeps them after refresh', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/customers')
  await page.getByRole('button', { name: 'New customer' }).click()
  await page.getByLabel('Name').fill('Mina Bello')
  await page.getByLabel('Email').fill('not-an-email')
  await page.getByRole('button', { name: 'Save customer' }).click()
  await expect(page.getByRole('alert')).toHaveText('Enter a valid email address, or leave the field blank.')
  await page.getByLabel('Email').fill('mina@example.com')
  await page.getByLabel('Phone').fill('+234 800 111 2233')
  await page.getByLabel('Studio notes').fill('Prefers email')
  await page.getByRole('button', { name: 'Save customer' }).click()
  await expect(page.getByRole('heading', { name: 'Mina Bello' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Customer created.')

  await page.getByRole('button', { name: 'Edit customer' }).click()
  await page.getByLabel('Name').fill('Mina Bello-Smith')
  await page.getByRole('button', { name: 'Save customer' }).click()
  await expect(page.getByRole('heading', { name: 'Mina Bello-Smith' })).toBeVisible()

  await page.getByRole('link', { name: 'Jobs' }).click()
  await page.getByRole('button', { name: 'New job' }).click()
  await page.getByLabel('Job type').fill('Linen two-piece set')
  await page.getByLabel('Customer', { exact: true }).click()
  await page.getByRole('option', { name: 'Mina Bello-Smith' }).click()
  await page.getByLabel('Requested date').fill('2027-04-12')
  await page.getByLabel('Status').click()
  await page.getByRole('option', { name: 'Ready to schedule' }).click()
  await page.getByLabel('Job notes').fill('Natural linen, relaxed fit')
  await page.getByRole('button', { name: 'Save job' }).click()

  await expect(page.getByRole('heading', { name: 'Linen two-piece set' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Job created.')
  await expect(page.getByText('Mina Bello-Smith', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit job' }).click()
  await page.getByLabel('Job type').fill('Linen occasion set')
  await page.getByRole('button', { name: 'Save job' }).click()
  await expect(page.getByRole('heading', { name: 'Linen occasion set' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Linen occasion set' })).toBeVisible()
  await expect(page.getByText('Mina Bello-Smith', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
})

test('simulates an unread incoming message and marks it read when opened', async ({ page }) => {
  await page.goto('/inbox')
  await page.getByRole('button', { name: 'Simulate incoming message' }).click()

  const incomingRow = page.getByRole('button', { name: /Amina Yusuf/ })
  await expect(page.getByText('New unread message from Amina Yusuf')).toBeVisible()
  await expect(incomingRow.getByText('Unread', { exact: true })).toBeVisible()
  await expect(page.getByText('3 unread')).toBeVisible()

  await incomingRow.click()

  await expect(page.getByRole('heading', { name: 'Amina Yusuf' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Conversation with Amina Yusuf' }).getByText('Hi, are you taking custom orders for a wedding in July?')).toBeVisible()
  await expect(page.getByText('2 unread')).toBeVisible()
  await expect(incomingRow.getByText('Read', { exact: true })).toBeVisible()
})

test('saves a customer from a conversation and keeps the link after refresh', async ({ page }) => {
  await page.goto('/inbox')
  await page.getByRole('button', { name: /Zainab Bello/ }).click()

  const linkCard = page.getByRole('region', { name: 'Conversation link' })
  await page.getByRole('button', { name: 'Save as new customer' }).click()
  await page.getByRole('button', { name: 'Save customer and link' }).click()
  await expect(linkCard.getByText('Linked', { exact: true })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: /Zainab Bello/ }).click()
  await expect(linkCard.getByText('Zainab Bello')).toBeVisible()
  await expect(linkCard.getByText('Linked', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Customers' }).click()
  await expect(page.getByRole('heading', { name: 'Customers', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Zainab Bello/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Zainab Bello' })).toBeVisible()
})

test('corrects an uncertain customer match on mobile and keeps the corrected link after refresh', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/inbox')
  await page.getByRole('button', { name: /Amara Okeke/ }).click()

  const linkCard = page.getByRole('region', { name: 'Conversation link' })
  await expect(linkCard).toBeVisible()
  await expect(linkCard.getByText('Needs review')).toBeVisible()
  await expect(linkCard.getByText(/Name match only/)).toBeVisible()
  await linkCard.getByRole('button', { name: 'Review or correct' }).click()
  await linkCard.getByRole('combobox', { name: 'Choose customer' }).click()
  await page.getByRole('option', { name: 'Chika Nwosu' }).click()
  await linkCard.getByRole('button', { name: 'Link customer' }).click()

  await expect(linkCard.getByText('Linked', { exact: true })).toBeVisible()
  await expect(linkCard.getByText('Chika Nwosu')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: /Amara Okeke/ }).click()
  const refreshedLinkCard = page.getByRole('region', { name: 'Conversation link' })
  await expect(refreshedLinkCard.getByText('Linked', { exact: true })).toBeVisible()
  await expect(refreshedLinkCard.getByText('Chika Nwosu')).toBeVisible()
  expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
})

test('proposal customer follows the conversation link through correction and acceptance', async ({ page }) => {
  await page.goto('/inbox')

  const proposalCard = page.getByRole('region', { name: 'Detected job' })
  await expect(proposalCard.getByText('Proposed · needs review')).toBeVisible()
  await expect(proposalCard.getByText('Custom occasion dress')).toBeVisible()
  await expect(proposalCard.getByText('18 May', { exact: true })).toBeVisible()
  await expect(proposalCard.getByRole('button', { name: 'Accept job' })).toBeDisabled()

  await proposalCard.getByRole('button', { name: 'Edit proposal' }).click()
  await proposalCard.getByLabel('Garment or work type').fill('Made-to-measure wedding dress')
  await proposalCard.getByLabel('Requested date').fill('18 May 2027')
  await proposalCard.getByLabel('Job status').click()
  await page.getByRole('option', { name: 'Ready to schedule' }).click()
  await proposalCard.getByRole('button', { name: 'Save proposal' }).click()

  await expect(proposalCard.getByText('Made-to-measure wedding dress')).toBeVisible()
  await expect(proposalCard.getByText('18 May 2027')).toBeVisible()
  await expect(proposalCard.getByText('Needs review · Amara Okeke')).toBeVisible()
  await expect(proposalCard.getByRole('button', { name: 'Accept job' })).toBeDisabled()

  const conversationLinkCard = page.getByRole('region', { name: 'Conversation link' })
  await conversationLinkCard.getByRole('button', { name: 'Review or correct' }).click()
  await conversationLinkCard.getByLabel('Choose customer').click()
  await page.getByRole('option', { name: 'Chika Nwosu' }).click()
  await conversationLinkCard.getByRole('button', { name: 'Link customer' }).click()
  await expect(proposalCard.getByText('Chika Nwosu')).toBeVisible()
  await proposalCard.getByRole('button', { name: 'Accept job' }).click()
  await expect(proposalCard.getByText('Accepted', { exact: true })).toBeVisible()
  await expect(proposalCard.getByText('This proposal is now accepted as a studio job.')).toBeVisible()

  await page.getByRole('link', { name: 'Jobs' }).click()
  await expect(page.getByRole('heading', { name: 'Made-to-measure wedding dress' })).toBeVisible()
  await expect(page.getByText('Chika Nwosu', { exact: true })).toBeVisible()
  await expect(page.getByText('18 May 2027', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Made-to-measure wedding dress' })).toBeVisible()
  await page.getByRole('link', { name: 'Inbox' }).click()
  await expect(page.getByRole('region', { name: 'Detected job' }).getByText('Accepted', { exact: true })).toBeVisible()
})

test('detects a proposal from a new enquiry and keeps dismissed suggestions unaccepted', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/inbox')
  await page.getByRole('button', { name: 'Simulate incoming message' }).click()
  await page.getByRole('button', { name: /Amina Yusuf/ }).click()

  const proposalCard = page.getByRole('region', { name: 'Detected job' })
  await expect(proposalCard.getByText('No job proposal has been reviewed for this conversation.')).toBeVisible()
  await proposalCard.getByRole('button', { name: 'Check for a job proposal' }).click()

  await expect(proposalCard.getByText('Proposed · needs review')).toBeVisible()
  await expect(proposalCard.getByText('Custom occasion outfit')).toBeVisible()
  await expect(proposalCard.getByText('July', { exact: true })).toBeVisible()
  await expect(proposalCard.getByText(/The year, fabric, and final design are not stated/)).toBeVisible()
  await expect(proposalCard.getByText('Amina Yusuf · not saved as a customer')).toBeVisible()
  await expect(proposalCard.getByRole('button', { name: 'Accept job' })).toBeDisabled()

  const conversationLinkCard = page.getByRole('region', { name: 'Conversation link' })
  await conversationLinkCard.getByRole('button', { name: 'Save as new customer' }).click()
  await conversationLinkCard.getByRole('button', { name: 'Save customer and link' }).click()
  await expect(proposalCard.getByText('Amina Yusuf', { exact: true })).toBeVisible()
  await expect(proposalCard.getByRole('button', { name: 'Accept job' })).toBeEnabled()

  await proposalCard.getByRole('button', { name: 'Dismiss' }).click()
  await expect(proposalCard.getByText('Dismissed', { exact: true })).toBeVisible()
  await expect(proposalCard.getByText('This suggestion was dismissed and was not accepted as a job.')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: /Amina Yusuf/ }).click()
  await expect(page.getByRole('region', { name: 'Detected job' }).getByText('Dismissed', { exact: true })).toBeVisible()
})

test('opens a thread and returns to the conversation list at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/inbox')

  await page.getByRole('button', { name: /Amara Okeke/ }).click()
  await expect(page.getByRole('heading', { name: 'Amara Okeke' })).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Sample classification' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy draft' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to conversations' }).click()

  await expect(page.getByRole('heading', { name: 'Conversations' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Zainab Bello/ })).toBeVisible()
})

test('restores the prepared demo from mobile without clearing another app’s storage', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/inbox')
  await page.evaluate("localStorage.setItem('another-app.preference', 'keep this value')")

  await page.getByRole('button', { name: 'Simulate incoming message' }).click()
  await page.getByRole('button', { name: /Amina Yusuf/ }).click()
  const proposalCard = page.getByRole('region', { name: 'Detected job' })
  await proposalCard.getByRole('button', { name: 'Check for a job proposal' }).click()
  await proposalCard.getByRole('button', { name: 'Dismiss' }).click()
  await page.getByRole('region', { name: 'Conversation link' }).getByRole('button', { name: 'Save as new customer' }).click()
  await page.getByRole('button', { name: 'Save customer and link' }).click()

  await page.getByRole('link', { name: 'Jobs' }).click()
  await page.getByRole('button', { name: 'New job' }).click()
  await page.getByLabel('Job type').fill('Linen fitting sample')
  await page.getByLabel('Customer', { exact: true }).click()
  await page.getByRole('option', { name: 'Amina Yusuf' }).click()
  await page.getByRole('button', { name: 'Save job' }).click()
  await expect(page.getByRole('heading', { name: 'Linen fitting sample' })).toBeVisible()

  const resetButton = page.getByRole('button', { name: 'Reset demo data' })
  await resetButton.click()
  let resetDialog = page.getByRole('alertdialog', { name: 'Restore the sample workspace?' })
  await expect(resetDialog).toContainText('does not send or delete any external messages')
  await resetDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('heading', { name: 'Linen fitting sample' })).toBeVisible()

  await resetButton.click()
  resetDialog = page.getByRole('alertdialog', { name: 'Restore the sample workspace?' })
  await resetDialog.getByRole('button', { name: 'Restore sample data' }).click()

  await expect(page.getByText('No saved jobs yet')).toBeVisible()
  expect(await page.evaluate("localStorage.getItem('another-app.preference')")).toBe('keep this value')
  await page.getByRole('link', { name: 'Inbox' }).click()
  await expect(page.getByText('6 conversations · all channels')).toBeVisible()
  await expect(page.getByRole('button', { name: /Amina Yusuf/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Amara Okeke/ }).click()
  await expect(page.getByRole('region', { name: 'Conversation link' }).getByText('Needs review')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Detected job' }).getByText('Proposed · needs review')).toBeVisible()
  await page.getByRole('link', { name: 'Customers' }).click()
  await expect(page.getByText('3 saved customer profiles')).toBeVisible()
})
