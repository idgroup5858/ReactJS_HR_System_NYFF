import { createContext, useContext, useEffect, useMemo, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { t } from '../i18n'

/** `Modal.Header closeButton` yopish funksiyasini shu kontekstdan oladi. */
const ModalContext = createContext<{ onHide?: () => void }>({})

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[min(1100px,95vw)]',
}

/** Ochiq modallar soni: ichma-ich modal yopilganda skroll qulfi to'g'ri qaytsin. */
let openCount = 0

/**
 * Yengil modal: portal orqali `body` ga chiqadi, Escape bilan yopiladi,
 * ochiq turganda sahifa skroll qilinmaydi va fokus dialog ichida ushlab turiladi.
 * API react-bootstrap bilan bir xil: `show`, `onHide`, `centered`, `size`.
 */
function Modal({
  show,
  onHide,
  centered = true,
  size = 'md',
  backdrop = true,
  scrollable = false,
  className,
  contentClassName,
  children,
}: {
  show: boolean
  onHide?: () => void
  centered?: boolean
  size?: keyof typeof sizes
  backdrop?: boolean | 'static'
  scrollable?: boolean
  className?: string
  contentClassName?: string
  children?: ReactNode
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const restoreFocusRef = useRef<Element | null>(null)
  const ctx = useMemo(() => ({ onHide }), [onHide])

  // Chaqiruvchilar `onHide` ni inline funksiya qilib beradi (har renderda yangi) —
  // effekt unga bog'lansa fokus har harfda birinchi inputga qaytadi, shuning uchun ref.
  const onHideRef = useRef(onHide)
  useEffect(() => {
    onHideRef.current = onHide
  }, [onHide])

  useEffect(() => {
    if (!show) return

    restoreFocusRef.current = document.activeElement
    const myLevel = ++openCount

    const onKeyDown = (e: KeyboardEvent) => {
      if (myLevel !== openCount) return // faqat eng ustki modal javob beradi
      if (e.key === 'Escape') {
        e.stopPropagation()
        onHideRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`

    const focusTimer = window.setTimeout(() => {
      const target = dialogRef.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), textarea, select, button',
      )
      target?.focus()
    }, 40)

    return () => {
      openCount--
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      window.clearTimeout(focusTimer)
      ;(restoreFocusRef.current as HTMLElement | null)?.focus?.()
    }
  }, [show])

  if (!show) return null

  return createPortal(
    <div
      className={cn(
        // Markazlash `my-auto` bilan: joy bo'lsa o'rtada, sig'masa tepadan boshlanib skroll bo'ladi.
        'fixed inset-0 z-[1080] flex items-start justify-center overflow-y-auto p-4 sm:p-6',
        !centered && 'pt-[8vh]',
        className,
      )}
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-overlay backdrop-blur-[2px] animate-fade-in"
        onClick={backdrop === true ? () => onHide?.() : undefined}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative z-10 w-full animate-slide-up rounded-2xl border border-line-card bg-surface shadow-pop',
          centered && 'my-auto',
          sizes[size] ?? sizes.md,
          scrollable && 'flex max-h-[85vh] flex-col',
          contentClassName,
        )}
      >
        <ModalContext.Provider value={ctx}>{children}</ModalContext.Provider>
      </div>
    </div>,
    document.body,
  )
}

function ModalHeader({
  closeButton,
  onHide,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'> & { closeButton?: boolean; onHide?: () => void }) {
  const ctx = useContext(ModalContext)
  const close = onHide ?? ctx.onHide
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-line px-5 py-4', className)} {...props}>
      <div className="min-w-0 flex-1">{children}</div>
      {closeButton && (
        <button
          type="button"
          aria-label={t('Yopish')}
          onClick={() => close?.()}
          className="-mr-1 -mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

function ModalTitle({ className, children, ...props }: ComponentPropsWithoutRef<'h3'>) {
  return (
    <h3 className={cn('text-[15px] font-semibold text-fg nyff:text-base', className)} {...props}>
      {children}
    </h3>
  )
}

function ModalBody({ className, children, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div className={cn('px-5 py-4 text-[13px] text-muted', className)} {...props}>
      {children}
    </div>
  )
}

function ModalFooter({ className, children, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-2/60 px-5 py-3.5 rounded-b-2xl',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

Modal.Header = ModalHeader
Modal.Title = ModalTitle
Modal.Body = ModalBody
Modal.Footer = ModalFooter

export default Modal
export { Modal }
