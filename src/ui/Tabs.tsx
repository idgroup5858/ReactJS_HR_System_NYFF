import { Children, isValidElement, useState, type ReactElement, type ReactNode } from 'react'
import { cn } from '../lib/cn'

interface TabProps {
  eventKey: string
  title: ReactNode
  disabled?: boolean
  children?: ReactNode
}

/** Faqat metama'lumot tashuvchi element — render qilishni `Tabs` bajaradi. */
function Tab({ children }: TabProps) {
  return <>{children}</>
}

/**
 * Boshqariladigan yoki boshqarilmaydigan tab paneli.
 * `variant`: 'underline' (standart), 'pills' yoki 'segmented'.
 */
function Tabs({
  activeKey,
  defaultActiveKey,
  onSelect,
  variant = 'underline',
  justified = false,
  className,
  navClassName,
  contentClassName,
  children,
}: {
  activeKey?: string
  defaultActiveKey?: string
  onSelect?: (key: string) => void
  variant?: 'underline' | 'pills' | 'segmented'
  justified?: boolean
  className?: string
  navClassName?: string
  contentClassName?: string
  children?: ReactNode
}) {
  const panes = Children.toArray(children).filter(isValidElement) as ReactElement<TabProps>[]
  const [uncontrolled, setUncontrolled] = useState(defaultActiveKey ?? panes[0]?.props?.eventKey)
  const current = activeKey ?? uncontrolled

  const select = (key: string) => {
    if (activeKey === undefined) setUncontrolled(key)
    onSelect?.(key)
  }

  const activePane = panes.find((p) => p.props.eventKey === current)

  const isSegmented = variant === 'segmented'
  const isPills = variant === 'pills'

  return (
    <div className={cn('w-full', className)}>
      <div
        role="tablist"
        className={cn(
          'flex items-center gap-1 overflow-x-auto overflow-y-hidden',
          '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          variant === 'underline' && 'shadow-[inset_0_-1px_0_var(--border)]',
          isSegmented && 'w-fit max-w-full rounded-xl border border-line bg-surface-2 p-1',
          justified && 'w-full [&>button]:flex-1',
          navClassName,
        )}
      >
        {panes.map((pane) => {
          const { eventKey, title, disabled } = pane.props
          const active = eventKey === current
          return (
            <button
              key={eventKey}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled}
              onClick={() => select(eventKey)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-medium transition-all duration-150',
                'disabled:cursor-not-allowed disabled:opacity-40',
                '[&_svg]:size-3.5 [&_svg]:shrink-0',
                variant === 'underline' &&
                  cn(
                    'border-b-2 px-3 py-2.5 text-[13px]',
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted hover:border-line-strong hover:text-fg',
                  ),
                isPills &&
                  cn(
                    'rounded-lg px-3 py-1.5 text-[13px]',
                    active ? 'bg-primary-soft text-primary-soft-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
                  ),
                isSegmented &&
                  cn(
                    'justify-center rounded-lg px-3 py-1.5 text-xs',
                    active ? 'bg-surface text-fg shadow-soft' : 'text-muted hover:text-fg',
                  ),
              )}
            >
              {title}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" className={cn('animate-fade-in pt-4', contentClassName)} key={current}>
        {activePane?.props?.children}
      </div>
    </div>
  )
}

/** Faqat tugmalar qatori (mazmunsiz) — filtrlar va rejim tanlash uchun. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: ReactNode }[]
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div
      role="radiogroup"
      className={cn('inline-flex w-fit max-w-full items-center gap-0.5 rounded-xl border border-line bg-surface-2 p-1', className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-all duration-150 [&_svg]:size-3.5',
            size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
            value === option.value ? 'bg-surface text-fg shadow-soft' : 'text-muted hover:text-fg',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export default Tabs
export { Tabs, Tab, Segmented }
