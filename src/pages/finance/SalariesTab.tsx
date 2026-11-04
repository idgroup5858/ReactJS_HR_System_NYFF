import { useState } from 'react'
import { ChevronRight, Users } from 'lucide-react'
import { Alert, Badge, EmptyState, PaginationBar, SearchField, Table } from '../../ui'
import { errorText, staffApi } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { formatMoney } from '../../lib/format'
import { StaffAvatar, TableSkeleton } from '../../components/common'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const LIMIT = 20

/** Oyliklar: xodimni tanlab, uning oylik hisobi va to'lovlarini ochish. */
export default function SalariesTab({ onOpenStaff }: { onOpenStaff: (staffId: number) => void }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useDebounced(search)
  const list = useAsync(() => staffApi.list({ search: query, status: 'active', page, limit: LIMIT }), [query, page])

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
        <EmptyState icon={Users} title={t('Xodim topilmadi')} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>{t('Xodim')}</th>
                <th className="hidden sm:table-cell">{t('Oylik turi')}</th>
                <th className="text-right">{t('Oylik')}</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((staff) => (
                <tr key={staff.id} className="cursor-pointer" onClick={() => onOpenStaff(staff.id)}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <StaffAvatar staff={staff} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{staff.fullName}</p>
                        <p className="text-[11px] text-subtle tnum">№{staff.employeeNo}</p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    {staff.plan ? <Badge>{td('payType', staff.plan.payType)}</Badge> : <Badge bg="primary">{t("Qat'iy")}</Badge>}
                  </td>
                  <td className="text-right font-medium tnum">{formatMoney(staff.salary)}</td>
                  <td className="text-subtle">
                    <ChevronRight className="size-4" />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <PaginationBar page={page} limit={LIMIT} total={list.data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
