import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../lib/cn'

/**
 * Hover/fokusda `content` ni portalda ko'rsatadi. Joylashuv `fixed` hisoblanadi,
 * shuning uchun kesuvchi konteynerlarga bog'liq emas.
 */
function Tooltip({
  content,
  placement = 'top',
  delay = 80,
  className,
  children,
}: {
  content: ReactNode
  placement?: 'top' | 'bottom' | 'left' | 'right'
  delay?: number
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const anchorRef = useRef<HTMLSpanElement>(null)
  const floatRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | undefined>(undefined)

  const show = useCallback(() => {
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setOpen(true), delay)
  }, [delay])

  const hide = useCallback(() => {
    window.clearTimeout(timerRef.current)
    setOpen(false)
    setPos(null)
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    const anchor = anchorRef.current
    const float = floatRef.current
    if (!anchor || !float) return

    const a = anchor.getBoundingClientRect()
    const f = float.getBoundingClientRect()
    const gap = 8
    const margin = 8

    let top: number
    let left: number
    switch (placement) {
      case 'bottom':
        top = a.bottom + gap
        left = a.left + a.width / 2 - f.width / 2
        break
      case 'left':
        top = a.top + a.height / 2 - f.height / 2
        left = a.left - f.width - gap
        break
      case 'right':
        top = a.top + a.height / 2 - f.height / 2
        left = a.right + gap
        break
      default:
        top = a.top - f.height - gap
        left = a.left + a.width / 2 - f.width / 2
    }

    left = Math.min(Math.max(margin, left), window.innerWidth - f.width - margin)
    top = Math.min(Math.max(margin, top), window.innerHeight - f.height - margin)
    setPos({ top, left })
  }, [open, placement])

  if (content == null || content === '') return <>{children}</>

  return (
    <>
      <span
        ref={anchorRef}
        className="inline-flex"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      {open &&
        createPortal(
          <div
            ref={floatRef}
            style={{
              position: 'fixed',
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              visibility: pos ? 'visible' : 'hidden',
            }}
            className="pointer-events-none z-[1100] animate-pop-in"
          >
            <div
              role="tooltip"
              className={cn(
                'max-w-xs rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs text-fg shadow-pop',
                className,
              )}
            >
              {content}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default Tooltip
export { Tooltip }
