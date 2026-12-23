import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarCheck2, Pencil, Printer } from 'lucide-react'
import { Alert, Badge, Button, Card, Drawer, Form, PaginationBar, Skeleton, Table } from '../../ui'
import {
  attendanceApi,
  errorText,
  type AttendanceDay,
  type SalaryCalc,
  type Segment,
  type Staff,
  type StaffAttendance,
} from '../../api'
import { useAsync, usePaged } from '../../lib/hooks'
import { useCentral } from '../../layout/central'
import {
  formatDate,
  formatDuration,
  formatDurationWords,
  formatMoney,
  formatNumber,
  isoWeekday,
  monthStart,
  shortTime,
  currentMonth,
  todayTashkent,
} from '../../lib/format'
import {
  AttendanceStatusBadge,
  DateRangeFields,
  DayStatusBadge,
  InfoRow,
  PayHint,
  StaffAvatar,
  StaffPhoto,
} from '../../components/common'
import { td, WEEKDAYS } from '../../i18n/enums'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'

const DAYS_PER_PAGE = 10

function SegmentRow({ segment }: { segment: Segment }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="tnum font-medium text-fg">
        {segment.in ? shortTime(segment.in.time) : '—'} → {segment.out ? shortTime(segment.out.time) : '…'}
      </span>
      {segment.isLeave && <Badge bg="info">{t('Ruxsat')}</Badge>}
      {segment.isOvertime && <Badge bg="info">{t("Qo'shimcha")}</Badge>}
      {(segment.planIn || segment.planOut) && !segment.isLeave && (
        <span className="text-[11px] text-subtle tnum">
          ({t('reja')} {segment.planIn ?? '—'}–{segment.planOut ?? '—'})
        </span>
      )}
      {segment.lateSeconds > 0 && (
        <Badge bg="danger">{t('kechikdi {d}', { d: formatDurationWords(segment.lateSeconds) })}</Badge>
      )}
      {segment.earlySeconds > 0 && (
        <Badge bg="warning">{t('erta ketdi {d}', { d: formatDurationWords(segment.earlySeconds) })}</Badge>
      )}
    </div>
  )
}

function DayRow({ day }: { day: AttendanceDay }) {
  const weekday = WEEKDAYS[isoWeekday(day.date) - 1]
  const hasSegments = day.segments.length > 0
  return (
    <tr className={cn(!day.isWorkDay && 'bg-surface-2/50')}>
      <td className="whitespace-nowrap tnum">
        <p className="font-medium text-fg">{formatDate(day.date).slice(0, 5)}</p>
        <p className="text-[11px] text-subtle">{weekday?.short}</p>
      </td>
      <td>
        <DayStatusBadge status={day.status} />
        {day.leave?.comment && <p className="mt-1 max-w-40 truncate text-[11px] text-subtle">{day.leave.comment}</p>}
      </td>
      <td>
        {hasSegments ? (
          <div className="flex flex-col gap-1.5">
            {day.segments.map((segment, index) => (
              <SegmentRow key={index} segment={segment} />
            ))}
          </div>
        ) : day.events.length ? (
          <div className="flex flex-wrap gap-1">
            {day.events.map((event, index) => (
              <span key={index} className="inline-flex items-center gap-1">
                <span className="text-[11px] tnum text-muted">{shortTime(event.time)}</span>
                <AttendanceStatusBadge status={event.status} label={event.label} />
              </span>
            ))}
          </div>
        ) : (
          <span className="text-subtle">—</span>
        )}
      </td>
      <td className="whitespace-nowrap text-right tnum">
        {day.workSeconds ? formatDuration(day.workSeconds) : <span className="text-subtle">—</span>}
        {day.penaltySeconds > 0 && (
          <p className="text-[11px] text-danger-soft-fg">−{formatDuration(day.penaltySeconds)}</p>
        )}
      </td>
    </tr>
  )
}

/** Jarima ham NYFF admin panelida bo'lsa (`hr`) shu vaqtning o'zi — kechikish va erta ketish — jarimasiz nomlanadi. */
function penaltyTimeLabel(hr: boolean) {
  return hr ? t('Kechikish va erta ketish') : t('Jarima vaqti')
}

