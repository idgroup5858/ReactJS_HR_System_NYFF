import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Alert, { type AlertVariant } from './Alert'

interface ToastItem {
  id: number
  variant: AlertVariant
  message: ReactNode
}

interface ToastApi {
  success: (message: ReactNode) => void
  error: (message: ReactNode) => void
  warning: (message: ReactNode) => void
  info: (message: ReactNode) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const DURATION: Record<AlertVariant, number> = {
  success: 3000,
  info: 3500,
  primary: 3500,
  warning: 6000,
  danger: 6000,
}

/** Ekran burchagida qisqa xabarlar (saqlandi, xato …). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const remove = useCallback((id: number) => setItems((prev) => prev.filter((item) => item.id !== id)), [])

  const push = useCallback(
    (variant: AlertVariant, message: ReactNode) => {
      const id = nextId.current++
      setItems((prev) => [...prev.slice(-3), { id, variant, message }])
      window.setTimeout(() => remove(id), DURATION[variant])
    },
    [remove],
  )

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push('success', message),
      error: (message) => push('danger', message),
      warning: (message) => push('warning', message),
      info: (message) => push('info', message),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[1200] flex flex-col items-end gap-2 sm:left-auto sm:w-96">
          {items.map((item) => (
            // Qorong'i temada "soft" fon shaffof — ostiga sirt rangi qo'yiladi.
            <div key={item.id} className="pointer-events-auto w-full animate-toast-in rounded-xl bg-surface shadow-pop">
              <Alert variant={item.variant} dismissible onClose={() => remove(item.id)}>
                {item.message}
              </Alert>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('ToastProvider topilmadi')
  return ctx
}
