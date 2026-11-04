import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '../lib/cn'
import { t } from '../i18n'

/** Joriy sahifa atrofida oyna + chetlarda ellipsis bilan sahifa raqamlari. */
function buildPages(page: number, pageCount: number, siblings = 1): (number | string)[] {
  const total = siblings * 2 + 5
  if (pageCount <= total) return Array.from({ length: pageCount }, (_, i) => i + 1)

  const left = Math.max(2, page - siblings)
  const right = Math.min(pageCount - 1, page + siblings)
  const items: (number | string)[] = [1]

  if (left > 2) items.push('left-gap')
  for (let i = left; i <= right; i += 1) items.push(i)
  if (right < pageCount - 1) items.push('right-gap')
  items.push(pageCount)

  return items
}

const cellBase =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium ' +
  'transition-colors duration-150 disabled:pointer-events-none disabled:opacity-35'

/** Sahifalagich. `page` 1 dan boshlanadi; `onChange` yangi sahifa raqamini qaytaradi. */
function Pagination({
  page,
  pageCount: rawPageCount,
  onChange,
  siblings = 1,
  className,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
  siblings?: number
  className?: string
}) {
  const pageCount = Math.max(1, Number(rawPageCount) || 0)

  const go = (next: number) => {
    const clamped = Math.min(Math.max(1, next), pageCount)
    if (clamped !== page) onChange(clamped)
  }

  return (
    <nav
      aria-label={t('Sahifalar')}
      className={cn('inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-soft', className)}
    >
      <button
        type="button"
        aria-label={t('Birinchi sahifa')}
        disabled={page === 1}
        onClick={() => go(1)}
        className={cn(cellBase, 'text-subtle hover:bg-surface-2 hover:text-fg')}
      >
        <ChevronsLeft className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={t('Oldingi sahifa')}
        disabled={page === 1}
        onClick={() => go(page - 1)}
        className={cn(cellBase, 'text-subtle hover:bg-surface-2 hover:text-fg')}
      >
        <ChevronLeft className="size-3.5" />
      </button>

      {buildPages(page, pageCount, siblings).map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            aria-current={item === page ? 'page' : undefined}
            onClick={() => go(item)}
            className={cn(
              cellBase,
              'tnum',
              item === page ? 'bg-primary text-primary-fg shadow-soft' : 'text-muted hover:bg-surface-2 hover:text-fg',
            )}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="px-1 text-xs text-subtle select-none">
            …
          </span>
        ),
      )}

      <button
        type="button"
        aria-label={t('Keyingi sahifa')}
        disabled={page === pageCount}
        onClick={() => go(page + 1)}
        className={cn(cellBase, 'text-subtle hover:bg-surface-2 hover:text-fg')}
      >
        <ChevronRight className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={t('Oxirgi sahifa')}
        disabled={page === pageCount}
        onClick={() => go(pageCount)}
        className={cn(cellBase, 'text-subtle hover:bg-surface-2 hover:text-fg')}
      >
        <ChevronsRight className="size-3.5" />
      </button>
    </nav>
  )
}

/** Jadval tagidagi qator: "Jami N ta" + sahifalagich. */
function PaginationBar({
  page,
  limit,
  total,
  onChange,
  className,
}: {
  page: number
  limit: number
  total: number
  onChange: (page: number) => void
  className?: string
}) {
  return (
    <div className={cn('mt-3 flex flex-wrap items-center justify-between gap-2', className)}>
      <p className="text-xs text-subtle tnum">{t('Jami: {n} ta', { n: total })}</p>
      <Pagination page={page} pageCount={Math.ceil(total / Math.max(1, limit))} onChange={onChange} />
    </div>
  )
}

export default Pagination
export { Pagination, PaginationBar }