function Totals({ data }: { data: StaffAttendance }) {
  const { hr } = useCentral()
  const { totals } = data
  const cards = [
    { label: t('Ishlagan vaqti'), value: formatDuration(totals.workSeconds), tone: 'text-fg' },
    { label: t('Normal vaqt'), value: formatDuration(totals.normalSeconds), tone: 'text-fg' },
    { label: t("Qo'shimcha ish"), value: `${formatDuration(totals.overtimeSeconds)} · ${totals.overtimeCount}`, tone: 'text-info-soft-fg' },
    { label: penaltyTimeLabel(hr), value: formatDuration(totals.penaltySeconds), tone: 'text-danger-soft-fg' },
    { label: t("Reja bo'yicha"), value: formatDuration(totals.planSeconds), tone: 'text-fg' },
    { label: t('Kelgan / ish kunlari'), value: `${totals.presentDays} / ${totals.workDays}`, tone: 'text-success-soft-fg' },
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.label} padded={false} className="p-3">
          <p className="text-[11px] text-muted">{card.label}</p>
          <p className={cn('mt-1 text-[15px] font-semibold tracking-tight tnum', card.tone)}>{card.value}</p>
        </Card>
      ))}
    </div>
  )
}

function SalaryCard({ data, salary }: { data: StaffAttendance; salary: SalaryCalc }) {
  return (
    <Card padded={false}>
      <Card.Header>
        <Card.Title>{t('Oylik hisobi')}</Card.Title>
        <Badge bg={salary.mode === 'fixed' ? 'primary' : 'neutral'}>
          {salary.mode === 'fixed' ? t("Qat'iy oylik") : td('payType', data.plan?.payType)}
        </Badge>
      </Card.Header>
      <Card.Body className="py-2">
        {salary.mode === 'fixed' ? (
          <>
            <InfoRow label={t('Belgilangan oylik')}>{formatMoney(data.staff.salary)}</InfoRow>
            <p className="pb-1 text-[11px] text-subtle">
              {t("Ish rejasi biriktirilmagan — oylik davomatdan hisoblanmaydi, jarima yo'q.")}
            </p>
          </>
        ) : (
          <>
            <InfoRow label={t('Soatlik stavka')}>{formatMoney(salary.hourlyRate)}</InfoRow>
            <InfoRow label={t("Reja bo'yicha")}>{formatMoney(salary.planAmount)}</InfoRow>
            <InfoRow label={t('Ishlangan')}>{formatMoney(salary.earned)}</InfoRow>
            <InfoRow label={t('Jarima')}>
              <span className="text-danger-soft-fg">−{formatNumber(salary.penaltyAmount)}</span>
            </InfoRow>
            <InfoRow label={t("Qo'shimcha ish")}>
              <span className="text-success-soft-fg">+{formatNumber(salary.overtimeAmount)}</span>
            </InfoRow>
          </>
        )}
        <InfoRow label={<span className="font-semibold text-fg">{t('Jami')}</span>} className="mt-1 border-t border-line pt-2">
          <span className="text-[15px] font-semibold text-primary">{formatMoney(salary.total)}</span>
        </InfoRow>
      </Card.Body>
    </Card>
  )
}

/**
 * Chop etish uchun profil: `body` ga to'g'ridan-to'g'ri portal (print CSS faqat shuni qoldiradi).
 * `salary` — `null` bo'lsa oylik qatorlari chiqmaydi.
 */
