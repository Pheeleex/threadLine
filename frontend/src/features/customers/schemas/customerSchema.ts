import { z } from 'zod'

export const customerInputSchema = z.object({
  name: z.string().trim().min(1, 'Enter a customer name').max(100, 'Customer name must be 100 characters or fewer'),
  email: z.string().trim().max(254, 'Email address must be 254 characters or fewer').pipe(z.string().email('Enter a valid email address, or leave the field blank.').or(z.literal(''))),
  phone: z.string().trim(),
  notes: z.string().trim().max(1000, 'Customer notes must be 1000 characters or fewer'),
})

export const customerSchema = customerInputSchema.extend({
  id: z.string().min(1),
})

export const customerListSchema = z.array(customerSchema)

export type CustomerInput = z.infer<typeof customerInputSchema>
export type Customer = z.infer<typeof customerSchema>
