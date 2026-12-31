import { z } from 'zod'

export const channelSchema = z.enum(['whatsapp', 'instagram', 'email'])
export const messageDirectionSchema = z.enum(['inbound', 'outbound'])
export const conversationCategoryValues = [
  'New enquiry',
  'Order update',
  'Incident report',
  'Fitting / appointment',
  'Payment / invoice',
  'Other',
] as const
export const conversationCategorySchema = z.enum(conversationCategoryValues)

export const messageSchema = z.object({
  id: z.string().min(1),
  direction: messageDirectionSchema,
  body: z.string(),
  time: z.string(),
})

export const classificationSchema = z.object({
  category: conversationCategorySchema,
  priority: z.enum(['High', 'Normal']),
  status: z.enum(['Needs reply', 'In progress', 'Waiting']),
  note: z.string(),
})

export const customerLinkSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('unlinked') }),
  z.object({ status: z.literal('needs-review'), candidateCustomerId: z.string().min(1) }),
  z.object({ status: z.literal('linked'), customerId: z.string().min(1) }),
])

export const conversationSchema = z.object({
  id: z.string().min(1),
  customerName: z.string().min(1),
  initials: z.string().min(1),
  channel: channelSchema,
  preview: z.string(),
  lastMessageTime: z.string(),
  unread: z.boolean(),
  classification: classificationSchema,
  customerLink: customerLinkSchema,
  messages: z.array(messageSchema),
  replyDraft: z.string(),
})

export const conversationListSchema = z.array(conversationSchema)

export type Channel = z.infer<typeof channelSchema>
export type ConversationCategory = z.infer<typeof conversationCategorySchema>
export type MessageDirection = z.infer<typeof messageDirectionSchema>
export type Message = z.infer<typeof messageSchema>
export type Classification = z.infer<typeof classificationSchema>
export type CustomerLink = z.infer<typeof customerLinkSchema>
export type Conversation = z.infer<typeof conversationSchema>
