import { useState } from 'react'
import { Banknote, HandCoins, PiggyBank, Wallet } from 'lucide-react'
import { Alert, Card, EmptyState, Form, PaginationBar, ProgressBar, Skeleton, Table } from '../../ui'
import { errorText, financeApi } from '../../api'
import { useAsync, usePaged } from '../../lib/hooks'
import { currentMonth, formatMonth, formatNumber } from '../../lib/format'
import { StatTile } from '../../components/common'
import { t } from '../../i18n'

const ROWS_PER_PAGE = 10

/** Oy bo'yicha umumiy moliya: byudjet, to'langan, qolgan, qarzlar. */
export default function OverviewTab({ onOpenStaff }: { onOpenStaff: (staffId: number) => void }) {
  const [month, setMonth] = useState(currentMonth())
  const overview = useAsync(() => financeApi.overview(month), [month])
  const data = overview.data
  const unit = t("so'm")
  const unpaid = usePaged(data?.unpaid ?? [], ROWS_PER_PAGE, month)
  const debtors = usePaged(data?.debtors ?? [], ROWS_PER_PAGE, month)
  const pagerClass = 'mt-0 border-t border-line px-4 py-3'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Form.Control
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="w-44"
          aria-label={t('Oy')}
        />
        <span className="text-[13px] font-medium text-fg">{formatMonth(month)}</span>
      </div>

      {overview.error ? <Alert variant="danger">{errorText(overview.error)}</Alert> : null}

      {!data ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[118px] rounded-card" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile icon={PiggyBank} label={t('Oylik byudjeti')} value={formatNumber(data.budget)} unit={unit} tone="primary" />
            <StatTile icon={Banknote} label={t("To'langan (avans + oylik)")} value={formatNumber(data.paid)} unit={unit} tone="success" />
            <StatTile icon={Wallet} label={t('Qolgan')} value={formatNumber(data.remaining)} unit={unit} tone="warning" />
            <StatTile icon={HandCoins} label={t('Jami qarzlar')} value={formatNumber(data.debtTotal)} unit={unit} tone="danger" />
          </div>

          <Card padded={false} className="px-4 py-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-muted">{t("Byudjetdan to'langan qismi")}</span>
              <span className="font-medium text-fg tnum">
                {data.budget ? Math.min(100, Math.round((data.paid / data.budget) * 100)) : 0}%
              </span>
            </div>
            <ProgressBar now={Math.min(data.paid, data.budget)} max={data.budget || 1} variant="success" />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card padded={false} className="min-w-0">
              <Card.Header>
                <Card.Title>{t("To'lanmagan oyliklar")}</Card.Title>
                <span className="text-xs text-subtle">{data.unpaid.length}</span>
              </Card.Header>
              {data.unpaid.length === 0 ? (
                <div className="p-4">
                  <EmptyState title={t("Hamma oylik to'langan")} className="py-6" />
                </div>
              ) : (
                <Table responsive={false}>
                  <thead>
                    <tr>
                      <th>{t('Xodim')}</th>
                      <th className="text-right">{t('Oylik')}</th>
                      <th className="text-right">{t("To'langan")}</th>
                      <th className="text-right">{t('Qolgan')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unpaid.pageItems.map((row) => (
                      <tr key={row.staffId} className="cursor-pointer" onClick={() => onOpenStaff(row.staffId)}>
                        <td className="font-medium text-fg">{row.fullName}</td>
                        <td className="text-right tnum">{formatNumber(row.salary)}</td>
                        <td className="text-right tnum text-success-soft-fg">{formatNumber(row.paid)}</td>
                        <td className="text-right font-medium tnum text-warning-soft-fg">{formatNumber(row.remaining)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
              {unpaid.paged && (
                <PaginationBar page={unpaid.page} limit={ROWS_PER_PAGE} total={unpaid.total} onChange={unpaid.setPage} className={pagerClass} />
              )}
            </Card>

            <Card padded={false} className="min-w-0">
              <Card.Header>
                <Card.Title>{t('Qarzdorlar')}</Card.Title>
                <span className="text-xs text-subtle">{data.debtors.length}</span>
              </Card.Header>
              {data.debtors.length === 0 ? (
                <div className="p-4">
                  <EmptyState title={t("Qarzdor yo'q")} className="py-6" />
                </div>
              ) : (
                <Table responsive={false}>
                  <thead>
                    <tr>
                      <th>{t('Xodim')}</th>
                      <th className="text-right">{t('Qarz')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debtors.pageItems.map((row) => (
                      <tr key={row.staffId} className="cursor-pointer" onClick={() => onOpenStaff(row.staffId)}>
                        <td className="font-medium text-fg">{row.fullName}</td>
                        <td className="text-right font-medium tnum text-danger-soft-fg">{formatNumber(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
              {debtors.paged && (
                <PaginationBar page={debtors.page} limit={ROWS_PER_PAGE} total={debtors.total} onChange={debtors.setPage} className={pagerClass} />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
