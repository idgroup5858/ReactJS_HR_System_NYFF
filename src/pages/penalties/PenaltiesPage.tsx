import { useEffect, useMemo, useState } from 'react'
import { Gavel, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { Alert, Button, Card, EmptyState, Form, Modal, PageHeader, Segmented, Skeleton, useConfirm, useToast } from '../../ui'
import { errorText, penaltiesApi, type PayType, type Penalty, type PenaltyInput, type PenaltyKind } from '../../api'
import { useAsync } from '../../lib/hooks'
import { formatMoney } from '../../lib/format'
import { MoneyInput } from '../../components/common'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const PAY_TYPES: PayType[] = ['monthly', 'daily', 'hourly']

function PenaltyModal({
  penalty,
  defaultPayType,
  show,
  onHide,
  onSaved,
}: {
  penalty: Penalty | null
  defaultPayType: PayType
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [form, setForm] = useState<PenaltyInput>({ payType: 'monthly', thresholdMinutes: 15, amount: 0, kind: 'fixed' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    setError('')
    setForm(
      penalty
        ? { payType: penalty.payType, thresholdMinutes: penalty.thresholdMinutes, amount: penalty.amount, kind: penalty.kind }
        : { payType: defaultPayType, thresholdMinutes: 15, amount: 0, kind: 'fixed' },
    )
  }, [show, penalty, defaultPayType])

  const save = async () => {
    setError('')
    if (!(form.thresholdMinutes >= 1) || !(form.amount > 0)) {
      setError(t("Daqiqa va miqdorni to'g'ri kiriting"))
      return
    }
    if (form.kind === 'percent' && form.amount > 100) {
      setError(t("Foiz 100 dan oshmasligi kerak"))
      return
    }
    setSaving(true)
    try {
      if (penalty) await penaltiesApi.update(penalty.id, form)
      else await penaltiesApi.create(form)
      toast.success(t('Jarima qoidasi saqlandi'))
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
        <Modal.Title>{penalty ? t('Jarima qoidasini tahrirlash') : t('Yangi jarima qoidasi')}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={save} className="flex flex-col gap-3">
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group controlId="penaltyPayType">
            <Form.Label>{t('Oylik turi')}</Form.Label>
            <Form.Select value={form.payType} onChange={(e) => setForm({ ...form, payType: e.target.value as PayType })}>
              {PAY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {td('payType', type)}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <Form.Group controlId="threshold">
            <Form.Label>{t('Jami kechikish (daqiqa) kamida')}</Form.Label>
            <Form.Control
              type="number"
              min={1}
              value={form.thresholdMinutes || ''}
              onChange={(e) => setForm({ ...form, thresholdMinutes: Number(e.target.value) })}
            />
          </Form.Group>
          <div>
            <Form.Label>{t('Jarima turi')}</Form.Label>
            <Segmented<PenaltyKind>
              value={form.kind}
              onChange={(kind) => setForm({ ...form, kind })}
              options={[
                { value: 'fixed', label: t("Summa (so'm)") },
                { value: 'percent', label: t('Foiz (oylikdan)') },
              ]}
            />
          </div>
          <Form.Group controlId="amount">
            <Form.Label>{form.kind === 'fixed' ? t('Jarima summasi') : t('Foiz')}</Form.Label>
            {form.kind === 'fixed' ? (
              <MoneyInput id="amount" value={form.amount} onChange={(amount) => setForm({ ...form, amount })} />
            ) : (
              <Form.Control
                type="number"
                min={1}
                max={100}
                value={form.amount || ''}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              />
            )}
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

export default function PenaltiesPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const list = useAsync(() => penaltiesApi.list(), [])
  const [editing, setEditing] = useState<Penalty | null>(null)
  const [payType, setPayType] = useState<PayType>('monthly')
  const [open, setOpen] = useState(false)

  const grouped = useMemo(() => {
    const map: Record<PayType, Penalty[]> = { monthly: [], daily: [], hourly: [] }
    for (const item of list.data ?? []) map[item.payType]?.push(item)
    for (const type of PAY_TYPES) map[type].sort((a, b) => a.thresholdMinutes - b.thresholdMinutes)
    return map
  }, [list.data])

  const openModal = (penalty: Penalty | null, type: PayType = 'monthly') => {
    setEditing(penalty)
    setPayType(type)
    setOpen(true)
  }

  const remove = async (penalty: Penalty) => {
    const ok = await confirm({ title: t("Jarima qoidasini o'chirish"), confirmText: t("O'chirish") })
    if (!ok) return
    try {
      await penaltiesApi.remove(penalty.id)
      toast.success(t("Qoida o'chirildi"))
      list.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div>
      <PageHeader
        icon={Gavel}
        title={t('Jarima')}
        description={t('Kechikish va erta ketish uchun jarima qoidalari')}
        actions={
          <Button onClick={() => openModal(null)}>
            <Plus />
            {t("Qoida qo'shish")}
          </Button>
        }
      />

      <Alert variant="info" className="mb-4">
        {t(
          "Oy davomidagi jami kechikish va erta ketish daqiqalari hisoblanadi. Shu oylik turidagi qoidalardan daqiqasi eng katta, lekin jami vaqtdan oshmaydigan bitta qoida qo'llanadi. Jarima faqat ish rejasida jarima yoqilgan va xodim kartasida «Jarima hisoblansin» belgilangan bo'lsa ishlaydi.",
        )}
      </Alert>

      {list.error ? <Alert variant="danger" className="mb-3">{errorText(list.error)}</Alert> : null}

      {list.loading && !list.data ? (
        <div className="grid gap-3 lg:grid-cols-3">
          {PAY_TYPES.map((type) => (
            <Skeleton key={type} className="h-48 rounded-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {PAY_TYPES.map((type) => (
            <Card key={type} padded={false}>
              <Card.Header>
                <Card.Title>{td('payType', type)}</Card.Title>
                <Button size="xs" variant="outline-primary" onClick={() => openModal(null, type)}>
                  <Plus />
                  {t("Qo'shish")}
                </Button>
              </Card.Header>
              {grouped[type].length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={Gavel} title={t("Qoida yo'q")} className="py-6" />
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {grouped[type].map((penalty) => (
                    <li key={penalty.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-fg tnum">
                          ≥ {t('{n} daqiqa', { n: penalty.thresholdMinutes })}
                        </p>
                        <p className="text-xs text-danger-soft-fg tnum">
                          {penalty.kind === 'percent'
                            ? t('oylikning {n}%', { n: penalty.amount })
                            : formatMoney(penalty.amount)}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" icon onClick={() => openModal(penalty, type)} aria-label={t('Tahrirlash')}>
                        <Pencil />
                      </Button>
                      <Button size="sm" variant="ghost" icon onClick={() => remove(penalty)} aria-label={t("O'chirish")}>
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}

      <PenaltyModal
        penalty={editing}
        defaultPayType={payType}
        show={open}
        onHide={() => setOpen(false)}
        onSaved={list.reload}
      />
    </div>
  )
}
