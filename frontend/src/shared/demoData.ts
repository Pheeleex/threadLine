export const DEMO_STORAGE_KEYS = {
  conversations: 'threadline.inbox.v1',
  customers: 'threadline.customers.v1',
  jobs: 'threadline.jobs.v1',
  jobProposals: 'threadline.job-proposals.v1',
} as const

export function resetDemoData(storage: Pick<Storage, 'removeItem'> = window.localStorage): void {
  Object.values(DEMO_STORAGE_KEYS).forEach((key) => storage.removeItem(key))
}
