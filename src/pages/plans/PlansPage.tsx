import { useEffect, useState, type ReactNode } from 'react'
import { CalendarClock, Coffee, LogIn, Pencil, Plus, Save, ShieldAlert, Timer, Trash2, Users } from 'lucide-react'
import { Alert, Badge, Button, Card, EmptyState, Form, Modal, PageHeader, Skeleton, useConfirm, useToast } from '../../ui'
import { errorText, plansApi, type PayType, type Plan, type PlanInput, type Shift } from '../../api'
import { useAsync } from '../../lib/hooks'
import { enumOptions, td, WEEKDAYS } from '../../i18n/enums'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'

function emptyPlan(): PlanInput {
  return {
    name: '',
    shift: 'day',
    payType: 'monthly',
    checkIn: '09:00',
    checkOut: '18:00',
    breakStart: null,
    breakEnd: null,
    overtimeIn: null,
    overtimeOut: null,
    checkPenalty: true,
    breakPenalty: false,
    overtimePenalty: false,
    workDays: [1, 2, 3, 4, 5],
  }
}

function TimeField({
  id,
  label,
  value,
  onChange,
  required,
  invalid,
}: {
  id: string
  label: string
  value: string | null
  onChange: (value: string | null) => void
  required?: boolean
  invalid?: boolean
}) {
  return (
    <Form.Group controlId={id}>
      <Form.Label>
        {label}
        {required && ' *'}
      </Form.Label>
      <Form.Control
        type="time"
        value={value ?? ''}
        isInvalid={invalid}
        onChange={(e) => onChange(e.target.value ? e.target.value.slice(0, 5) : null)}
      />
    </Form.Group>
  )
}

