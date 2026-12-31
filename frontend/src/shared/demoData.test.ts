import { afterEach, expect, it } from 'vitest'
import { DEMO_STORAGE_KEYS, resetDemoData } from './demoData'

afterEach(() => {
  window.localStorage.clear()
})

it('removes only Threadline demo records so the sample fixtures can be restored', () => {
  Object.values(DEMO_STORAGE_KEYS).forEach((key) => window.localStorage.setItem(key, 'changed demo data'))
  window.localStorage.setItem('another-app.preference', 'keep this')

  resetDemoData(window.localStorage)

  Object.values(DEMO_STORAGE_KEYS).forEach((key) => expect(window.localStorage.getItem(key)).toBeNull())
  expect(window.localStorage.getItem('another-app.preference')).toBe('keep this')
})
