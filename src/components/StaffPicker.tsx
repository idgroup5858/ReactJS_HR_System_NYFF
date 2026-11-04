import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '../lib/cn'
import { SearchField, Spinner } from '../ui'
import { staffApi, type Staff } from '../api'
import { useAsync, useDebounced } from '../lib/hooks'
import { StaffAvatar } from './common'
import { t } from '../i18n'

/**
 * Xodimni tanlash: qidiruv + natijalar ro'yxati. Tanlangani yuqorida ko'rinadi.
 * Faqat faol xodimlar ichidan qidiriladi.
 */
export default function StaffPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: Staff | null
  onChange: (staff: Staff | null) => void
  disabled?: boolean
}) {
  const [search, setSearch] = useState('')
  const query = useDebounced(search)
  const { data, loading } = useAsync(
    () => staffApi.list({ search: query, status: 'active', page: 1, limit: 8 }),
    [query],
  )

  if (value) {
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-primary/40 bg-primary-soft px-2.5 py-2">
        <StaffAvatar staff={value} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-fg">{value.fullName}</p>
          <p className="text-[11px] text-subtle">
            {t('Tabel')} №{value.employeeNo}
          </p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t('Tanlovni bekor qilish')}
            className="inline-flex size-7 items-center justify-center rounded-md text-subtle transition hover:bg-surface hover:text-fg"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <SearchField
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch('')}
        placeholder={t('Ism yoki tabel raqami...')}
      />
      <div className="max-h-56 overflow-y-auto rounded-lg border border-line bg-surface">
        {loading && !data ? (
          <div className="flex justify-center py-4">
            <Spinner size="sm" />
          </div>
        ) : data?.items.length ? (
          data.items.map((staff) => (
            <button
              key={staff.id}
              type="button"
              onClick={() => onChange(staff)}
              className={cn(
                'flex w-full items-center gap-2.5 border-b border-line px-2.5 py-1.5 text-left last:border-0',
                'transition-colors hover:bg-surface-2',
              )}
            >
              <StaffAvatar staff={staff} size="sm" />
              <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{staff.fullName}</span>
              <span className="text-[11px] text-subtle tnum">№{staff.employeeNo}</span>
              <Check className="size-3.5 text-transparent" />
            </button>
          ))
        ) : (
          <p className="px-3 py-4 text-center text-xs text-subtle">{t('Xodim topilmadi')}</p>
        )}
      </div>
    </div>
  )
}
