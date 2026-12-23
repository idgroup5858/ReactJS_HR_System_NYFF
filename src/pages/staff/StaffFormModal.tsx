import { useEffect, useMemo, useState } from 'react'
import { Camera, RefreshCw, Save } from 'lucide-react'
import { Alert, Button, Form, Modal, Spinner, useToast } from '../../ui'
import {
  errorText,
  plansApi,
  staffApi,
  type Gender,
  type OvertimeType,
  type Plan,
  type StaffDetail,
  type StaffInput,
} from '../../api'
import { useAsync } from '../../lib/hooks'
import { useCentral } from '../../layout/central'
import { MoneyInput, PayHint, StaffAvatar, SyncStatusBadge } from '../../components/common'
import { enumOptions, td } from '../../i18n/enums'
import { formatDateTime } from '../../lib/format'
import { t } from '../../i18n'

interface FormState {
  employeeNo: string
  lastName: string
  firstName: string
  middleName: string
  birthDate: string
  gender: Gender | ''
  phone: string
  address: string
  salary: number
  overtimeRate: number
  overtimeType: OvertimeType
  planId: number | ''
  penaltyEnabled: boolean
  telegramNotify: boolean
}

function emptyForm(): FormState {
  return {
    employeeNo: '',
    lastName: '',
    firstName: '',
    middleName: '',
    birthDate: '',
    gender: '',
    phone: '',
    address: '',
    salary: 0,
    overtimeRate: 0,
    overtimeType: 'hourly',
    planId: '',
    penaltyEnabled: false,
    telegramNotify: true,
  }
}

function fromStaff(staff: StaffDetail): FormState {
  return {
    employeeNo: String(staff.employeeNo),
    lastName: staff.lastName,
    firstName: staff.firstName,
    middleName: staff.middleName ?? '',
    birthDate: staff.birthDate ?? '',
    gender: staff.gender ?? '',
    phone: staff.phone ?? '',
    address: staff.address ?? '',
    salary: staff.salary,
    overtimeRate: staff.overtimeRate,
    overtimeType: staff.overtimeType,
    planId: staff.planId ?? '',
    penaltyEnabled: staff.planId ? staff.penaltyEnabled : false,
    telegramNotify: staff.telegramNotify,
  }
}

/** Rasmni brauzerning o'zida kichraytiradi (yuklash tezroq; serverda baribir 480×640 ga keltiriladi). */
async function shrinkImage(file: File): Promise<Blob> {
  if (file.size < 600 * 1024) return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), 'image/jpeg', 0.9))
}

function syncSummary(results: { ok: boolean }[]) {
  const failed = results.filter((r) => !r.ok).length
  return { failed, total: results.length }
}

/**
 * Xodimni qo'shish/tahrirlash. Saqlangach backend o'zgarishni hamma qurilmaga o'zi yuboradi;
 * natija (qaysi qurilmaga yetmadi) shu yerda ko'rsatiladi. Oylik NYFF admin panelida bo'lsa ish rejasi
 * va oylik maydonlari ko'rsatilmaydi va yuborilmaydi.
 */
