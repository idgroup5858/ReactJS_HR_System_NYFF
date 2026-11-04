import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { cn } from '../lib/cn'

/** Sahifaning markazlashgan, cheklangan kenglikdagi o'rami. */
function Container({
  size = 'app',
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'> & { size?: 'sm' | 'md' | 'lg' | 'app' | 'wide' | 'full' }) {
  const widths = {
    sm: 'max-w-xl',
    md: 'max-w-3xl',
    lg: 'max-w-5xl',
    app: 'max-w-[1200px]',
    wide: 'max-w-[1440px]',
    // Butun ekran kengligi — sidebar chap chetga yopishadi.
    full: 'max-w-none',
  }
  return (
    <div className={cn('mx-auto w-full px-4 sm:px-6', widths[size] ?? widths.app, className)} {...props}>
      {children}
    </div>
  )
}

/** Asosiy sirt — panel/karta. */
function Card({
  as: Component = 'div',
  padded = true,
  hoverable = false,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'> & { as?: ElementType; padded?: boolean; hoverable?: boolean }) {
  return (
    <Component
      className={cn(
        'rounded-card border border-line-card bg-surface shadow-soft',
        padded && 'p-4',
        hoverable && 'transition-shadow duration-200 hover:shadow-raised',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}

function CardHeader({ className, children, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-line-card px-4 py-3', className)}
      {...props}
    >
      {children}
    </div>
  )
}

function CardBody({ className, children, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div className={cn('p-4', className)} {...props}>
      {children}
    </div>
  )
}

function CardTitle({ className, children, ...props }: ComponentPropsWithoutRef<'h3'>) {
  return (
    <h3 className={cn('text-sm font-semibold text-fg nyff:text-base', className)} {...props}>
      {children}
    </h3>
  )
}

function CardSubtitle({ className, children, ...props }: ComponentPropsWithoutRef<'p'>) {
  return (
    <p className={cn('text-xs text-subtle', className)} {...props}>
      {children}
    </p>
  )
}

Card.Header = CardHeader
Card.Body = CardBody
Card.Title = CardTitle
Card.Subtitle = CardSubtitle

/** Bo'lim sarlavhasi: chapda nom va izoh, o'ngda amallar. */
function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  icon?: ElementType
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && (
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-primary nyff:size-9 nyff:border-transparent nyff:bg-primary nyff:text-primary-fg">
            <Icon className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight text-fg nyff:text-lg">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-subtle nyff:text-[13px]">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export { Container, Card, PageHeader }
