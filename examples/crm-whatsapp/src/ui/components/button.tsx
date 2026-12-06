import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../cn'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'
type ButtonSize = 'sm' | 'md'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ButtonSize
  variant?: ButtonVariant
}

const VARIANTS: Record<ButtonVariant, string> = {
  ghost: 'text-foreground-muted hover:bg-surface-light hover:text-foreground',
  primary: 'bg-primary font-semibold text-primary-ink hover:bg-primary-dark',
  secondary:
    'border border-border-light bg-surface text-foreground hover:border-muted hover:bg-surface-light',
}

const SIZES: Record<ButtonSize, string> = {
  md: 'h-10 px-4 text-sm',
  sm: 'h-8 px-3 text-xs',
}

export function Button({
  className,
  size = 'md',
  type = 'button',
  variant = 'primary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      type={type}
      {...props}
    />
  )
}
