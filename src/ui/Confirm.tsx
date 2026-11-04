import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import Button, { type ButtonVariant } from './Button'
import { t } from '../i18n'

interface ConfirmOptions {
  title: ReactNode
  message?: ReactNode
  confirmText?: string
  variant?: ButtonVariant
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

/** `await confirm({ title })` — tasdiqlash oynasi (o'chirish va boshqa qaytarilmas amallar). */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>((next) => {
    setOptions(next)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const finish = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }

  const danger = (options?.variant ?? 'danger') === 'danger'

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal show={options !== null} onHide={() => finish(false)} size="sm">
        <Modal.Body className="pt-5">
          <div className="flex items-start gap-3">
            <span
              className={
                danger
                  ? 'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger-soft-fg'
                  : 'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg'
              }
            >
              <AlertTriangle className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-fg">{options?.title}</p>
              {options?.message && <div className="mt-1 text-[13px] text-muted">{options.message}</div>}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => finish(false)}>
            {t('Bekor qilish')}
          </Button>
          <Button variant={options?.variant ?? 'danger'} onClick={() => finish(true)}>
            {options?.confirmText ?? t('Tasdiqlash')}
          </Button>
        </Modal.Footer>
      </Modal>
    </ConfirmContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('ConfirmProvider topilmadi')
  return ctx
}
