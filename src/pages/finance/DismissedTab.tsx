import { useState } from 'react'
import { ClipboardCheck, RotateCcw, UserX, Wallet } from 'lucide-react'
import { Alert, Button, EmptyState, PaginationBar, SearchField, Table, useConfirm, useToast } from '../../ui'
import { errorText, staffApi, type Staff } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { formatDate } from '../../lib/format'
import { useCentral } from '../../layout/central'
import { StaffAvatar, TableSkeleton } from '../../components/common'
import StaffAttendanceDrawer from '../staff/StaffAttendanceDrawer'
import PaymentDrawer from './PaymentDrawer'
import { t } from '../../i18n'

const LIMIT = 20

/**
 * Ishdan bo'shatilganlar: qayta tiklash va tarixini ko'rish. Moliya bo'limida; oylik NYFF admin panelida bo'lsa —
 * Xodimlar sahifasida, to'lovlarsiz.
 */
export default function DismissedTab({ onRestored }: { onRestored?: () => void }) {
  const toast = useToast()
  const { hr } = useCentral()
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [attendanceOf, setAttendanceOf] = useState<Staff | null>(null)
  const [financeOf, setFinanceOf] = useState<Staff | null>(null)
  const query = useDebounced(search)
  const list = useAsync(() => staffApi.list({ search: query, status: 'dismissed', page, limit: LIMIT }), [query, page])

  const restore = async (staff: Staff) => {
    const ok = await confirm({
      title: t('Xodimni qayta tiklash'),
      message: t("{name} yana faol bo'ladi va terminallarga qayta yuboriladi.", { name: staff.fullName }),
      confirmText: t('Tiklash'),
      variant: 'primary',
    })
    if (!ok) return
    try {
      const restored = await staffApi.restore(staff.id)
      const pending = restored.deviceSync.filter((item) => item.status !== 'ok').length
      if (pending) toast.warning(t("Tiklandi, lekin {n} ta qurilmaga hali yetmadi", { n: pending }))
      else toast.success(t('Xodim qayta tiklandi'))
      list.reload()
      onRestored?.()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <SearchField
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
        onClear={() => setSearch('')}
        placeholder={t('Ism, familiya yoki tabel raqami...')}
        className="w-full sm:w-72"
      />

      {list.error ? <Alert variant="danger">{errorText(list.error)}</Alert> : null}

      {list.loading && !list.data ? (
        <TableSkeleton />
      ) : !list.data?.items.length ? (
        <EmptyState icon={UserX} title={t("Ishdan bo'shatilgan xodimlar yo'q")} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>{t('Xodim')}</th>
                <th className="hidden sm:table-cell">{t("Bo'shatilgan sana")}</th>
                <th className="text-right">{t('Amallar')}</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((staff) => (
                <tr key={staff.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <StaffAvatar staff={staff} size="sm" zoomable />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{staff.fullName}</p>
                        <p className="text-[11px] text-subtle tnum">
                          №{staff.employeeNo}
                          {/* Telefonda sana ustuni yo'q — «Tiklash» tugmasi sig'ishi uchun */}
                          <span className="sm:hidden"> · {formatDate(staff.dismissedAt)}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden tnum sm:table-cell">{formatDate(staff.dismissedAt)}</td>
                  <td>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Button size="xs" variant="outline-secondary" onClick={() => setAttendanceOf(staff)}>
                        <ClipboardCheck />
                        <span className="hidden sm:inline">{t('Davomat')}</span>
                      </Button>
                      {!hr && (
                        <Button size="xs" variant="outline-secondary" onClick={() => setFinanceOf(staff)}>
                          <Wallet />
                          <span className="hidden sm:inline">{t('Moliya')}</span>
                        </Button>
                      )}
                      <Button size="xs" variant="outline-primary" onClick={() => restore(staff)}>
                        <RotateCcw />
                        {t('Tiklash')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <PaginationBar page={page} limit={LIMIT} total={list.data.total} onChange={setPage} />
        </>
      )}

      <StaffAttendanceDrawer staff={attendanceOf} onHide={() => setAttendanceOf(null)} />
      {!hr && (
        <PaymentDrawer
          staffId={financeOf?.id ?? null}
          readOnly
          initialMonth={financeOf?.dismissedAt?.slice(0, 7)}
          onHide={() => setFinanceOf(null)}
        />
      )}
    </div>
  )
}
