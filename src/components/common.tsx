import { useEffect, useState, type ElementType, type ReactNode } from 'react'
import { UserRound, ZoomIn } from 'lucide-react'
import { cn } from '../lib/cn'
import { Alert, Badge, Card, Form, usePhotoViewer } from '../ui'
import type { BadgeTone } from '../ui/Badge'
import { staffApi, type AttendanceStatus, type DayStatus, type DeviceSyncStatus } from '../api'
import { td } from '../i18n/enums'
import { formatNumber, parseMoney } from '../lib/format'
import { t } from '../i18n'

type PhotoStaff = { id: number; firstName?: string; lastName?: string; fullName?: string; hasPhoto?: boolean; photoVersion?: number }

const staffName = (staff: PhotoStaff) => staff.fullName || `${staff.lastName ?? ''} ${staff.firstName ?? ''}`.trim()

/** Rasm yuklanmasa (fayl o'chgan va h.k.) bosh harflarga qaytish uchun. */
function usePhotoFailed(staff: PhotoStaff) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [staff.id, staff.photoVersion])
  return [failed, () => setFailed(true)] as const
}

/** Xodim rasmi (bo'lmasa — bosh harflar). `zoomable` — bosilsa katta ko'rinishda ochiladi. */
export function StaffAvatar({
  staff,
  size = 'md',
  zoomable = false,
  className,
}: {
  staff: PhotoStaff
  size?: 'sm' | 'md' | 'lg' | 'xl'
  zoomable?: boolean
  className?: string
}) {
  const openPhoto = usePhotoViewer()
  const [failed, onError] = usePhotoFailed(staff)
  const sizes = { sm: 'size-7 text-[10px]', md: 'size-9 text-xs', lg: 'size-14 text-base', xl: 'size-24 text-2xl' }
  const name = staffName(staff)
  const initials =
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || '?'

  if (staff.hasPhoto && !failed) {
    const image = (
      <img
        src={staffApi.photoUrl(staff)}
        alt=""
        loading="lazy"
        onError={onError}
        className={cn('shrink-0 rounded-lg border border-line bg-surface-2 object-cover', sizes[size], className)}
      />
    )
    if (!zoomable) return image
    return (
      <button
        type="button"
        aria-label={t('Rasmni kattalashtirish')}
        onClick={(e) => {
          // Jadval qatoridagi bosish (xodim kartasini ochish) ishlamasin
          e.stopPropagation()
          openPhoto({ src: staffApi.photoUrl(staff), title: name })
        }}
        className="shrink-0 cursor-zoom-in rounded-lg transition hover:opacity-85"
      >
        {image}
      </button>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 font-semibold text-muted',
        sizes[size],
        className,
      )}
    >
      {initials === '?' ? <UserRound className="size-1/2" /> : initials}
    </span>
  )
}

/** Xodim kartasidagi katta portret (3:4); bosilsa to'liq o'lchamda ochiladi. */
export function StaffPhoto({ staff, className }: { staff: PhotoStaff; className?: string }) {
  const openPhoto = usePhotoViewer()
  const [failed, onError] = usePhotoFailed(staff)

  if (!staff.hasPhoto || failed) {
    return (
      <div
        className={cn(
          'flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-line bg-surface-2 text-subtle',
          className,
        )}
      >
        <UserRound className="size-8" />
        <span className="text-[11px]">{t("Rasm yo'q")}</span>
      </div>
    )
  }
  return (
    <button
      type="button"
      aria-label={t('Rasmni kattalashtirish')}
      onClick={() => openPhoto({ src: staffApi.photoUrl(staff), title: staffName(staff) })}
      className={cn(
        'group relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-card border border-line bg-surface-2 shadow-soft',
        className,
      )}
    >
      <img
        src={staffApi.photoUrl(staff)}
        alt=""
        onError={onError}
        className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
      />
      <span className="absolute bottom-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-md bg-black/55 text-white opacity-0 transition group-hover:opacity-100">
        <ZoomIn className="size-4" />
      </span>
    </button>
  )
}

const TILE_TONES = {
  primary: 'text-primary-soft-fg bg-primary-soft border-primary/20',
  success: 'text-success-soft-fg bg-success-soft border-success/20',
  warning: 'text-warning-soft-fg bg-warning-soft border-warning/25',
  danger: 'text-danger-soft-fg bg-danger-soft border-danger/20',
  info: 'text-info-soft-fg bg-info-soft border-info/20',
  neutral: 'text-muted bg-surface-2 border-line',
}

export type TileTone = keyof typeof TILE_TONES