/** Reja bo'limi: vaqtlar juftligi + jarima tugmasi. */
function TimeBlock({
  icon: Icon,
  title,
  hint,
  children,
  penalty,
  onPenalty,
  penaltyDisabled,
  penaltyId,
}: {
  icon: typeof LogIn
  title: string
  hint?: string
  children: ReactNode
  penalty: boolean
  onPenalty: (value: boolean) => void
  penaltyDisabled: boolean
  penaltyId: string
}) {
  return (
    <div className="rounded-xl border border-line p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg">
          <Icon className="size-4 text-primary" />
          {title}
        </p>
        <Form.Check
          type="switch"
          id={penaltyId}
          label={t('Jarima')}
          disabled={penaltyDisabled}
          checked={penalty && !penaltyDisabled}
          onChange={(e) => onPenalty(e.target.checked)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">{children}</div>
      {hint && <p className="mt-2 text-[11px] text-subtle">{hint}</p>}
    </div>
  )
}

function PlanModal({
  plan,
  show,
  onHide,
  onSaved,
}: {
  plan: Plan | null
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [form, setForm] = useState<PlanInput>(emptyPlan)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    setError('')
    setSubmitted(false)
    if (plan) {
      setForm({
        name: plan.name,
        shift: plan.shift,
        payType: plan.payType,
        checkIn: plan.checkIn,
        checkOut: plan.checkOut,
        breakStart: plan.breakStart,
        breakEnd: plan.breakEnd,
        overtimeIn: plan.overtimeIn,
        overtimeOut: plan.overtimeOut,
        checkPenalty: plan.checkPenalty,
        breakPenalty: plan.breakPenalty,
        overtimePenalty: plan.overtimePenalty,
        workDays: [...plan.workDays],
      })
    } else setForm(emptyPlan())
  }, [show, plan])

  const set = <K extends keyof PlanInput>(key: K, value: PlanInput[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const toggleDay = (day: number) =>
    set('workDays', form.workDays.includes(day) ? form.workDays.filter((d) => d !== day) : [...form.workDays, day].sort())

  const invalid = {
    name: !form.name.trim(),
    checkIn: !form.checkIn,
    checkOut: !form.checkOut,
    workDays: form.workDays.length === 0,
    break: Boolean(form.breakStart) !== Boolean(form.breakEnd),
    overtime: Boolean(form.overtimeIn) !== Boolean(form.overtimeOut),
  }

  const save = async () => {
    setSubmitted(true)
    setError('')
    if (invalid.name || invalid.checkIn || invalid.checkOut || invalid.workDays) {
      setError(t("Belgilangan maydonlarni to'ldiring"))
      return
    }
    if (invalid.break || invalid.overtime) {
      setError(t("Abet va qo'shimcha ish vaqtlari juft kiritilishi kerak (boshlanishi va tugashi)"))
      return
    }
    const input: PlanInput = {
      ...form,
      name: form.name.trim(),
      breakPenalty: form.breakStart ? form.breakPenalty : false,
      overtimePenalty: form.overtimeIn ? form.overtimePenalty : false,
    }
    setSaving(true)
    try {
      if (plan) await plansApi.update(plan.id, input)
      else await plansApi.create(input)
      toast.success(plan ? t("Ish rejasi saqlandi") : t("Ish rejasi qo'shildi"))
      onSaved()
      onHide()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{plan ? t('Ish rejasini tahrirlash') : t('Yangi ish rejasi')}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="min-h-0 flex-1 overflow-y-auto">
        <Form onSubmit={save} className="flex flex-col gap-4">
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Form.Group controlId="planName" className="sm:col-span-3">
              <Form.Label>{t('Nomi')} *</Form.Label>
              <Form.Control
                value={form.name}
                placeholder={t('Masalan: Ofis 09:00–18:00')}
                isInvalid={submitted && invalid.name}
                onChange={(e) => set('name', e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="planShift">
              <Form.Label>{t('Smena')}</Form.Label>
              <Form.Select value={form.shift} onChange={(e) => set('shift', e.target.value as Shift)}>
                {enumOptions('shift').map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="planPayType" className="sm:col-span-2">
              <Form.Label>{t('Oylik turi')}</Form.Label>
              <Form.Select value={form.payType} onChange={(e) => set('payType', e.target.value as PayType)}>
                <option value="monthly">{t('Oylik — oyiga belgilangan maosh')}</option>
                <option value="daily">{t('Kunlik — kunbay ish haqi')}</option>
                <option value="hourly">{t('Soatbay — soatiga ish haqi')}</option>
              </Form.Select>
            </Form.Group>
          </div>
          {form.shift !== 'day' && (
            <Alert variant="info">
              {t("Tungi va to'liq smenada chiqish keyingi kunga o'tishi mumkin — kechagi ochiq kirish bilan juftlanadi.")}
            </Alert>
          )}

          <TimeBlock
            icon={LogIn}
            title={t('Ish vaqti')}
            penalty={form.checkPenalty}
            onPenalty={(v) => set('checkPenalty', v)}
            penaltyDisabled={false}
            penaltyId="checkPenalty"
            hint={t("Jarima yoqilsa: kechikib kelish va erta ketish daqiqalari jarima vaqtiga qo'shiladi.")}
          >
            <TimeField id="checkIn" label={t('Kirish')} required value={form.checkIn} invalid={submitted && invalid.checkIn} onChange={(v) => set('checkIn', v)} />
            <TimeField id="checkOut" label={t('Chiqish')} required value={form.checkOut} invalid={submitted && invalid.checkOut} onChange={(v) => set('checkOut', v)} />
          </TimeBlock>

          <TimeBlock
            icon={Coffee}
            title={t('Abet (tushlik)')}
            penalty={form.breakPenalty}
            onPenalty={(v) => set('breakPenalty', v)}
            penaltyDisabled={!form.breakStart}
            penaltyId="breakPenalty"
            hint={t("Ixtiyoriy. Terminalda «Tushlik» tugmalari yoqilgan bo'lishi kerak.")}
          >
            <TimeField id="breakStart" label={t('Abetga kirish')} value={form.breakStart} onChange={(v) => set('breakStart', v)} invalid={submitted && invalid.break} />
            <TimeField id="breakEnd" label={t('Abetdan chiqish')} value={form.breakEnd} onChange={(v) => set('breakEnd', v)} invalid={submitted && invalid.break} />
          </TimeBlock>

          <TimeBlock
            icon={Timer}
            title={t("Qo'shimcha ish")}
            penalty={form.overtimePenalty}
            onPenalty={(v) => set('overtimePenalty', v)}
            penaltyDisabled={!form.overtimeIn}
            penaltyId="overtimePenalty"
            hint={t("Ixtiyoriy. Qo'shimcha ish vaqti xodim kartasidagi stavka bo'yicha to'lanadi.")}
          >
            <TimeField id="overtimeIn" label={t('Boshlanishi')} value={form.overtimeIn} onChange={(v) => set('overtimeIn', v)} invalid={submitted && invalid.overtime} />
            <TimeField id="overtimeOut" label={t('Tugashi')} value={form.overtimeOut} onChange={(v) => set('overtimeOut', v)} invalid={submitted && invalid.overtime} />
          </TimeBlock>

          <div>
            <Form.Label>{t('Ish kunlari')} *</Form.Label>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = form.workDays.includes(day.value)
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day.value)}
                    title={day.name}
                    className={cn(
                      'inline-flex h-9 min-w-12 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition',
                      active
                        ? 'border-primary bg-primary text-primary-fg shadow-soft'
                        : 'border-line bg-surface text-muted hover:bg-surface-2 hover:text-fg',
                      submitted && invalid.workDays && 'border-danger',
                    )}
                  >
                    {day.short}
                  </button>
                )
              })}
            </div>
          </div>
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

function PlanCard({ plan, onEdit, onDelete }: { plan: Plan; onEdit: () => void; onDelete: () => void }) {
  const rows = [
    { icon: LogIn, label: t('Ish vaqti'), value: `${plan.checkIn ?? '—'} – ${plan.checkOut ?? '—'}`, penalty: plan.checkPenalty },
    plan.breakStart && { icon: Coffee, label: t('Abet'), value: `${plan.breakStart} – ${plan.breakEnd ?? '—'}`, penalty: plan.breakPenalty },
    plan.overtimeIn && { icon: Timer, label: t("Qo'shimcha"), value: `${plan.overtimeIn} – ${plan.overtimeOut ?? '—'}`, penalty: plan.overtimePenalty },
  ].filter(Boolean) as { icon: typeof LogIn; label: string; value: string; penalty: boolean }[]

  return (
    <Card padded={false} hoverable className="flex flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">{plan.name}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge bg="primary">{td('shift', plan.shift)}</Badge>
            <Badge>{td('payType', plan.payType)}</Badge>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button size="sm" variant="ghost" icon onClick={onEdit} aria-label={t('Tahrirlash')}>
            <Pencil />
          </Button>
          <Button size="sm" variant="ghost" icon onClick={onDelete} aria-label={t("O'chirish")} className="hover:text-danger">
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-4 py-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <row.icon className="size-3.5" />
              {row.label}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-fg tnum">
              {row.value}
              {row.penalty && <ShieldAlert className="size-3.5 text-danger" aria-label={t('Jarima')} />}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        <div className="flex gap-0.5">
          {WEEKDAYS.map((day) => (
            <span
              key={day.value}
              title={day.name}
              className={cn(
                'inline-flex h-5 min-w-6 items-center justify-center rounded px-1 text-[10px] font-semibold',
                plan.workDays.includes(day.value) ? 'bg-primary-soft text-primary-soft-fg' : 'bg-surface-2 text-subtle',
              )}
            >
              {day.short}
            </span>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
          <Users className="size-3.5" />
          {plan.staffCount ?? 0}
        </span>
      </div>
    </Card>
  )
}

export default function PlansPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const plans = useAsync(() => plansApi.list(), [])
  const [editing, setEditing] = useState<Plan | null>(null)
  const [open, setOpen] = useState(false)

  const openModal = (plan: Plan | null) => {
    setEditing(plan)
    setOpen(true)
  }

  const remove = async (plan: Plan) => {
    const ok = await confirm({
      title: t("Ish rejasini o'chirish"),
      message: t("«{name}» o'chiriladi.", { name: plan.name }),
      confirmText: t("O'chirish"),
    })
    if (!ok) return
    try {
      await plansApi.remove(plan.id)
      toast.success(t("Ish rejasi o'chirildi"))
      plans.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div>
      <PageHeader
        icon={CalendarClock}
        title={t('Ish rejasi')}
        description={t('Smena, ish vaqtlari, abet va jarima qoidalari')}
        actions={
          <Button onClick={() => openModal(null)}>
            <Plus />
            {t("Reja qo'shish")}
          </Button>
        }
      />

      {plans.error ? <Alert variant="danger" className="mb-3">{errorText(plans.error)}</Alert> : null}

      {plans.loading && !plans.data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-52 rounded-card" />
          ))}
        </div>
      ) : !plans.data?.length ? (
        <EmptyState
          icon={CalendarClock}
          title={t("Hali ish rejasi yo'q")}
          description={t("Ish rejasi bo'lmasa xodimlarning faqat kelib-ketishi yoziladi, jarima va oylik hisoblanmaydi.")}
          action={
            <Button onClick={() => openModal(null)}>
              <Plus />
              {t("Reja qo'shish")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {plans.data.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onEdit={() => openModal(plan)} onDelete={() => remove(plan)} />
          ))}
        </div>
      )}

      <PlanModal plan={editing} show={open} onHide={() => setOpen(false)} onSaved={plans.reload} />
    </div>
  )
}
