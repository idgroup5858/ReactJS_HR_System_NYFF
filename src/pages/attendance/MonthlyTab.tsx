import { useState } from 'react'
import { CalendarRange, FileSpreadsheet } from 'lucide-react'
import { Alert, Button, EmptyState, Form, PaginationBar, SearchField, useToast } from '../../ui'
import { attendanceApi, errorText, type DayStatus } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { currentMonth, formatDuration, formatMonth, isoWeekday } from '../../lib/format'
import { exportExcel } from '../../lib/excel'
import { DAY_CELL, TableSkeleton } from '../../components/common'
import { td } from '../../i18n/enums'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'

const LIMIT = 25

const LEGEND: DayStatus[] = ['present', 'late', 'absent', 'leave', 'dayOff', 'noPlan']

/** Excel uchun qisqa belgilar. */
const LETTER: Record<DayStatus, string> = {
  present: '+',
  late: 'K',
  absent: '−',
  leave: 'R',
  dayOff: '',
  future: '',
  noPlan: '•',
  inactive: '',
}

/** Oylik jadval: har xodim × har kun rangli katak. */
export default function MonthlyTab() {
  const toast = useToast()
  const [month, setMonth] = useState(currentMonth())
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const query = useDebounced(search)

  const report = useAsync(() => attendanceApi.monthly({ month, search: query, page, limit: LIMIT }), [month, query, page])

  const exportAll = async () => {
    setExporting(true)
    try {
      const all = await attendanceApi.monthly({ month, search: query, page: 1, limit: 0 })
      if (!all.items.length) {
        toast.warning(t("Eksport uchun ma'lumot yo'q"))
        return
      }
      await exportExcel(
        `davomat_${month}`,
        t('Oylik jadval'),
        all.items.map((row) => {
          const record: Record<string, string | number> = {
            [t('Tabel')]: row.employeeNo,
            [t('Xodim')]: row.fullName,
            [t('Ish rejasi')]: row.planName ?? t('Rejasiz'),
          }
          for (const day of all.days) record[day.slice(8)] = LETTER[row.days[day] ?? 'future']
          record[t('Keldi')] = row.presentDays
          record[t('Kechikdi')] = row.lateDays
          record[t('Kelmadi')] = row.absentDays
          record[t('Ish vaqti')] = formatDuration(row.workSeconds)
          return record
        }),
      )
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setExporting(false)
    }
  }

  const days = report.data?.days ?? []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Form.Control
          type="month"
          value={month}
          max={currentMonth()}
          onChange={(e) => {
            if (!e.target.value) return
            setMonth(e.target.value)
            setPage(1)
          }}
          className="w-44"
          aria-label={t('Oy')}
        />
        <SearchField
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          onClear={() => setSearch('')}
          placeholder={t('Xodim ismi yoki tabel raqami...')}
          className="w-full sm:w-64"
        />
        <Button variant="outline-success" className="sm:ml-auto" loading={exporting} onClick={exportAll}>
          {!exporting && <FileSpreadsheet />}
          {t('Excel')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-xs font-medium text-fg">{formatMonth(month)}</span>
        {LEGEND.map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
            <span className={cn('size-3 rounded-[4px]', DAY_CELL[status])} />
            {td('dayStatus', status)}
          </span>
        ))}
      </div>

      {report.error ? <Alert variant="danger">{errorText(report.error)}</Alert> : null}

      {report.loading && !report.data ? (
        <TableSkeleton />
      ) : !report.data?.items.length ? (
        <EmptyState icon={CalendarRange} title={t('Xodimlar topilmadi')} />
      ) : (
        <>
          <div className="w-full overflow-x-auto rounded-card border border-line-card bg-surface shadow-soft">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  <th className="sticky left-0 z-10 min-w-52 bg-surface-2 px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    {t('Xodim')}
                  </th>
                  {days.map((day) => {
                    const weekend = isoWeekday(day) >= 6
                    return (
                      <th
                        key={day}
                        className={cn(
                          'min-w-7 px-0.5 py-2 text-center text-[10px] font-semibold tnum',
                          weekend ? 'text-danger-soft-fg' : 'text-subtle',
                        )}
                      >
                        {Number(day.slice(8))}
                      </th>
                    )
                  })}
                  <th className="px-2 py-2 text-center text-[10px] font-semibold uppercase text-subtle">{t('Keldi')}</th>
                  <th className="px-2 py-2 text-center text-[10px] font-semibold uppercase text-subtle">{t('Kechikdi')}</th>
                  <th className="px-2 py-2 text-center text-[10px] font-semibold uppercase text-subtle">{t('Kelmadi')}</th>
                  <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase text-subtle">{t('Soat')}</th>
                </tr>
              </thead>
              <tbody>
                {report.data.items.map((row) => (
                  <tr key={row.staffId} className="border-b border-line last:border-0 hover:bg-surface-2/60">
                    <td className="sticky left-0 z-10 bg-surface px-3 py-1.5">
                      <p className="truncate font-medium text-fg">{row.fullName}</p>
                      <p className="text-[10px] text-subtle">
                        №{row.employeeNo} · {row.planName ?? t('Rejasiz')}
                      </p>
                    </td>
                    {days.map((day) => {
                      const status = row.days[day] ?? 'future'
                      return (
                        <td key={day} className="px-0.5 py-1.5 text-center">
                          <span
                            title={`${day.slice(8)} — ${td('dayStatus', status)}`}
                            className={cn('mx-auto block size-5 rounded-[5px]', DAY_CELL[status])}
                          />
                        </td>
                      )
                    })}
                    <td className="px-2 text-center font-medium text-success-soft-fg tnum">{row.presentDays}</td>
                    <td className="px-2 text-center font-medium text-warning-soft-fg tnum">{row.lateDays}</td>
                    <td className="px-2 text-center font-medium text-danger-soft-fg tnum">{row.absentDays}</td>
                    <td className="px-3 text-right text-muted tnum">{formatDuration(row.workSeconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={page} limit={LIMIT} total={report.data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
