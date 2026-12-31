import { forwardRef, type ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'compactPrimary' | 'compactSecondary'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

const variantClassNames: Record<ButtonVariant, string> = {
  primary: 'record-primary-action',
  secondary: 'record-secondary-action',
  compactPrimary: 'customer-link-action',
  compactSecondary: 'customer-link-secondary',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', className = '', type = 'button', ...props }, ref) => (
    <button
      {...props}
      ref={ref}
      type={type}
      className={`${variantClassNames[variant]} ${className}`.trim()}
    />
  ),
)

Button.displayName = 'Button'