function PrintProfile({
  data,
  salary,
  from,
  to,
}: {
  data: StaffAttendance
  salary: SalaryCalc | null
  from: string
  to: string
}) {
  const { hr } = useCentral()
  const { staff, plan, totals } = data
  const rows: [string, string][] = [
    [t('Tabel raqami'), String(staff.employeeNo)],
    [t('Telefon'), staff.phone ?? '—'],
    [t("Tug'ilgan sana"), formatDate(staff.birthDate)],
    [t('Jinsi'), td('gender', staff.gender)],
    [t('Manzil'), staff.address ?? '—'],
    [t('Ish rejasi'), plan ? `${plan.name} (${plan.checkIn ?? '—'}–${plan.checkOut ?? '—'})` : t('Rejasiz')],
  ]
  if (salary) rows.push([t('Oylik maosh'), formatMoney(staff.salary)])
  return createPortal(
    <div className="print-area" style={{ fontFamily: 'Inter, sans-serif', fontSize: 12 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', borderBottom: '1px solid #ccc', paddingBottom: 12 }}>
        {staff.hasPhoto && <StaffAvatar staff={staff} size="xl" />}
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>{staff.fullName}</h1>
          <p>
            {t('Davr')}: {formatDate(from)} — {formatDate(to)}
          </p>
        </div>
      </div>
      <table style={{ width: '100%', marginTop: 12, borderCollapse: 'collapse' }}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <td style={{ padding: '4px 0', color: '#555', width: '40%' }}>{label}</td>
              <td style={{ padding: '4px 0', fontWeight: 600 }}>{value}</td>
            </tr>
          ))}
          <tr>
            <td style={{ padding: '4px 0', color: '#555' }}>{t('Ishlagan vaqti')}</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{formatDuration(totals.workSeconds)}</td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#555' }}>{t('Kelgan / ish kunlari')}</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>
              {totals.presentDays} / {totals.workDays}
            </td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#555' }}>{penaltyTimeLabel(hr)}</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{formatDuration(totals.penaltySeconds)}</td>
          </tr>
          {salary && (
            <tr>
              <td style={{ padding: '4px 0', color: '#555' }}>{t('Jami oylik')}</td>
              <td style={{ padding: '4px 0', fontWeight: 700 }}>{formatMoney(salary.total)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>,
    document.body,
  )
}

/**
 * Xodimning davomati va oylik hisobi (sana oralig'i bo'yicha). Xodimlar ro'yxatidan va
 * ishdan bo'shatilganlar tarixidan ochiladi. Oylik NYFF admin panelida bo'lsa — faqat davomat.
 */
export default function StaffAttendanceDrawer({
  staff,
  onHide,
  onEdit,
}: {
  staff: Staff | null
  onHide: () => void
  onEdit?: (staff: Staff) => void
}) {
  const { hr } = useCentral()
  const today = todayTashkent()
  const [from, setFrom] = useState(monthStart(currentMonth()))
  const [to, setTo] = useState(today)
  const [includeLeave, setIncludeLeave] = useState(false)
  const [printing, setPrinting] = useState(false)

  useEffect(() => {
    // Bo'shatilgan xodim uchun oxirgi ishlagan oyini ko'rsatamiz.
    if (staff?.status === 'dismissed' && staff.dismissedAt) {
      const end = staff.dismissedAt.slice(0, 10)
      setTo(end)
      setFrom(`${end.slice(0, 7)}-01`)
    } else {
      setFrom(monthStart(currentMonth()))
      setTo(today)
    }
  }, [staff, today])

  const report = useAsync(
    () => (staff ? attendanceApi.staff(staff.id, from, to, includeLeave) : Promise.resolve(undefined)),
    [staff?.id, from, to, includeLeave, hr],
  )

  useEffect(() => {
    if (!printing) return
    const done = () => setPrinting(false)
    window.addEventListener('afterprint', done)
    const timer = window.setTimeout(() => window.print(), 150)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', done)
    }
  }, [printing])

  // Boshqa xodim ochilganda oldingisining ma'lumoti bir lahza ham ko'rinmasin.
  const data = report.data && report.data.staff.id === staff?.id ? report.data : undefined
  const salary = hr ? null : (data?.salary ?? null)
  // Yangi kun tepada; xodim tizimda bo'lmagan kunlar ko'rsatilmaydi; uzun oraliq sahifalanadi
  const days = useMemo(() => (data ? data.days.filter((day) => day.status !== 'inactive').reverse() : []), [data])
  const dayPages = usePaged(days, DAYS_PER_PAGE, `${staff?.id}|${from}|${to}`)

  return (
    <Drawer
      show={staff !== null}
      onHide={onHide}
      size="xl"
      title={
        staff && (
          <span className="flex items-center gap-2.5">
            <StaffAvatar staff={staff} size="sm" zoomable />
            <span className="truncate">{staff.fullName}</span>
          </span>
        )
      }
      subtitle={
        staff && (
          <span className="tnum">
            №{staff.employeeNo} · {staff.plan?.name ?? t('Rejasiz')}
            {staff.status === 'dismissed' && ` · ${t("Ishdan bo'shatilgan")} ${formatDate(staff.dismissedAt)}`}
          </span>
        )
      }
      actions={
        <>
          {onEdit && staff?.status === 'active' && (
            <Button size="sm" variant="outline-secondary" onClick={() => staff && onEdit(staff)}>
              <Pencil />
              <span className="hidden sm:inline">{t('Tahrirlash')}</span>
            </Button>
          )}
          <Button size="sm" variant="outline-secondary" disabled={!data} onClick={() => setPrinting(true)}>
            <Printer />
            <span className="hidden sm:inline">{t('Chop etish')}</span>
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <DateRangeFields
            from={from}
            to={to}
            onChange={(nextFrom, nextTo) => {
              if (nextFrom) setFrom(nextFrom)
              if (nextTo) setTo(nextTo)
            }}
          />
          <Form.Check
            type="switch"
            id="includeLeave"
            label={t('Ruxsat kunlari bilan')}
            checked={includeLeave}
            onChange={(e) => setIncludeLeave(e.target.checked)}
          />
        </div>

        {report.error ? <Alert variant="danger">{errorText(report.error)}</Alert> : null}

        {!data ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-40" />
            <Skeleton className="h-64" />
          </div>
        ) : (
          <>
            <div
              className={cn(
                'grid gap-3',
                salary ? 'lg:grid-cols-[150px_minmax(0,1fr)_300px]' : 'sm:grid-cols-[150px_minmax(0,1fr)]',
              )}
            >
              <StaffPhoto staff={data.staff} className="max-w-36 self-start lg:max-w-none" />
              {salary ? (
                <>
                  <Totals data={data} />
                  <SalaryCard data={data} salary={salary} />
                </>
              ) : (
                <div className="flex flex-col gap-3">
                  <Totals data={data} />
                  <PayHint />
                </div>
              )}
            </div>

            {data.plan && (
              <Card padded={false} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                    <CalendarCheck2 className="size-3.5 text-primary" />
                    {data.plan.name}
                  </span>
                  <span>
                    {t('Ish')}: <b className="text-fg tnum">{data.plan.checkIn ?? '—'}–{data.plan.checkOut ?? '—'}</b>
                  </span>
                  {data.plan.breakStart && (
                    <span>
                      {t('Abet')}: <b className="text-fg tnum">{data.plan.breakStart}–{data.plan.breakEnd ?? '—'}</b>
                    </span>
                  )}
                  <span className="flex gap-0.5">
                    {WEEKDAYS.map((day) => (
                      <span
                        key={day.value}
                        className={cn(
                          'inline-flex h-5 min-w-6 items-center justify-center rounded px-1 text-[10px] font-semibold',
                          data.plan?.workDays.includes(day.value)
                            ? 'bg-primary-soft text-primary-soft-fg'
                            : 'bg-surface-2 text-subtle',
                        )}
                      >
                        {day.short}
                      </span>
                    ))}
                  </span>
                </div>
              </Card>
            )}

            <Table>
              <thead>
                <tr>
                  <th>{t('Sana')}</th>
                  <th>{t('Holat')}</th>
                  <th>{t('Kelib-ketish')}</th>
                  <th className="text-right">{t('Vaqt')}</th>
                </tr>
              </thead>
              <tbody>
                {dayPages.pageItems.map((day) => (
                  <DayRow key={day.date} day={day} />
                ))}
              </tbody>
            </Table>
            {dayPages.paged && (
              <PaginationBar page={dayPages.page} limit={DAYS_PER_PAGE} total={dayPages.total} onChange={dayPages.setPage} />
            )}
          </>
        )}
      </div>
      {printing && data && <PrintProfile data={data} salary={salary} from={from} to={to} />}
    </Drawer>
  )
}
