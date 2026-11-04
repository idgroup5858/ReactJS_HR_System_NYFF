import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { t } from '../i18n'

const widths = {
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
}

/**
 * O'ngdan chiquvchi panel (xodim tafsilotlari, to'lovlar). Modal bilan bir xil qoidalar:
 * Escape bilan yopiladi, orqa fon skroll qilinmaydi.
 */
function Drawer({
  show,
  onHide,
  title,
  subtitle,
  actions,
  size = 'lg',
  children,
}: {
  show: boolean
  onHide: () => void
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  size?: keyof typeof widths
  children?: ReactNode
}) {
  const onHideRef = useRef(onHide)
  useEffect(() => {
    onHideRef.current = onHide
  }, [onHide])

  useEffect(() => {
    if (!show) return
    const onKeyDown = (e: KeyboardEvent) => {
      // Ichida modal ochiq bo'lsa, Escape avval modalni yopadi.
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]')) onHideRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previous
    }
  }, [show])

  if (!show) return null

  return createPortal(
    <div className="fixed inset-0 z-[1060] flex justify-end" role="presentation">
      <div className="fixed inset-0 bg-overlay backdrop-blur-[2px] animate-fade-in" onClick={onHide} aria-hidden="true" />
      <aside
        className={cn(
          'relative z-10 flex h-full w-full flex-col border-l border-line bg-app shadow-pop animate-slide-in-right',
          widths[size],
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold text-fg nyff:text-base">{title}</h3>
            {subtitle && <div className="mt-0.5 text-xs text-subtle">{subtitle}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <button
              type="button"
              aria-label={t('Yopish')}
              onClick={onHide}
              className="inline-flex size-8 items-center justify-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>,
    document.body,
  )
}

export default Drawer
export { Drawer }
