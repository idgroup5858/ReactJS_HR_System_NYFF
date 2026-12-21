import { useState } from 'react'
import { FileSpreadsheet, ScanFace, UserX } from 'lucide-react'
import { Alert, Badge, Button, EmptyState, Form, PaginationBar, SearchField, Table, useToast } from '../../ui'
import { devicesApi, errorText, eventsApi, type AccessEvent } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { formatDate, todayTashkent } from '../../lib/format'
import { exportExcel } from '../../lib/excel'
import { AttendanceStatusBadge, StaffAvatar, TableSkeleton } from '../../components/common'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const LIMIT = 25

/**
 * Xodimning asosiy (terminalga yozilgan) rasmi. Hodisa paytidagi surat faqat Telegramga yuboriladi va
 * yetkazilgach diskdan o'chiriladi — joy tejash uchun.
 */
function EventStaffPhoto({ event }: { event: AccessEvent }) {
  if (!event.staffId) {
    return (
      <span className="inline-flex size-10 items-center justify-center rounded-lg border border-dashed border-line bg-surface-2 text-subtle">
        <UserX className="size-4" />
      </span>
    )
  }
  return (
    <StaffAvatar
      staff={{ id: event.staffId, fullName: event.staffName ?? '', hasPhoto: event.staffHasPhoto, photoVersion: event.staffPhotoVersion }}
      zoomable
      className="size-10"
    />
  )
}

/** Xom hodisalar ro'yxati: kim, qachon, qaysi qurilmada. */
export default function EventsTab() {
  const toast = useToast()
  const today = todayTashkent()
  const [dateFrom, setDateFrom] = useState(today)
  const [dateTo, setDateTo] = useState(today)
  const [search, setSearch] = useState('')
  const [deviceId, setDeviceId] = useState<number | ''>('')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const query = useDebounced(search)

  const devices = useAsync(() => devicesApi.list(), [])
  const events = useAsync(
    () => eventsApi.list({ dateFrom, dateTo, search: query, deviceId, page, limit: LIMIT }),
    [dateFrom, dateTo, query, deviceId, page],
  )

  const exportAll = async () => {
    setExporting(true)
    try {
      const all = await eventsApi.list({ dateFrom, dateTo, search: query, deviceId, page: 1, limit: 0 })
      if (!all.items.length) {
        toast.warning(t("Eksport uchun ma'lumot yo'q"))
        return
      }
      await exportExcel(
        `hodisalar_${dateFrom}_${dateTo}`,
        t('Hodisalar'),
        all.items.map((event) => ({
          [t('Sana')]: formatDate(event.date),
          [t('Vaqt')]: event.time,
          [t('Tabel')]: event.employeeNo,
          [t('Xodim')]: event.staffName ?? t("Noma'lum xodim"),
          [t('Hodisa')]: event.ignored
            ? t('Hisobga olinmadi (tugma bosilmagan)')
            : event.label || td('attendanceStatus', event.status),
          [t('Qurilma')]: event.deviceName,
          [t('Manba')]: td('eventSource', event.source),
        })),
      )
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <Form.Control
            type="date"
            value={dateFrom}
            max={dateTo}
            onChange={(e) => {
              setDateFrom(e.target.value)
              setPage(1)
            }}
            className="w-[9.5rem]"
            aria-label={t('Boshlanish sanasi')}
          />
          <span className="text-subtle">—</span>
          <Form.Control
            type="date"
            value={dateTo}
            min={dateFrom}
            onChange={(e) => {
              setDateTo(e.target.value)
              setPage(1)
            }}
            className="w-[9.5rem]"
            aria-label={t('Tugash sanasi')}
          />
        </div>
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
        <div className="w-full sm:w-48">
          <Form.Select
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value ? Number(e.target.value) : '')
              setPage(1)
            }}
            aria-label={t('Qurilma')}
          >
            <option value="">{t('Barcha qurilmalar')}</option>
            {devices.data?.map((device) => (
              <option key={device.id} value={device.id}>
                {device.name}
              </option>
            ))}
          </Form.Select>
        </div>
        <Button variant="outline-success" className="sm:ml-auto" loading={exporting} onClick={exportAll}>
          {!exporting && <FileSpreadsheet />}
          {t('Excel')}
        </Button>
      </div>

      {events.error ? <Alert variant="danger">{errorText(events.error)}</Alert> : null}

      {events.loading && !events.data ? (
        <TableSkeleton />
      ) : !events.data?.items.length ? (
        <EmptyState icon={ScanFace} title={t('Hodisalar topilmadi')} description={t("Tanlangan davrda hech kim terminaldan o'tmagan")} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th className="w-14">{t('Rasm')}</th>
                <th>{t('Vaqt')}</th>
                <th>{t('Xodim')}</th>
                <th>{t('Hodisa')}</th>
                <th className="hidden md:table-cell">{t('Qurilma')}</th>
              </tr>
            </thead>
            <tbody>
              {events.data.items.map((event) => (
                <tr key={event.id} className={event.ignored ? 'opacity-60' : undefined}>
                  <td>
                    <EventStaffPhoto event={event} />
                  </td>
                  <td className="whitespace-nowrap tnum">
                    <p className="font-medium text-fg">{event.time}</p>
                    <p className="text-[11px] text-subtle">{formatDate(event.date)}</p>
                  </td>
                  <td>
                    {event.staffName ? (
                      <p className="font-medium text-fg">{event.staffName}</p>
                    ) : (
                      <p className="text-muted italic">{t("Noma'lum xodim")}</p>
                    )}
                    <p className="text-[11px] text-subtle tnum">№{event.employeeNo}</p>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {event.ignored ? (
                        <Badge
                          bg="neutral"
                          title={t("Terminal tugma rejimida, lekin tugma bosilmagan — davomat, oylik va Telegramga ta'sir qilmaydi")}
                        >
                          {t('Hisobga olinmadi')}
                        </Badge>
                      ) : (
                        <AttendanceStatusBadge status={event.status} label={event.label} />
                      )}
                      {event.rawStatus === null && !event.ignored && (
                        <Badge bg="neutral" title={t("Terminalda tugma bosilmagan — yo'nalish navbat bilan aniqlandi")}>
                          {t('avto')}
                        </Badge>
                      )}
                      {event.source === 'sync' && <Badge bg="info">{t('sinxron')}</Badge>}
                    </div>
                  </td>
                  <td className="hidden text-muted md:table-cell">{event.deviceName}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <PaginationBar page={page} limit={LIMIT} total={events.data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
