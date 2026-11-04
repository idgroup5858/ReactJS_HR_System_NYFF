import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Coffee,
  Cpu,
  DownloadCloud,
  LogIn,
  MoreHorizontal,
  Pencil,
  PlugZap,
  Plus,
  Save,
  Settings2,
  Timer,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Dropdown,
  EmptyState,
  Form,
  Modal,
  PageHeader,
  Skeleton,
  Spinner,
  Tooltip,
  useConfirm,
  useToast,
} from '../../ui'
import {
  devicesApi,
  errorText,
  settingsApi,
  type Device,
  type DeviceInput,
  type DeviceStep,
  type DeviceTestResult,
} from '../../api'
import { useAsync, useInterval } from '../../lib/hooks'
import { formatDateTime } from '../../lib/format'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'

const EMPTY: DeviceInput = {
  name: '',
  ip: '',
  port: 80,
  useHttps: false,
  username: 'admin',
  password: '',
  checkEnabled: true,
  breakEnabled: false,
  overtimeEnabled: false,
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
const isIp = (value: string) => {
  const match = IPV4.exec(value.trim())
  return match !== null && match.slice(1).every((octet) => Number(octet) <= 255)
}

function ButtonSwitches({
  form,
  onChange,
}: {
  form: Pick<DeviceInput, 'checkEnabled' | 'breakEnabled' | 'overtimeEnabled'>
  onChange: (key: 'checkEnabled' | 'breakEnabled' | 'overtimeEnabled', value: boolean) => void
}) {
  const items = [
    { key: 'checkEnabled' as const, icon: LogIn, title: t('Kirish / Chiqish'), hint: t('Asosiy ish vaqti tugmalari') },
    { key: 'breakEnabled' as const, icon: Coffee, title: t('Tushlik'), hint: t('Tushlikka chiqish / qaytish') },
    { key: 'overtimeEnabled' as const, icon: Timer, title: t("Qo'shimcha ish"), hint: t("Qo'shimcha ishga keldi / ketdi") },
  ]
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {items.map((item) => (
        <label
          key={item.key}
          className={cn(
            'flex cursor-pointer flex-col gap-2 rounded-xl border p-3 transition',
            form[item.key] ? 'border-primary/50 bg-primary-soft' : 'border-line bg-surface hover:bg-surface-2',
          )}
        >
          <div className="flex items-center justify-between">
            <item.icon className={cn('size-4', form[item.key] ? 'text-primary' : 'text-subtle')} />
            <Form.Check type="switch" checked={form[item.key]} onChange={(e) => onChange(item.key, e.target.checked)} />
          </div>
          <div>
            <p className="text-[13px] font-medium text-fg">{item.title}</p>
            <p className="text-[11px] text-subtle">{item.hint}</p>
          </div>
        </label>
      ))}
    </div>
  )
}