/** Bitta ko'rsatkich kartasi (ERP dagi StatCard uslubida). */
export function StatTile({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  tone = 'primary',
  active = false,
  onClick,
}: {
  icon: ElementType
  label: ReactNode
  value: ReactNode
  unit?: ReactNode
  hint?: ReactNode
  tone?: TileTone
  active?: boolean
  onClick?: () => void
}) {
  const clickable = Boolean(onClick)
  return (
    <Card
      as={clickable ? 'button' : 'div'}
      padded={false}
      hoverable={clickable}
      onClick={onClick}
      className={cn(
        'w-full p-4 text-left',
        clickable && 'cursor-pointer',
        active && 'border-primary/50 ring-4 ring-[var(--ring)]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn('inline-flex size-8 items-center justify-center rounded-lg border', TILE_TONES[tone])}>
          <Icon className="size-4" />
        </span>
        {hint && <span className="text-[10px] uppercase tracking-wider text-subtle">{hint}</span>}
      </div>
      <p className="mt-3 truncate text-lg font-semibold tracking-tight tabular-nums text-fg">
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-subtle">{unit}</span>}
      </p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </Card>
  )
}

const DAY_TONES: Record<DayStatus, BadgeTone> = {
  present: 'success',
  late: 'warning',
  absent: 'danger',
  leave: 'info',
  dayOff: 'neutral',
  future: 'neutral',
  noPlan: 'primary',
  inactive: 'neutral',
}

export function DayStatusBadge({ status }: { status: DayStatus }) {
  return (
    <Badge bg={DAY_TONES[status]} dot>
      {td('dayStatus', status)}
    </Badge>
  )
}

/** Oylik jadval katagi rangi. */
export const DAY_CELL: Record<DayStatus, string> = {
  present: 'bg-success text-white',
  late: 'bg-warning text-[oklch(0.25_0.06_72)]',
  absent: 'bg-danger text-white',
  leave: 'bg-info text-white',
  dayOff: 'bg-surface-3 text-subtle',
  future: 'bg-surface-2 text-subtle',
  noPlan: 'bg-primary-soft text-primary-soft-fg',
  // Xodim hali qo'shilmagan / bo'shatilgan — deyarli ko'rinmas
  inactive: 'bg-transparent text-subtle border border-dashed border-line',
}

const IN_STATUSES: AttendanceStatus[] = ['checkIn', 'breakIn', 'overtimeIn']

export function isInStatus(status: AttendanceStatus) {
  return IN_STATUSES.includes(status)
}

export function AttendanceStatusBadge({ status, label }: { status: AttendanceStatus; label?: string | null }) {
  const tone: BadgeTone = status.startsWith('overtime') ? 'info' : isInStatus(status) ? 'success' : 'warning'
  return <Badge bg={tone}>{label || td('attendanceStatus', status)}</Badge>
}

const SYNC_TONES: Record<DeviceSyncStatus, BadgeTone> = { ok: 'success', pending: 'warning', error: 'danger' }

export function SyncStatusBadge({ status }: { status: DeviceSyncStatus }) {
  return (
    <Badge bg={SYNC_TONES[status]} dot>
      {td('deviceSyncStatus', status)}
    </Badge>
  )
}

/** Pul kiritish maydoni: "1 250 000" ko'rinishida, qiymat — son. */
export function MoneyInput({
  value,
  onChange,
  placeholder = '0',
  isInvalid,
  id,
}: {
  value: number
  onChange: (value: number) => void
  placeholder?: string
  isInvalid?: boolean
  id?: string
}) {
  return (
    <div className="relative">
      <Form.Control
        id={id}
        inputMode="numeric"
        value={value ? formatNumber(value) : ''}
        placeholder={placeholder}
        isInvalid={isInvalid}
        onChange={(e) => onChange(parseMoney(e.target.value))}
        className="pr-12 tnum"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-subtle">
        {t("so'm")}
      </span>
    </div>
  )
}

/** Sanalar oralig'i: "dan" — "gacha". */
export function DateRangeFields({
  from,
  to,
  onChange,
  className,
}: {
  from: string
  to: string
  onChange: (from: string, to: string) => void
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <Form.Control
        type="date"
        size="md"
        value={from}
        max={to || undefined}
        aria-label={t('Boshlanish sanasi')}
        onChange={(e) => onChange(e.target.value, to)}
        className="w-[9.5rem]"
      />
      <span className="text-subtle">—</span>
      <Form.Control
        type="date"
        size="md"
        value={to}
        min={from || undefined}
        aria-label={t('Tugash sanasi')}
        onChange={(e) => onChange(from, e.target.value)}
        className="w-[9.5rem]"
      />
    </div>
  )
}

/** Kartadagi sarlavha-qiymat qatori. */
export function InfoRow({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 py-1.5 text-[13px]', className)}>
      <span className="text-muted">{label}</span>
      <span className="min-w-0 text-right font-medium text-fg">{children}</span>
    </div>
  )
}

/** Oylik maydonlari o'rnida: ular endi NYFF admin panelida (`useCentral().hr`). */
export function PayHint({ className }: { className?: string }) {
  return (
    <Alert variant="info" className={className}>
      {t("Oylik va ish rejasi NYFF admin panelida belgilanadi — «HR davomat» bo'limida.")}
    </Alert>
  )
}

/** Jadval yuklanayotganda ko'rsatiladigan qatorlar. */
export function TableSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-card border border-line-card bg-surface p-4 shadow-soft', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="size-8 shrink-0 animate-pulse rounded-lg bg-surface-3" />
          <div className="h-3 flex-1 animate-pulse rounded bg-surface-3" />
          <div className="h-3 w-24 animate-pulse rounded bg-surface-3" />
        </div>
      ))}
    </div>
  )
}
