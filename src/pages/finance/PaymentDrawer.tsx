import { useEffect, useState } from 'react'
import { Pencil, Plus, Save, Trash2, Wallet } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Form,
  Modal,
  PaginationBar,
  Segmented,
  Skeleton,
  Table,
  useConfirm,
  useToast,
} from '../../ui'
import {
  errorText,
  financeApi,
  paymentsApi,
  staffApi,
  type Payment,
  type PaymentMethod,
  type PaymentType,
  type StaffDetail,
} from '../../api'
import { useAsync, usePaged } from '../../lib/hooks'
import { currentMonth, formatDate, formatMoney, formatMonth, formatNumber, nowTimeTashkent, todayTashkent } from '../../lib/format'
import { InfoRow, MoneyInput, StaffAvatar } from '../../components/common'
import { enumOptions, td } from '../../i18n/enums'
import type { BadgeTone } from '../../ui/Badge'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'

const TYPE_TONES: Record<PaymentType, BadgeTone> = { advance: 'primary', salary: 'success', bonus: 'info', debt: 'danger' }
const PAYMENTS_PER_PAGE = 10

interface PaymentForm {
  type: PaymentType
  amount: number
  method: PaymentMethod
  comment: string
  date: string
  time: string
}

function PaymentModal({
  staffId,
  payment,
  suggested,
  show,
  onHide,
  onSaved,
}: {
  staffId: number
  payment: Payment | null
  suggested: number
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [form, setForm] = useState<PaymentForm>({ type: 'advance', amount: 0, method: 'cash', comment: '', date: '', time: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    setError('')
    setForm(
      payment
        ? {
            type: payment.type,
            amount: payment.amount,
            method: payment.method,
            comment: payment.comment ?? '',
            date: payment.date,
            time: payment.time.slice(0, 5),
          }
        : { type: 'advance', amount: 0, method: 'cash', comment: '', date: todayTashkent(), time: nowTimeTashkent() },
    )
  }, [show, payment])

  const save = async () => {
    setError('')
    if (!(form.amount > 0)) {
      setError(t('Summani kiriting'))
      return
    }
    setSaving(true)
    try {
      const input = {
        staffId,
        type: form.type,
        amount: form.amount,
        method: form.method,
        comment: form.comment.trim() || null,
        date: form.date || undefined,
        time: form.time || undefined,
      }
      if (payment) await paymentsApi.update(payment.id, input)
      else await paymentsApi.create(input)
      toast.success(t("To'lov saqlandi"))
      onSaved()
      onHide()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>{payment ? t("To'lovni tahrirlash") : t("To'lov qo'shish")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={save} className="flex flex-col gap-3">
          {error && <Alert variant="danger">{error}</Alert>}
          <div>
            <Form.Label>{t("To'lov turi")}</Form.Label>
            <Segmented<PaymentType>
              value={form.type}
              onChange={(type) => setForm({ ...form, type })}
              options={enumOptions('paymentType').map((o) => ({ value: o.value as PaymentType, label: o.label }))}
            />
            <Form.Text>
              {form.type === 'debt'
                ? t("Qarz oylikdan ayirilmaydi — alohida hisoblanadi.")
                : form.type === 'bonus'
                  ? t("Bonus oylikka qo'shimcha to'lov, «to'lanishi kerak» summasidan ayirilmaydi.")
                  : t("Avans va oylik «to'lanishi kerak» summasidan ayiriladi.")}
            </Form.Text>
          </div>
          <Form.Group controlId="payAmount">
            <Form.Label>{t('Summa')}</Form.Label>
            <MoneyInput id="payAmount" value={form.amount} onChange={(amount) => setForm({ ...form, amount })} />
            {!payment && suggested > 0 && (
              <button
                type="button"
                onClick={() => setForm({ ...form, amount: Math.round(suggested) })}
                className="mt-1.5 text-[11px] text-primary hover:underline"
              >
                {t("To'lanishi kerak: {sum}", { sum: formatMoney(suggested) })}
              </button>
            )}
          </Form.Group>
          <Form.Group controlId="payMethod">
            <Form.Label>{t("To'lov usuli")}</Form.Label>
            <Form.Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}>
              {enumOptions('paymentMethod').map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <div className="grid grid-cols-2 gap-3">
            <Form.Group controlId="payDate">
              <Form.Label>{t('Sana')}</Form.Label>
              <Form.Control type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Form.Group>
            <Form.Group controlId="payTime">
              <Form.Label>{t('Vaqt')}</Form.Label>
              <Form.Control type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </Form.Group>
          </div>
          <Form.Group controlId="payComment">
            <Form.Label>{t('Izoh')}</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
            />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide}>
          {t('Bekor qilish')}
        </Button>
        <Button loading={saving} onClick={save}>
          {!saving && <Save />}
          {t('Saqlash')}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

/**
 * Xodimning oylik hisobi va to'lovlari (oy bo'yicha). `readOnly` — ishdan bo'shatilganlar tarixi uchun.
 */
export default function PaymentDrawer({
  staffId,
  onHide,
  readOnly = false,
  initialMonth,
}: {
  staffId: number | null
  onHide: () => void
  readOnly?: boolean
  initialMonth?: string
}) {
  const toast = useToast()
  const confirm = useConfirm()
  const [month, setMonth] = useState(initialMonth ?? currentMonth())
  const [staff, setStaff] = useState<StaffDetail | null>(null)
  const [modal, setModal] = useState<{ payment: Payment | null } | null>(null)

  useEffect(() => {
    if (staffId === null) return
    setMonth(initialMonth ?? currentMonth())
    setStaff(null)
    staffApi.get(staffId).then(setStaff).catch(() => undefined)
  }, [staffId, initialMonth])

  const finance = useAsync(
    () => (staffId === null ? Promise.resolve(undefined) : financeApi.staff(staffId, month)),
    [staffId, month],
  )
  const { setData: setFinance } = finance
  // Boshqa xodim ochilganda oldingisining hisobi ko'rinib qolmasin.
  useEffect(() => setFinance(undefined), [staffId, setFinance])
  const data = finance.data
  const payments = usePaged(data?.payments ?? [], PAYMENTS_PER_PAGE, `${staffId}|${month}`)

  const remove = async (payment: Payment) => {
    const ok = await confirm({
      title: t("To'lovni o'chirish"),
      message: t('{type}: {sum}', { type: td('paymentType', payment.type), sum: formatMoney(payment.amount) }),
      confirmText: t("O'chirish"),
    })
    if (!ok) return
    try {
      await paymentsApi.remove(payment.id)
      toast.success(t("To'lov o'chirildi"))
      finance.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  const overpaid = (data?.toPay ?? 0) < 0

  return (
    <Drawer
      show={staffId !== null}
      onHide={onHide}
      size="lg"
      title={
        staff ? (
          <span className="flex items-center gap-2.5">
            <StaffAvatar staff={staff} size="sm" zoomable />
            <span className="truncate">{staff.fullName}</span>
          </span>
        ) : (
          t('Yuklanmoqda')
        )
      }
      subtitle={staff && <span className="tnum">№{staff.employeeNo} · {staff.plan?.name ?? t('Rejasiz')}</span>}
      actions={
        !readOnly && (
          <Button size="sm" onClick={() => setModal({ payment: null })}>
            <Plus />
            <span className="hidden sm:inline">{t("To'lov")}</span>
          </Button>
        )
      }
    >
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

        {finance.error ? <Alert variant="danger">{errorText(finance.error)}</Alert> : null}

        {!data ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-48" />
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Card padded={false} className={cn('p-4', overpaid ? 'border-danger/40' : 'border-primary/40')}>
                <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <Wallet className="size-3.5" />
                  {overpaid ? t("Ortiqcha to'langan") : t("To'lanishi kerak")}
                </p>
                <p className={cn('mt-1.5 text-xl font-semibold tracking-tight tnum', overpaid ? 'text-danger' : 'text-primary')}>
                  {formatMoney(Math.abs(data.toPay))}
                </p>
                <p className="mt-1 text-[11px] text-subtle">
                  {t('Hisoblangan')} {formatNumber(data.salary.total)} − {t("to'langan")} {formatNumber(data.paid)}
                </p>
              </Card>
              <Card padded={false} className="px-4 py-2">
                <InfoRow label={data.salary.mode === 'fixed' ? t("Qat'iy oylik") : t('Hisoblangan oylik')}>
                  {formatMoney(data.salary.total)}
                </InfoRow>
                {data.salary.mode === 'calculated' && (
                  <>
                    <InfoRow label={t('Jarima')}>
                      <span className="text-danger-soft-fg">−{formatNumber(data.salary.penaltyAmount)}</span>
                    </InfoRow>
                    <InfoRow label={t("Qo'shimcha ish")}>
                      <span className="text-success-soft-fg">+{formatNumber(data.salary.overtimeAmount)}</span>
                    </InfoRow>
                  </>
                )}
                <InfoRow label={t("To'langan (avans + oylik)")}>{formatNumber(data.paid)}</InfoRow>
                <InfoRow label={t('Bonus')}>{formatNumber(data.bonus)}</InfoRow>
                <InfoRow label={t('Shu oydagi qarz / jami qarz')}>
                  <span className="text-danger-soft-fg">
                    {formatNumber(data.debt)} / {formatNumber(data.debtTotal)}
                  </span>
                </InfoRow>
              </Card>
            </div>

            {data.payments.length === 0 ? (
              <EmptyState icon={Wallet} title={t("Bu oyda to'lov yo'q")} />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th>{t('Sana')}</th>
                    <th>{t('Turi')}</th>
                    <th className="hidden sm:table-cell">{t('Usul')}</th>
                    <th className="text-right">{t('Summa')}</th>
                    {!readOnly && <th className="w-20" />}
                  </tr>
                </thead>
                <tbody>
                  {payments.pageItems.map((payment) => (
                    <tr key={payment.id}>
                      <td className="whitespace-nowrap tnum">
                        <p className="text-fg">{formatDate(payment.date)}</p>
                        <p className="text-[11px] text-subtle">{payment.time.slice(0, 5)}</p>
                      </td>
                      <td>
                        <Badge bg={TYPE_TONES[payment.type]}>{td('paymentType', payment.type)}</Badge>
                        {payment.comment && <p className="mt-1 max-w-48 truncate text-[11px] text-subtle">{payment.comment}</p>}
                      </td>
                      <td className="hidden text-muted sm:table-cell">{td('paymentMethod', payment.method)}</td>
                      <td
                        className={cn(
                          'text-right font-medium tnum',
                          payment.type === 'debt' ? 'text-danger-soft-fg' : payment.type === 'bonus' ? 'text-info-soft-fg' : 'text-fg',
                        )}
                      >
                        {formatNumber(payment.amount)}
                      </td>
                      {!readOnly && (
                        <td>
                          <div className="flex justify-end gap-0.5">
                            <Button size="xs" variant="ghost" icon aria-label={t('Tahrirlash')} onClick={() => setModal({ payment })}>
                              <Pencil />
                            </Button>
                            <Button size="xs" variant="ghost" icon aria-label={t("O'chirish")} onClick={() => remove(payment)}>
                              <Trash2 />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            {payments.paged && (
              <PaginationBar page={payments.page} limit={PAYMENTS_PER_PAGE} total={payments.total} onChange={payments.setPage} />
            )}
          </>
        )}
      </div>

      {staffId !== null && (
        <PaymentModal
          staffId={staffId}
          payment={modal?.payment ?? null}
          suggested={Math.max(0, data?.toPay ?? 0)}
          show={modal !== null}
          onHide={() => setModal(null)}
          onSaved={finance.reload}
        />
      )}
    </Drawer>
  )
}
