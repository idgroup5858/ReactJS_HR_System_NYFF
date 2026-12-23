import { useEffect, useMemo, useState } from 'react'
import { Copy, Download, ExternalLink, RefreshCw, UserMinus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Button, EmptyState, Form, Modal, Spinner, Table, useConfirm, useToast } from '../../ui'
import { devicesApi, errorText, staffApi, type DeviceUser, type Staff } from '../../api'
import { copyText, useAsync } from '../../lib/hooks'
import { useCentral } from '../../layout/central'
import { todayTashkent } from '../../lib/format'
import { t } from '../../i18n'

/** Xodimning shaxsiy Telegram havolasi: shu havolani ochib Start bosgan odamga xodimning xabarlari keladi. */
export function TelegramLinkModal({ staff, onHide }: { staff: Staff | null; onHide: () => void }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!staff) return
    setUrl(undefined)
    setError('')
    staffApi
      .telegramLink(staff.id)
      .then((res) => setUrl(res.url))
      .catch((err) => setError(errorText(err)))
  }, [staff])

  const regenerate = async () => {
    if (!staff) return
    const ok = await confirm({
      title: t('Havolani yangilash'),
      message: t("Eski havola ishlamay qoladi, xodimning obunasi ham bekor bo'ladi — u yangi havolada qayta Start bosishi kerak."),
      confirmText: t('Yangilash'),
      variant: 'primary',
    })
    if (!ok) return
    setBusy(true)
    try {
      setUrl((await staffApi.regenerateTelegramLink(staff.id)).url)
      toast.success(t('Yangi havola yaratildi'))
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={staff !== null} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>{t('Shaxsiy Telegram havola')}</Modal.Title>
        <p className="mt-0.5 text-xs text-subtle">{staff?.fullName}</p>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-3">
        {error ? (
          <Alert variant="danger">{error}</Alert>
        ) : url === undefined ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : url === null ? (
          <Alert variant="warning">
            {t('Telegram bot hali ulanmagan.')}{' '}
            <Link to="/telegram" className="font-medium underline" onClick={onHide}>
              {t('Botni ulash')}
            </Link>
          </Alert>
        ) : (
          <>
            <p>
              {t(
                "Havolani xodimga yuboring. U havolani ochib Start bosgach, o'zining kelib-ketishi, oyligi va ruxsatlari haqida xabar oladi.",
              )}
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-fg">{url}</code>
            </div>
            {staff?.telegramSubscribed && <Badge bg="success" dot>{t("Xodim obuna bo'lgan")}</Badge>}
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        {url && (
          <>
            <Button variant="ghost" loading={busy} onClick={regenerate}>
              {!busy && <RefreshCw />}
              {t('Yangilash')}
            </Button>
            <Button as="a" href={url} target="_blank" rel="noreferrer" variant="outline-secondary">
              <ExternalLink />
              {t('Ochish')}
            </Button>
            <Button
              onClick={async () => {
                if (await copyText(url)) toast.success(t('Havola nusxalandi'))
              }}
            >
              <Copy />
              {t('Nusxalash')}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  )
}

/** Ishdan bo'shatish: sana tanlanadi, xodim qurilmalardan o'chiriladi. */
export function DismissModal({
  staff,
  onHide,
  onDone,
}: {
  staff: Staff | null
  onHide: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const { hr } = useCentral()
  const [date, setDate] = useState(todayTashkent())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (staff) setDate(todayTashkent())
  }, [staff])

  const submit = async () => {
    if (!staff || !date) return
    setBusy(true)
    try {
      await staffApi.dismiss(staff.id, date)
      toast.success(t("{name} ishdan bo'shatildi", { name: staff.fullName }))
      onDone()
      onHide()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={staff !== null} onHide={onHide} size="sm">
      <Modal.Header closeButton>
        <Modal.Title>{t("Ishdan bo'shatish")}</Modal.Title>
        <p className="mt-0.5 text-xs text-subtle">{staff?.fullName}</p>
      </Modal.Header>
      <Modal.Body className="flex flex-col gap-3">
        <Form.Group controlId="dismissDate">
          <Form.Label>{t("Bo'shatilgan sana")}</Form.Label>
          <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Form.Group>
        <Alert variant="info">
          {hr
            ? t("Xodim terminallardan o'chiriladi, tarixi saqlanadi. Keyin «Xodimlar → Ishdan bo'shatilganlar» bo'limidan qayta tiklash mumkin.")
            : t("Xodim terminallardan o'chiriladi, tarixi saqlanadi. Keyin «Moliya → Ishdan bo'shatilganlar» bo'limidan qayta tiklash mumkin.")}
        </Alert>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide}>
          {t('Bekor qilish')}
        </Button>
        <Button variant="danger" loading={busy} onClick={submit}>
          {!busy && <UserMinus />}
          {t("Bo'shatish")}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

/** Terminalda oldindan bor xodimlarni tizimga olib kirish (yuz rasmi bilan). */
export function ImportModal({ show, onHide, onDone }: { show: boolean; onHide: () => void; onDone: () => void }) {
  const toast = useToast()
  const { hr } = useCentral()
  const devices = useAsync(() => (show ? devicesApi.list() : Promise.resolve([])), [show])
  const [deviceId, setDeviceId] = useState<number | ''>('')
  const [users, setUsers] = useState<DeviceUser[] | null>(null)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!show) return
    setDeviceId('')
    setUsers(null)
    setSelected(new Set())
    setError('')
  }, [show])

  const load = async (id: number) => {
    setDeviceId(id)
    setUsers(null)
    setSelected(new Set())
    setError('')
    setLoadingUsers(true)
    try {
      const list = await devicesApi.users(id)
      setUsers(list)
      setSelected(new Set(list.filter((u) => !u.existsInSystem).map((u) => u.employeeNo)))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setLoadingUsers(false)
    }
  }

  const importable = useMemo(() => users?.filter((u) => !u.existsInSystem) ?? [], [users])
  const allChecked = importable.length > 0 && importable.every((u) => selected.has(u.employeeNo))

  const toggle = (employeeNo: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(employeeNo)) next.delete(employeeNo)
      else next.add(employeeNo)
      return next
    })

  const submit = async () => {
    if (deviceId === '' || selected.size === 0) return
    setBusy(true)
    try {
      const result = await devicesApi.import(deviceId, [...selected])
      toast.success(t("{imported} ta xodim import qilindi, {skipped} ta o'tkazib yuborildi", result))
      onDone()
      onHide()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{t('Terminaldan import')}</Modal.Title>
        <p className="mt-0.5 text-xs text-subtle">
          {hr
            ? t("Terminalda avvaldan bor xodimlar yuz rasmi bilan tizimga qo'shiladi. Oylik va ish rejasi NYFF admin panelida belgilanadi.")
            : t("Terminalda avvaldan bor xodimlar yuz rasmi bilan tizimga qo'shiladi. Oylik va ish rejasini keyin belgilaysiz.")}
        </p>
      </Modal.Header>
      <Modal.Body className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        <Form.Group controlId="importDevice">
          <Form.Label>{t('Qurilma')}</Form.Label>
          <Form.Select
            value={deviceId}
            onChange={(e) => e.target.value && load(Number(e.target.value))}
            disabled={devices.loading}
          >
            <option value="">{t('Qurilmani tanlang')}</option>
            {devices.data?.map((device) => (
              <option key={device.id} value={device.id} disabled={!device.online}>
                {device.name} ({device.ip}){device.online ? '' : ` — ${t('oflayn')}`}
              </option>
            ))}
          </Form.Select>
        </Form.Group>

        {error && <Alert variant="danger">{error}</Alert>}

        {loadingUsers ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : users === null ? null : users.length === 0 ? (
          <EmptyState title={t("Terminalda xodim yo'q")} />
        ) : (
          <Table responsive>
            <thead>
              <tr>
                <th className="w-10">
                  <Form.Check
                    aria-label={t('Hammasini tanlash')}
                    checked={allChecked}
                    onChange={() =>
                      setSelected(allChecked ? new Set() : new Set(importable.map((u) => u.employeeNo)))
                    }
                  />
                </th>
                <th>{t('Tabel')}</th>
                <th>{t('Ism')}</th>
                <th>{t('Yuz')}</th>
                <th>{t('Holat')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.employeeNo} className={user.existsInSystem ? 'opacity-55' : undefined}>
                  <td>
                    <Form.Check
                      aria-label={user.name}
                      disabled={user.existsInSystem}
                      checked={selected.has(user.employeeNo)}
                      onChange={() => toggle(user.employeeNo)}
                    />
                  </td>
                  <td className="tnum">{user.employeeNo}</td>
                  <td className="font-medium text-fg">{user.name || '—'}</td>
                  <td>{user.hasFace ? <Badge bg="success">{t('Bor')}</Badge> : <Badge>{t("Yo'q")}</Badge>}</td>
                  <td>
                    {user.existsInSystem ? <Badge bg="neutral">{t('Tizimda bor')}</Badge> : <Badge bg="primary">{t('Yangi')}</Badge>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
      <Modal.Footer>
        <span className="mr-auto text-xs text-subtle">{t('Tanlangan: {n}', { n: selected.size })}</span>
        <Button variant="outline-secondary" onClick={onHide}>
          {t('Bekor qilish')}
        </Button>
        <Button loading={busy} disabled={selected.size === 0} onClick={submit}>
          {!busy && <Download />}
          {t('Import qilish')}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
