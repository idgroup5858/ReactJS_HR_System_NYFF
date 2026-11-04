import { useEffect, useState } from 'react'
import { Palmtree, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Form,
  Modal,
  PaginationBar,
  SearchField,
  Segmented,
  Table,
  useConfirm,
  useToast,
} from '../../ui'
import { errorText, leavesApi, type Leave, type LeaveType, type Staff } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { formatDate, todayTashkent } from '../../lib/format'
import { TableSkeleton } from '../../components/common'
import StaffPicker from '../../components/StaffPicker'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const LIMIT = 20

function periodText(leave: Leave) {
  if (leave.type === 'days') return `${formatDate(leave.dateFrom)} — ${formatDate(leave.dateTo)}`
  return `${formatDate(leave.date)}, ${leave.timeFrom ?? '—'}–${leave.timeTo ?? '—'}`
}

interface LeaveForm {
  type: LeaveType
  dateFrom: string
  dateTo: string
  date: string
  timeFrom: string
  timeTo: string
  comment: string
}

function LeaveModal({
  leave,
  show,
  onHide,
  onSaved,
}: {
  leave: Leave | null
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [staff, setStaff] = useState<Staff | null>(null)
  const [allStaff, setAllStaff] = useState(false)
  const [form, setForm] = useState<LeaveForm>({ type: 'days', dateFrom: '', dateTo: '', date: '', timeFrom: '', timeTo: '', comment: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    const today = todayTashkent()
    setError('')
    setStaff(null)
    setAllStaff(false)
    setForm(
      leave
        ? {
            type: leave.type,
            dateFrom: leave.dateFrom ?? '',
            dateTo: leave.dateTo ?? '',
            date: leave.date ?? '',
            timeFrom: leave.timeFrom ?? '',
            timeTo: leave.timeTo ?? '',
            comment: leave.comment ?? '',
          }
        : { type: 'days', dateFrom: today, dateTo: today, date: today, timeFrom: '', timeTo: '', comment: '' },
    )
  }, [show, leave])

  const save = async () => {
    setError('')
    if (!leave && !allStaff && !staff) {
      setError(t('Xodimni tanlang'))
      return
    }
    if (form.type === 'days' && (!form.dateFrom || !form.dateTo || form.dateTo < form.dateFrom)) {
      setError(t("Sanalar oralig'ini to'g'ri kiriting"))
      return
    }
    if (form.type === 'hours' && (!form.date || !form.timeFrom || !form.timeTo)) {
      setError(t('Sana va soatlarni kiriting'))
      return
    }
    const input =
      form.type === 'days'
        ? { type: form.type, dateFrom: form.dateFrom, dateTo: form.dateTo, date: null, timeFrom: null, timeTo: null }
        : { type: form.type, date: form.date, timeFrom: form.timeFrom, timeTo: form.timeTo, dateFrom: null, dateTo: null }
    const comment = form.comment.trim() || null

    setSaving(true)
    try {
      if (leave) {
        await leavesApi.update(leave.id, { ...input, comment })
        toast.success(t('Ruxsat saqlandi'))
      } else {
        const result = await leavesApi.create({
          ...input,
          comment,
          ...(allStaff ? { allStaff: true } : { staffId: staff?.id }),
        })
        toast.success(t('{n} ta ruxsat berildi', { n: result.created }))
      }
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
        <Modal.Title>{leave ? t('Ruxsatni tahrirlash') : t('Ruxsat berish')}</Modal.Title>
        {leave && <p className="mt-0.5 text-xs text-subtle">{leave.staffName}</p>}
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={save} className="flex flex-col gap-3">
          {error && <Alert variant="danger">{error}</Alert>}
          {!leave && (
            <div className="flex flex-col gap-2">
              <Form.Check
                type="switch"
                id="allStaff"
                label={t('Barcha xodimlarga (masalan, bayram kuni)')}
                checked={allStaff}
                onChange={(e) => setAllStaff(e.target.checked)}
              />
              {!allStaff && <StaffPicker value={staff} onChange={setStaff} />}
            </div>
          )}
          <div>
            <Form.Label>{t('Ruxsat turi')}</Form.Label>
            <Segmented<LeaveType>
              value={form.type}
              onChange={(type) => setForm({ ...form, type })}
              options={[
                { value: 'days', label: t("Kunlar (sanalar oralig'i)") },
                { value: 'hours', label: t('Soatlar (bir kun ichida)') },
              ]}
            />
          </div>
          {form.type === 'days' ? (
            <div className="grid grid-cols-2 gap-3">
              <Form.Group controlId="leaveFrom">
                <Form.Label>{t('Boshlanishi')}</Form.Label>
                <Form.Control type="date" value={form.dateFrom} onChange={(e) => setForm({ ...form, dateFrom: e.target.value })} />
              </Form.Group>
              <Form.Group controlId="leaveTo">
                <Form.Label>{t('Tugashi')}</Form.Label>
                <Form.Control
                  type="date"
                  value={form.dateTo}
                  min={form.dateFrom}
                  onChange={(e) => setForm({ ...form, dateTo: e.target.value })}
                />
              </Form.Group>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <Form.Group controlId="leaveDate">
                <Form.Label>{t('Sana')}</Form.Label>
                <Form.Control type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Form.Group>
              <Form.Group controlId="leaveTimeFrom">
                <Form.Label>{t('Dan')}</Form.Label>
                <Form.Control type="time" value={form.timeFrom} onChange={(e) => setForm({ ...form, timeFrom: e.target.value })} />
              </Form.Group>
              <Form.Group controlId="leaveTimeTo">
                <Form.Label>{t('Gacha')}</Form.Label>
                <Form.Control type="time" value={form.timeTo} onChange={(e) => setForm({ ...form, timeTo: e.target.value })} />
              </Form.Group>
            </div>
          )}
          <Form.Text className="mt-0">
            {form.type === 'days'
              ? t("Ruxsat kunlari jarimasiz hisoblanadi; oylikka faqat «Ruxsat kunlari bilan» yoqilganda qo'shiladi.")
              : t('Shu kuni kechikib kelish va erta ketish uchun jarima hisoblanmaydi.')}
          </Form.Text>
          <Form.Group controlId="leaveComment">
            <Form.Label>{t('Izoh')}</Form.Label>
            <Form.Control as="textarea" rows={2} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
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

/** Ruxsatlar (dam olish) ro'yxati. */
export default function LeavesTab() {
  const toast = useToast()
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Leave | null>(null)
  const [open, setOpen] = useState(false)
  const query = useDebounced(search)
  const list = useAsync(() => leavesApi.list({ search: query, page, limit: LIMIT }), [query, page])

  const openModal = (leave: Leave | null) => {
    setEditing(leave)
    setOpen(true)
  }

  const remove = async (leave: Leave) => {
    const ok = await confirm({
      title: t('Ruxsatni bekor qilish'),
      message: t('{name}: {period}', { name: leave.staffName, period: periodText(leave) }),
      confirmText: t('Bekor qilish'),
    })
    if (!ok) return
    try {
      await leavesApi.remove(leave.id)
      toast.success(t('Ruxsat bekor qilindi'))
      list.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          onClear={() => setSearch('')}
          placeholder={t('Xodim ismi yoki tabel raqami...')}
          className="w-full sm:w-72"
        />
        <Button className="sm:ml-auto" onClick={() => openModal(null)}>
          <Plus />
          {t('Ruxsat berish')}
        </Button>
      </div>

      {list.error ? <Alert variant="danger">{errorText(list.error)}</Alert> : null}

      {list.loading && !list.data ? (
        <TableSkeleton />
      ) : !list.data?.items.length ? (
        <EmptyState icon={Palmtree} title={t("Ruxsatlar yo'q")} />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>{t('Xodim')}</th>
                <th>{t('Turi')}</th>
                <th>{t('Davr')}</th>
                <th className="hidden md:table-cell">{t('Izoh')}</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((leave) => (
                <tr key={leave.id}>
                  <td>
                    <p className="font-medium text-fg">{leave.staffName}</p>
                    <p className="text-[11px] text-subtle tnum">№{leave.employeeNo}</p>
                  </td>
                  <td>
                    <Badge bg={leave.type === 'days' ? 'info' : 'primary'}>{td('leaveType', leave.type)}</Badge>
                  </td>
                  <td className="whitespace-nowrap tnum">{periodText(leave)}</td>
                  <td className="hidden max-w-60 truncate text-muted md:table-cell">{leave.comment ?? '—'}</td>
                  <td>
                    <div className="flex justify-end gap-0.5">
                      <Button size="xs" variant="ghost" icon aria-label={t('Tahrirlash')} onClick={() => openModal(leave)}>
                        <Pencil />
                      </Button>
                      <Button size="xs" variant="ghost" icon aria-label={t("O'chirish")} onClick={() => remove(leave)}>
                        <Trash2 />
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

      <LeaveModal leave={editing} show={open} onHide={() => setOpen(false)} onSaved={list.reload} />
    </div>
  )
}