export default function StaffFormModal({
  staffId,
  show,
  onHide,
  onSaved,
}: {
  staffId: number | null
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const { hr } = useCentral()
  const isEdit = staffId !== null
  const [form, setForm] = useState<FormState>(emptyForm)
  const [detail, setDetail] = useState<StaffDetail | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const plans = useAsync(() => (hr ? Promise.resolve([]) : plansApi.list()), [show, hr])

  useEffect(() => {
    if (!show) return
    setError('')
    setSubmitted(false)
    setPhoto(null)
    setPreview(null)
    setDetail(null)
    if (staffId === null) {
      setLoading(false)
      setForm(emptyForm())
      staffApi
        .nextEmployeeNo()
        .then((res) => setForm((prev) => (prev.employeeNo ? prev : { ...prev, employeeNo: String(res.employeeNo) })))
        .catch(() => undefined)
      return
    }
    // Boshqa xodim ochilsa yoki `hr` almashsa, kech kelgan eski javob formani bosib ketmasin
    let stale = false
    setLoading(true)
    staffApi
      .get(staffId)
      .then((staff) => {
        if (stale) return
        setDetail(staff)
        setForm(fromStaff(staff))
      })
      .catch((err) => {
        if (!stale) setError(errorText(err))
      })
      .finally(() => {
        if (!stale) setLoading(false)
      })
    return () => {
      stale = true
    }
    // `hr` almashsa qayta o'qiladi: u yoqilganda javobda oylik 0 keladi — shu 0 saqlanib ketmasin
  }, [show, staffId, hr])

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const selectedPlan: Plan | undefined = useMemo(
    () => plans.data?.find((plan) => plan.id === form.planId),
    [plans.data, form.planId],
  )

  const invalid = {
    employeeNo: !(Number(form.employeeNo) >= 1),
    lastName: !form.lastName.trim(),
    firstName: !form.firstName.trim(),
  }

  const save = async () => {
    setSubmitted(true)
    setError('')
    if (invalid.employeeNo || invalid.lastName || invalid.firstName) {
      setError(t("Belgilangan maydonlarni to'ldiring"))
      return
    }
    const input: StaffInput = {
      employeeNo: Number(form.employeeNo),
      lastName: form.lastName.trim(),
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim() || null,
      birthDate: form.birthDate || null,
      gender: form.gender || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      telegramNotify: form.telegramNotify,
    }
    if (!hr) {
      input.salary = form.salary
      input.overtimeRate = form.overtimeRate
      input.overtimeType = form.overtimeType
      input.planId = form.planId === '' ? null : form.planId
      input.penaltyEnabled = form.planId === '' ? false : form.penaltyEnabled
    }

    setSaving(true)
    try {
      let saved = staffId !== null ? await staffApi.update(staffId, input) : await staffApi.create(input)
      if (photo) {
        try {
          saved = await staffApi.uploadPhoto(saved.id, await shrinkImage(photo))
        } catch (err) {
          toast.error(t('Rasm yuklanmadi: {error}', { error: errorText(err) }))
        }
      }
      const pending = saved.deviceSync.filter((item) => item.status !== 'ok')
      if (pending.length) {
        toast.warning(
          t("Saqlandi, lekin {n} ta qurilmaga hali yetmadi — qurilma onlayn bo'lganda avtomatik yuboriladi", {
            n: pending.length,
          }),
        )
      } else {
        toast.success(isEdit ? t("O'zgarishlar saqlandi") : t("Xodim qo'shildi"))
      }
      onSaved()
      onHide()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const resync = async () => {
    if (!detail) return
    setSyncing(true)
    try {
      const { results } = await staffApi.sync(detail.id)
      const { failed, total } = syncSummary(results)
      if (failed) toast.warning(t('{failed} / {total} qurilmaga yuborilmadi', { failed, total }))
      else toast.success(t('Barcha qurilmalarga yuborildi'))
      setDetail(await staffApi.get(detail.id))
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSyncing(false)
    }
  }

  const planOptions = plans.data ?? []

  const telegramSwitch = (
    <div>
      <Form.Check
        type="switch"
        id="telegramNotify"
        label={t('Telegram xabari')}
        checked={form.telegramNotify}
        onChange={(e) => set('telegramNotify', e.target.checked)}
      />
      <p className="mt-1 pl-11 text-[11px] text-subtle">
        {t("Kelib-ketishi haqida Telegramga xabar yuborilsin (ko'p kirib-chiqadiganlar uchun o'chiring)")}
      </p>
    </div>
  )

  return (
    <Modal show={show} onHide={onHide} size="xl" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{isEdit ? t('Xodimni tahrirlash') : t("Yangi xodim qo'shish")}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : (
          <Form onSubmit={save} className="flex flex-col gap-5">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="flex flex-col gap-5 md:flex-row">
              {/* Rasm */}
              <div className="flex flex-col items-center gap-2 md:w-40">
                {preview ? (
                  <img src={preview} alt="" className="size-32 rounded-xl border border-line object-cover" />
                ) : detail ? (
                  <StaffAvatar staff={detail} size="xl" className="size-32 rounded-xl" />
                ) : (
                  <span className="inline-flex size-32 items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-2 text-subtle">
                    <Camera className="size-8" />
                  </span>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-fg transition hover:bg-surface-2">
                  <Camera className="size-3.5" />
                  {detail?.hasPhoto || photo ? t("Rasmni o'zgartirish") : t('Rasm tanlash')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    className="sr-only"
                    onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                  />
                </label>
                <p className="text-center text-[11px] leading-snug text-subtle">
                  {t("Yuz aniq ko'rinadigan, old tomondan olingan rasm")}
                </p>
              </div>

              {/* Asosiy ma'lumotlar */}
              <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                <Form.Group controlId="employeeNo">
                  <Form.Label>{t('Tabel raqami')} *</Form.Label>
                  <Form.Control
                    type="number"
                    min={1}
                    value={form.employeeNo}
                    isInvalid={submitted && invalid.employeeNo}
                    onChange={(e) => set('employeeNo', e.target.value)}
                  />
                  <Form.Text>{t('Terminaldagi ID — har xodimda takrorlanmas')}</Form.Text>
                </Form.Group>
                <Form.Group controlId="phone">
                  <Form.Label>{t('Telefon')}</Form.Label>
                  <Form.Control
                    type="tel"
                    placeholder="+998 90 123 45 67"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                  />
                </Form.Group>
                <Form.Group controlId="lastName">
                  <Form.Label>{t('Familiya')} *</Form.Label>
                  <Form.Control
                    value={form.lastName}
                    isInvalid={submitted && invalid.lastName}
                    onChange={(e) => set('lastName', e.target.value)}
                  />
                </Form.Group>
                <Form.Group controlId="firstName">
                  <Form.Label>{t('Ism')} *</Form.Label>
                  <Form.Control
                    value={form.firstName}
                    isInvalid={submitted && invalid.firstName}
                    onChange={(e) => set('firstName', e.target.value)}
                  />
                </Form.Group>
                <Form.Group controlId="middleName">
                  <Form.Label>{t('Otasining ismi')}</Form.Label>
                  <Form.Control value={form.middleName} onChange={(e) => set('middleName', e.target.value)} />
                </Form.Group>
                <div className="grid grid-cols-2 gap-3">
                  <Form.Group controlId="birthDate">
                    <Form.Label>{t("Tug'ilgan sana")}</Form.Label>
                    <Form.Control type="date" value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
                  </Form.Group>
                  <Form.Group controlId="gender">
                    <Form.Label>{t('Jinsi')}</Form.Label>
                    <Form.Select value={form.gender} onChange={(e) => set('gender', e.target.value as Gender | '')}>
                      <option value="">—</option>
                      {enumOptions('gender').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </div>
                <Form.Group controlId="address" className="sm:col-span-2">
                  <Form.Label>{t('Manzil')}</Form.Label>
                  <Form.Control value={form.address} onChange={(e) => set('address', e.target.value)} />
                </Form.Group>
              </div>
            </div>

            {/* Ish rejasi va oylik */}
            {hr ? (
              <div className="flex flex-col gap-3">
                <PayHint />
                {telegramSwitch}
              </div>
            ) : (
              <div className="rounded-xl border border-line bg-surface-2/50 p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                  {t('Ish rejasi va oylik')}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Form.Group controlId="planId" className="lg:col-span-2">
                    <Form.Label>{t('Ish rejasi')}</Form.Label>
                    <Form.Select
                      value={form.planId}
                      onChange={(e) => {
                        const planId = e.target.value ? Number(e.target.value) : ''
                        setForm((prev) => ({ ...prev, planId, penaltyEnabled: planId === '' ? false : prev.penaltyEnabled }))
                      }}
                    >
                      <option value="">{t('Rejasiz (faqat kelib-ketish yoziladi)')}</option>
                      {planOptions.map((plan) => (
                        <option key={plan.id} value={plan.id}>
                          {plan.name} · {td('shift', plan.shift)} · {td('payType', plan.payType)}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Text>
                      {selectedPlan
                        ? t("Oylik turi: {type}. Davomat va jarima shu reja bo'yicha hisoblanadi.", {
                            type: td('payType', selectedPlan.payType),
                          })
                        : t("Rejasiz xodimning oyligi belgilangan qat'iy summa bo'ladi, jarima hisoblanmaydi.")}
                    </Form.Text>
                  </Form.Group>
                  <Form.Group controlId="salary" className="lg:col-span-2">
                    <Form.Label>
                      {selectedPlan?.payType === 'daily'
                        ? t('Kunlik ish haqi')
                        : selectedPlan?.payType === 'hourly'
                          ? t('Soatlik ish haqi')
                          : t('Oylik maosh')}
                    </Form.Label>
                    <MoneyInput id="salary" value={form.salary} onChange={(value) => set('salary', value)} />
                  </Form.Group>
                  <Form.Group controlId="overtimeType">
                    <Form.Label>{t("Qo'shimcha ish haqi turi")}</Form.Label>
                    <Form.Select
                      value={form.overtimeType}
                      onChange={(e) => set('overtimeType', e.target.value as OvertimeType)}
                    >
                      <option value="hourly">{t('Har soat uchun')}</option>
                      <option value="bonus">{t("Har qo'shimcha ish uchun bonus")}</option>
                    </Form.Select>
                  </Form.Group>
                  <Form.Group controlId="overtimeRate">
                    <Form.Label>{form.overtimeType === 'hourly' ? t('Soatiga') : t('Har safar uchun')}</Form.Label>
                    <MoneyInput id="overtimeRate" value={form.overtimeRate} onChange={(value) => set('overtimeRate', value)} />
                  </Form.Group>
                  <div className="flex flex-col justify-center gap-2.5 sm:col-span-2">
                    <div>
                      <Form.Check
                        type="switch"
                        id="penaltyEnabled"
                        label={t('Jarima hisoblansin')}
                        disabled={form.planId === ''}
                        checked={form.planId !== '' && form.penaltyEnabled}
                        onChange={(e) => set('penaltyEnabled', e.target.checked)}
                      />
                      {form.planId === '' && (
                        <p className="mt-1 pl-11 text-[11px] text-subtle">{t('Jarima uchun avval ish rejasini tanlang')}</p>
                      )}
                    </div>
                    {telegramSwitch}
                  </div>
                </div>
              </div>
            )}

            {/* Qurilmalar bilan sinxronlash holati */}
            {detail && (
              <div className="rounded-xl border border-line p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">{t('Qurilmalarda')}</p>
                  <Button size="xs" variant="outline-secondary" loading={syncing} onClick={resync}>
                    {!syncing && <RefreshCw />}
                    {t('Qayta yuborish')}
                  </Button>
                </div>
                {detail.deviceSync.length === 0 ? (
                  <p className="text-xs text-subtle">{t("Hali qurilma qo'shilmagan")}</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {detail.deviceSync.map((item) => (
                      <li key={item.deviceId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="text-[13px] font-medium text-fg">{item.deviceName}</span>
                        <span className="flex items-center gap-2">
                          {item.error && <span className="max-w-64 truncate text-[11px] text-danger-soft-fg">{item.error}</span>}
                          <span className="text-[11px] text-subtle">{formatDateTime(item.updatedAt)}</span>
                          <SyncStatusBadge status={item.status} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide}>
          {t('Bekor qilish')}
        </Button>
        <Button loading={saving} disabled={loading} onClick={save}>
          {!saving && <Save />}
          {t('Saqlash')}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

