import type { JobProposal } from '../features/jobs/types'

export const sampleJobProposals: JobProposal[] = [
  {
    id: 'job-proposal-amara-okeke',
    sourceConversationId: 'amara-okeke',
    workType: 'Custom occasion dress',
    requestedDate: '18 May',
    status: 'Awaiting details',
    sourceExcerpt: 'Would you be able to make a dress in this fabric for a wedding on 18 May?',
    reviewNote: 'The year, fabric, and final design are not stated in the conversation.',
    reviewState: 'proposed',
  },
]
