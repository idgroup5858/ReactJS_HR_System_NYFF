import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ElementType,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '../lib/cn'
import Button, { type ButtonSize, type ButtonVariant } from './Button'

interface DropdownCtx {
  open: boolean
  toggleRef: RefObject<HTMLElement | null>
  menuRef: RefObject<HTMLDivElement | null>
  close: () => void
  toggle: () => void
}

const DropdownContext = createContext<DropdownCtx | null>(null)

function useDropdown() {
  const ctx = useContext(DropdownContext)
  if (!ctx) throw new Error('Dropdown context')
  return ctx
}

/**
 * Menyu `position: fixed` bilan portalda chiziladi, shuning uchun ro'yxat yoki
 * jadval kabi `overflow: hidden` konteynerlar ichida ham kesilib qolmaydi.
 */
function Dropdown({ className, children, ...props }: ComponentPropsWithoutRef<'div'>) {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: globalThis.MouseEvent) => {
      const target = e.target as Node
      if (toggleRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      close()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
        toggleRef.current?.focus?.()
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open, close])

  const value = useMemo<DropdownCtx>(
    () => ({ open, toggleRef, menuRef, close, toggle: () => setOpen((prev) => !prev) }),
    [open, close],
  )

  return (
    <DropdownContext.Provider value={value}>
      <div className={cn('relative inline-block', className)} {...props}>
        {children}
      </div>
    </DropdownContext.Provider>
  )
}

function DropdownToggle({
  as: Component,
  variant = 'secondary',
  size = 'md',
  caret = true,
  icon = false,
  className,
  children,
  title,
}: {
  as?: ElementType
  variant?: ButtonVariant
  size?: ButtonSize
  caret?: boolean
  icon?: boolean
  className?: string
  children?: ReactNode
  title?: string
}) {
  const ctx = useDropdown()
  const shared = {
    ref: ctx.toggleRef,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': ctx.open,
    title,
    onClick: (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      ctx.toggle()
    },
  }

  // `as="div"` kabi maxsus tugma ko'rinishlari uchun uslub berilmaydi.
  if (Component && Component !== 'button') {
    return (
      <Component
        {...shared}
        role="button"
        tabIndex={0}
        onKeyDown={(e: ReactKeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            ctx.toggle()
          }
        }}
        className={cn('cursor-pointer select-none', className)}
      >
        {children}
      </Component>
    )
  }

  return (
    <Button variant={variant} size={size} icon={icon} className={className} {...shared}>
      {children}
      {caret && (
        <ChevronDown className={cn('transition-transform duration-200', ctx.open && 'rotate-180')} aria-hidden="true" />
      )}
    </Button>
  )
}

function DropdownMenu({
  align = 'start',
  className,
  children,
}: {
  align?: 'start' | 'end'
  className?: string
  children?: ReactNode
}) {
  const ctx = useDropdown()
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    if (!ctx.open) {
      setPos(null)
      return
    }
    const anchor = ctx.toggleRef.current
    const menu = ctx.menuRef.current
    if (!anchor || !menu) return

    const a = anchor.getBoundingClientRect()
    const m = menu.getBoundingClientRect()
    const gap = 6
    const margin = 8

    let left = align === 'end' ? a.right - m.width : a.left
    left = Math.min(Math.max(margin, left), window.innerWidth - m.width - margin)

    const below = window.innerHeight - a.bottom
    const openUp = below < m.height + gap + margin && a.top > below
    const top = openUp ? a.top - m.height - gap : a.bottom + gap

    setPos({ top, left })
  }, [ctx.open, ctx.toggleRef, ctx.menuRef, align])

  if (!ctx.open) return null

  return createPortal(
    <div
      ref={ctx.menuRef}
      role="menu"
      style={{
        position: 'fixed',
        top: pos?.top ?? -9999,
        left: pos?.left ?? -9999,
        visibility: pos ? 'visible' : 'hidden',
      }}
      className={cn(
        'z-[1090] min-w-44 animate-pop-in overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  )
}

function DropdownItem({
  variant,
  disabled,
  className,
  children,
  onClick,
}: {
  variant?: 'danger'
  disabled?: boolean
  className?: string
  children?: ReactNode
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
}) {
  const ctx = useContext(DropdownContext)
  return (
    <button
      role="menuitem"
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault()
          return
        }
        e.stopPropagation()
        onClick?.(e)
        ctx?.close()
      }}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-fg transition-colors',
        'hover:bg-surface-2 focus-visible:bg-surface-2',
        variant === 'danger' && 'text-danger-soft-fg hover:bg-danger-soft',
        disabled && 'pointer-events-none opacity-40',
        '[&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-subtle',
        variant === 'danger' && '[&_svg]:text-danger-soft-fg',
        className,
      )}
    >
      {children}
    </button>
  )
}

function DropdownDivider({ className }: { className?: string }) {
  return <div className={cn('my-1 h-px bg-line', className)} />
}

function DropdownHeader({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={cn('px-2.5 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-subtle', className)}>
      {children}
    </div>
  )
}

Dropdown.Toggle = DropdownToggle
Dropdown.Menu = DropdownMenu
Dropdown.Item = DropdownItem
Dropdown.Divider = DropdownDivider
Dropdown.Header = DropdownHeader

export default Dropdown
export { Dropdown }