function DeviceModal({
  device,
  show,
  onHide,
  onSaved,
}: {
  device: Device | null
  show: boolean
  onHide: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [form, setForm] = useState<DeviceInput>(EMPTY)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [test, setTest] = useState<DeviceTestResult | { error: string } | null>(null)

  useEffect(() => {
    if (!show) return
    setError('')
    setSubmitted(false)
    setTest(null)
    setForm(
      device
        ? {
            name: device.name,
            ip: device.ip,
            port: device.port,
            useHttps: device.useHttps,
            username: device.username,
            password: '',
            checkEnabled: device.checkEnabled,
            breakEnabled: device.breakEnabled,
            overtimeEnabled: device.overtimeEnabled,
          }
        : EMPTY,
    )
  }, [show, device])

  const set = <K extends keyof DeviceInput>(key: K, value: DeviceInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key === 'ip' || key === 'port' || key === 'username' || key === 'password' || key === 'useHttps') setTest(null)
  }

  const invalid = {
    name: !form.name.trim(),
    ip: !isIp(form.ip),
    username: !form.username.trim(),
    password: !device && !form.password,
  }

  const runTest = async () => {
    setSubmitted(true)
    if (invalid.ip || invalid.username || (!form.password && !device)) {
      setError(t("IP, login va parolni kiriting"))
      return
    }
    if (!form.password && device) {
      setError(t('Tekshirish uchun parolni qayta kiriting'))
      return
    }
    setError('')
    setTesting(true)
    try {
      setTest(
        await devicesApi.test({
          ip: form.ip.trim(),
          port: form.port,
          useHttps: form.useHttps,
          username: form.username.trim(),
          password: form.password,
        }),
      )
    } catch (err) {
      setTest({ error: errorText(err) })
    } finally {
      setTesting(false)
    }
  }

  const save = async () => {
    setSubmitted(true)
    setError('')
    if (invalid.name || invalid.ip || invalid.username || invalid.password) {
      setError(t("Belgilangan maydonlarni to'ldiring"))
      return
    }
    const input: DeviceInput = { ...form, name: form.name.trim(), ip: form.ip.trim(), username: form.username.trim() }
    setSaving(true)
    try {
      const saved = device
        ? await devicesApi.update(device.id, input.password ? input : { ...input, password: '' })
        : await devicesApi.create(input)
      if (saved.online) toast.success(t('Qurilma saqlandi va ulandi'))
      else toast.warning(t("Qurilma saqlandi, lekin ulanib bo'lmadi: {error}", { error: saved.lastError ?? '—' }))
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
        <Modal.Title>{device ? t('Qurilmani tahrirlash') : t("Qurilma qo'shish")}</Modal.Title>
        <p className="mt-0.5 text-xs text-subtle">{t('Hikvision FaceID terminali (ISAPI, lokal tarmoq)')}</p>
      </Modal.Header>
      <Modal.Body className="min-h-0 flex-1 overflow-y-auto">
        <Form onSubmit={save} className="flex flex-col gap-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
            <Form.Group controlId="devName" className="sm:col-span-6">
              <Form.Label>{t('Nomi')} *</Form.Label>
              <Form.Control
                value={form.name}
                placeholder={t('Masalan: Asosiy kirish')}
                isInvalid={submitted && invalid.name}
                onChange={(e) => set('name', e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="devIp" className="sm:col-span-3">
              <Form.Label>{t('IP manzil')} *</Form.Label>
              <Form.Control
                value={form.ip}
                placeholder="192.168.1.64"
                inputMode="decimal"
                isInvalid={submitted && invalid.ip}
                onChange={(e) => set('ip', e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="devPort" className="sm:col-span-1">
              <Form.Label>{t('Port')}</Form.Label>
              <Form.Control
                type="number"
                value={form.port ?? 80}
                onChange={(e) => set('port', Number(e.target.value) || 80)}
              />
            </Form.Group>
            <div className="flex items-end pb-2 sm:col-span-2">
              <Form.Check
                type="switch"
                id="devHttps"
                label="HTTPS"
                checked={form.useHttps ?? false}
                onChange={(e) => {
                  set('useHttps', e.target.checked)
                  if (e.target.checked && form.port === 80) set('port', 443)
                  if (!e.target.checked && form.port === 443) set('port', 80)
                }}
              />
            </div>
            <Form.Group controlId="devUser" className="sm:col-span-3">
              <Form.Label>{t('Login')} *</Form.Label>
              <Form.Control
                value={form.username}
                autoComplete="off"
                isInvalid={submitted && invalid.username}
                onChange={(e) => set('username', e.target.value)}
              />
            </Form.Group>
            <Form.Group controlId="devPass" className="sm:col-span-3">
              <Form.Label>
                {t('Parol')}
                {!device && ' *'}
              </Form.Label>
              <Form.Control
                type="password"
                autoComplete="new-password"
                value={form.password}
                placeholder={device ? t("O'zgartirmaslik uchun bo'sh qoldiring") : ''}
                isInvalid={submitted && invalid.password}
                onChange={(e) => set('password', e.target.value)}
              />
            </Form.Group>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline-primary" loading={testing} onClick={runTest}>
              {!testing && <PlugZap />}
              {t('Ulanishni tekshirish')}
            </Button>
            {test && 'ok' in test && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-success-soft-fg">
                <CheckCircle2 className="size-4" />
                {t('Ulandi')}: {test.model ?? '—'} · {test.serialNo ?? '—'}
              </span>
            )}
            {test && 'error' in test && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-danger-soft-fg">
                <XCircle className="size-4" />
                {test.error}
              </span>
            )}
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">{t('Terminal tugmalari')}</p>
            <ButtonSwitches form={form} onChange={(key, value) => set(key, value)} />
            <p className="mt-2 text-[11px] text-subtle">
              {t("Hamma tugma o'chiq bo'lsa, terminal tugma so'ramaydi — kirish va chiqish navbat bilan aniqlanadi.")}
            </p>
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

function StepsModal({ steps, onHide }: { steps: DeviceStep[] | null; onHide: () => void }) {
  return (
    <Modal show={steps !== null} onHide={onHide} size="sm">
      <Modal.Header closeButton>
        <Modal.Title>{t("Sozlamalar qo'llandi")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <ul className="flex flex-col gap-2">
          {steps?.map((step) => (
            <li key={step.name} className="flex items-start gap-2">
              {step.ok ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />
              )}
              <div className="min-w-0">
                <p className="text-[13px] text-fg">{step.name}</p>
                {step.error && <p className="text-[11px] text-danger-soft-fg">{step.error}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Modal.Body>
    </Modal>
  )
}

function DeviceCard({
  device,
  busy,
  onEdit,
  onApply,
  onSyncEvents,
  onSyncStaff,
  onDelete,
}: {
  device: Device
  busy: boolean
  onEdit: () => void
  onApply: () => void
  onSyncEvents: () => void
  onSyncStaff: () => void
  onDelete: () => void
}) {
  const buttons = [
    { on: device.checkEnabled, label: t('Kirish/Chiqish') },
    { on: device.breakEnabled, label: t('Tushlik') },
    { on: device.overtimeEnabled, label: t("Qo'shimcha") },
  ]
  return (
    <Card padded={false} className="flex flex-col">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3">
        <span
          className={cn(
            'mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border',
            device.online ? 'border-success/30 bg-success-soft text-success-soft-fg' : 'border-line bg-surface-2 text-subtle',
          )}
        >
          <Cpu className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-fg">{device.name}</p>
          <p className="text-xs text-subtle tnum">
            {device.useHttps ? 'https' : 'http'}://{device.ip}:{device.port}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {busy ? (
            <Spinner size="sm" />
          ) : (
            <Badge bg={device.online ? 'success' : 'danger'} dot>
              {device.online ? t('Onlayn') : t('Oflayn')}
            </Badge>
          )}
          <Dropdown>
            <Dropdown.Toggle variant="ghost" size="sm" icon caret={false} title={t('Amallar')}>
              <MoreHorizontal />
            </Dropdown.Toggle>
            <Dropdown.Menu align="end">
              <Dropdown.Item onClick={onEdit}>
                <Pencil /> {t('Tahrirlash')}
              </Dropdown.Item>
              <Dropdown.Item onClick={onApply} disabled={busy}>
                <Settings2 /> {t("Sozlamalarni qayta qo'llash")}
              </Dropdown.Item>
              <Dropdown.Item onClick={onSyncEvents} disabled={busy}>
                <DownloadCloud /> {t('Hodisalarni sinxronlash')}
              </Dropdown.Item>
              <Dropdown.Item onClick={onSyncStaff} disabled={busy}>
                <UploadCloud /> {t('Barcha xodimlarni yuborish')}
              </Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item variant="danger" onClick={onDelete}>
                <Trash2 /> {t("O'chirish")}
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-4 py-3 text-[13px]">
        <div className="flex justify-between gap-2">
          <span className="text-muted">{t('Model')}</span>
          <span className="truncate font-medium text-fg">{device.model ?? '—'}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted">{t('Seriya raqami')}</span>
          <span className="truncate font-mono text-xs text-fg">{device.serialNo ?? '—'}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted">{t('Oxirgi aloqa')}</span>
          <span className="text-fg tnum">{formatDateTime(device.lastSeenAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted">{t('Oxirgi sinxronlash')}</span>
          <span className="text-fg tnum">{formatDateTime(device.lastSyncAt)}</span>
        </div>
        {device.pendingStaff > 0 && (
          <Tooltip content={t("Bu qurilmaga hali yetkazilmagan xodim o'zgarishlari. Qurilma onlayn bo'lganda avtomatik yuboriladi.")}>
            <Badge bg="warning" className="mt-1 w-fit">
              {t('{n} ta xodim kutilmoqda', { n: device.pendingStaff })}
            </Badge>
          </Tooltip>
        )}
        {device.lastError && (
          <Alert variant="danger" className="mt-1 px-2.5 py-1.5 text-xs">
            {device.lastError}
          </Alert>
        )}
      </div>
      <div className="flex flex-wrap gap-1 border-t border-line px-4 py-2.5">
        {buttons.map((button) => (
          <Badge key={button.label} bg={button.on ? 'primary' : 'neutral'}>
            {button.label}
          </Badge>
        ))}
      </div>
    </Card>
  )
}

export default function DevicesPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const devices = useAsync(() => devicesApi.list(), [])
  const settings = useAsync(() => settingsApi.get(), [])
  const [editing, setEditing] = useState<Device | null>(null)
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [steps, setSteps] = useState<DeviceStep[] | null>(null)

  // Holat (onlayn/oflayn) har 20 soniyada yangilanadi.
  useInterval(() => {
    if (busyId === null && !open) devices.reload()
  }, 20000)

  const openModal = (device: Device | null) => {
    setEditing(device)
    setOpen(true)
  }

  const run = async (device: Device, action: () => Promise<void>) => {
    setBusyId(device.id)
    try {
      await action()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusyId(null)
      devices.reload()
    }
  }

  const apply = (device: Device) =>
    run(device, async () => {
      const result = await devicesApi.apply(device.id)
      setSteps(result.steps)
    })

  const syncEvents = (device: Device) =>
    run(device, async () => {
      const { imported } = await devicesApi.syncEvents(device.id)
      toast.success(t('{n} ta yangi hodisa olindi', { n: imported }))
    })

  const syncStaff = (device: Device) =>
    run(device, async () => {
      const result = await devicesApi.syncStaff(device.id)
      if (result.failed) toast.warning(t('{ok} / {total} xodim yuborildi, {failed} tasi xato', result))
      else toast.success(t('{total} ta xodim yuborildi', result))
    })

  const remove = async (device: Device) => {
    const ok = await confirm({
      title: t("Qurilmani o'chirish"),
      message: t("«{name}» tizimdan o'chiriladi. Terminaldagi xodimlar o'chirilmaydi.", { name: device.name }),
      confirmText: t("O'chirish"),
    })
    if (!ok) return
    try {
      await devicesApi.remove(device.id)
      toast.success(t("Qurilma o'chirildi"))
      devices.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  const serverUrl = settings.data?.serverUrls[0]

  return (
    <div>
      <PageHeader
        icon={Cpu}
        title={t('Qurilmalar')}
        description={t('FaceID terminallari: ulanish, tugmalar va sinxronlash')}
        actions={
          <Button onClick={() => openModal(null)}>
            <Plus />
            {t("Qurilma qo'shish")}
          </Button>
        }
      />

      <Alert variant="info" className="mb-4">
        {t(
          "Terminal va shu kompyuter bitta lokal tarmoqda bo'lishi kerak. Terminal hodisalarni kompyuterga yuboradi, shuning uchun kompyuter IP manzili o'zgarmas bo'lishi va Windows Firewall'da 3001-port ochiq bo'lishi kerak.",
        )}
        {serverUrl && (
          <span className="mt-1 block">
            {t('Server manzili')}: <code className="font-mono">{serverUrl}</code>
          </span>
        )}
      </Alert>

      {devices.error ? <Alert variant="danger" className="mb-3">{errorText(devices.error)}</Alert> : null}

      {devices.loading && !devices.data ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-64 rounded-card" />
          ))}
        </div>
      ) : !devices.data?.length ? (
        <EmptyState
          icon={Cpu}
          title={t("Hali qurilma qo'shilmagan")}
          description={t("Terminal IP manzili, login va parolini kiriting — tizim uni avtomatik sozlaydi.")}
          action={
            <Button onClick={() => openModal(null)}>
              <Plus />
              {t("Qurilma qo'shish")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {devices.data.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              busy={busyId === device.id}
              onEdit={() => openModal(device)}
              onApply={() => apply(device)}
              onSyncEvents={() => syncEvents(device)}
              onSyncStaff={() => syncStaff(device)}
              onDelete={() => remove(device)}
            />
          ))}
        </div>
      )}

      <DeviceModal device={editing} show={open} onHide={() => setOpen(false)} onSaved={devices.reload} />
      <StepsModal steps={steps} onHide={() => setSteps(null)} />
    </div>
  )
}
