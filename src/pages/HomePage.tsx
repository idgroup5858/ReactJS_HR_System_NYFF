import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlarmClock, CalendarOff, LayoutDashboard, Palmtree, UserCheck, UserX, Users } from 'lucide-react'
import { Alert, Button, Card, EmptyState, Form, PageHeader, PaginationBar, Skeleton, Table } from '../ui'
import { attendanceApi, errorText, type SummaryPoint, type TodayItem } from '../api'
import { useAsync, usePaged } from '../lib/hooks'
import { addDays, formatDate, formatDurationWords, shortTime, todayTashkent } from '../lib/format'
import { DayStatusBadge, StatTile, type TileTone } from '../components/common'
import { cn } from '../lib/cn'
import { t } from '../i18n'

type Filter = 'all' | 'present' | 'absent' | 'late' | 'leave'

const ROWS_PER_PAGE = 15

const FILTERS: Record<Filter, (item: TodayItem) => boolean> = {
  all: () => true,
  present: (item) => item.firstIn !== null,
  absent: (item) => item.status === 'absent',
  late: (item) => item.status === 'late' || item.lateSeconds > 0,
  leave: (item) => item.status === 'leave',
}

/** So'nggi kunlar grafigi: har kun uchun keldi / kechikdi / kelmadi ustunlari (kutubxonasiz). */
function SummaryChart({ points }: { points: SummaryPoint[] }) {
  const max = Math.max(1, ...points.map((p) => p.present + p.absent))
  const series = [
    { key: 'present' as const, label: t('Keldi'), className: 'bg-success' },
    { key: 'late' as const, label: t('Kechikdi'), className: 'bg-warning' },
    { key: 'absent' as const, label: t('Kelmadi'), className: 'bg-danger/80' },
  ]

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-3">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
            <span className={cn('size-2.5 rounded-sm', s.className)} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="flex h-48 items-end gap-1.5 sm:gap-3">
        {points.map((point) => (
          <div key={point.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              {series.map((s) => (
                <div
                  key={s.key}
                  title={`${formatDate(point.date)} — ${s.label}: ${point[s.key]}`}
                  className={cn('w-full max-w-4 rounded-t-[4px] transition-opacity group-hover:opacity-80', s.className)}
                  style={{ height: `${Math.max(point[s.key] ? 3 : 0, (point[s.key] / max) * 100)}%` }}
                />
              ))}
            </div>
            <span className="text-[10px] text-subtle tnum">{formatDate(point.date).slice(0, 5)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function HomePage() {
  const today = todayTashkent()
  const [date, setDate] = useState(today)
  const [filter, setFilter] = useState<Filter>('all')

  const report = useAsync(() => attendanceApi.today(date), [date])
  const summary = useAsync(() => attendanceApi.summary(addDays(today, -9), today), [today])

  const items = useMemo(() => (report.data?.items ?? []).filter(FILTERS[filter]), [report.data, filter])
  const pages = usePaged(items, ROWS_PER_PAGE, `${date}|${filter}`)

  const tiles: { key: Filter; label: string; value: number | undefined; icon: typeof Users; tone: TileTone }[] = [
    { key: 'all', label: t('Jami xodimlar'), value: report.data?.totalStaff, icon: Users, tone: 'primary' },
    { key: 'present', label: t('Kelganlar'), value: report.data?.present, icon: UserCheck, tone: 'success' },
    { key: 'absent', label: t('Kelmaganlar'), value: report.data?.absent, icon: UserX, tone: 'danger' },
    { key: 'late', label: t('Kechikkanlar'), value: report.data?.late, icon: AlarmClock, tone: 'warning' },
    { key: 'leave', label: t('Ruxsatda'), value: report.data?.onLeave, icon: Palmtree, tone: 'info' },
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={LayoutDashboard}
        title={t('Bosh sahifa')}
        description={date === today ? t('Bugungi davomat holati') : t('{date} kungi davomat', { date: formatDate(date) })}
        actions={
          <Form.Control
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="w-40"
            aria-label={t('Sana')}
          />
        }
      />

      {report.error ? <Alert variant="danger">{errorText(report.error)}</Alert> : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((tile) =>
          tile.value === undefined ? (
            <Skeleton key={tile.key} className="h-[118px] rounded-card" />
          ) : (
            <StatTile
              key={tile.key}
              icon={tile.icon}
              label={tile.label}
              value={tile.value}
              tone={tile.tone}
              active={filter === tile.key}
              onClick={() => setFilter(tile.key)}
            />
          ),
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card padded={false} className="min-w-0">
          <Card.Header>
            <div>
              <Card.Title>{tiles.find((tile) => tile.key === filter)?.label}</Card.Title>
              <Card.Subtitle className="mt-0.5">{formatDate(date)}</Card.Subtitle>
            </div>
            {filter !== 'all' && (
              <Button size="xs" variant="ghost" onClick={() => setFilter('all')}>
                {t("Hammasini ko'rsatish")}
              </Button>
            )}
          </Card.Header>
          {report.loading && !report.data ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-8" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={CalendarOff}
                title={t("Ro'yxat bo'sh")}
                description={
                  report.data?.totalStaff === 0 ? (
                    <>
                      {t("Hali xodim qo'shilmagan.")}{' '}
                      <Link to="/staff" className="text-primary hover:underline">
                        {t("Xodim qo'shish")}
                      </Link>
                    </>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <Table responsive={false}>
              <thead>
                <tr>
                  <th>{t('Xodim')}</th>
                  <th className="hidden md:table-cell">{t('Ish rejasi')}</th>
                  <th>{t('Holat')}</th>
                  <th>{t('Keldi')}</th>
                  <th>{t('Ketdi')}</th>
                  <th className="hidden sm:table-cell">{t('Kechikish')}</th>
                </tr>
              </thead>
              <tbody>
                {pages.pageItems.map((item) => (
                  <tr key={item.staffId}>
                    <td>
                      <p className="font-medium text-fg">{item.fullName}</p>
                      <p className="text-[11px] text-subtle tnum">№{item.employeeNo}</p>
                    </td>
                    <td className="hidden text-muted md:table-cell">{item.planName ?? t('Rejasiz')}</td>
                    <td>
                      <DayStatusBadge status={item.status} />
                    </td>
                    <td className="tnum">{shortTime(item.firstIn)}</td>
                    <td className="tnum">{shortTime(item.lastOut)}</td>
                    <td className="hidden sm:table-cell">
                      {item.lateSeconds > 0 ? (
                        <span className="text-warning-soft-fg">{formatDurationWords(item.lateSeconds)}</span>
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          {pages.paged && (
            <PaginationBar
              page={pages.page}
              limit={ROWS_PER_PAGE}
              total={pages.total}
              onChange={pages.setPage}
              className="mt-0 border-t border-line px-4 py-3"
            />
          )}
        </Card>

        <Card padded={false} className="min-w-0 self-start">
          <Card.Header>
            <div>
              <Card.Title>{t("So'nggi 10 kun")}</Card.Title>
              <Card.Subtitle className="mt-0.5">{t('Kunlik davomat')}</Card.Subtitle>
            </div>
          </Card.Header>
          <Card.Body>
            {summary.data ? (
              <SummaryChart points={summary.data} />
            ) : summary.error ? (
              <Alert variant="danger">{errorText(summary.error)}</Alert>
            ) : (
              <Skeleton className="h-56" />
            )}
          </Card.Body>
        </Card>
      </div>
    </div>
  )
}
