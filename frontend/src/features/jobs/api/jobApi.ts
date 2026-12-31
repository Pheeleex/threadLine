import type { Job, JobInput, JobProposal, JobProposalInput } from '../types'

export interface JobApi {
  listJobs(): Promise<Job[]>
  createJob(input: JobInput): Promise<Job>
  updateJob(jobId: string, input: JobInput): Promise<Job>
  listJobProposals(): Promise<JobProposal[]>
  detectJobProposalFromConversation(conversationId: string): Promise<JobProposal | null>
  updateJobProposal(proposalId: string, input: JobProposalInput): Promise<JobProposal>
  acceptJobProposal(proposalId: string): Promise<JobProposal>
  dismissJobProposal(proposalId: string): Promise<JobProposal>
}
