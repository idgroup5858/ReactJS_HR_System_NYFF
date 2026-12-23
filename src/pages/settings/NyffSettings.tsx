import { useState, type ReactNode } from 'react'
import { Pencil, Plug, RefreshCw, Save, Unplug } from 'lucide-react'
import { Alert, Badge, Button, Form, Skeleton, useConfirm, useToast } from '../../ui'
import { ApiError, errorText, nyffApi, type NyffState } from '../../api'
import { useAsync, useInterval } from '../../lib/hooks'
import { useCentral } from '../../layout/central'
import { formatDateTime, formatNumber } from '../../lib/format'
import { t } from '../../i18n'

/** Standart markaz manzili (NYFF domeni). */
const DEFAULT_URL = 'https://fast.newyork24.uz'
/** Ulangan bo'lsa — navbat va oxirgi xato shu oraliqda yangilanadi. */
const REFRESH_MS = 10_000

/** Oxirgi xato kodi (`NyffState.lastError`) — ekrandagi matn. */
function lastErrorText(code: string | null): string | null {
  if (!code) return null
  if (code === 'network') return t("Markazga ulanib bo'lmadi — internet yo'q yoki markaz javob bermayapti. Hodisalar navbatda kutadi.")
  if (code === 'unauthorized') return t('Markaz kalitni qabul qilmadi — NYFF admin paneldan yangi HR kalitini nusxalab kiriting.')
  return t('Markaz xatosi: {code}', { code })
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 text-[13px] last:border-b-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-fg">{children}</dd>
    </div>
  )
}

/** Davomat NYFF admin panelga ketyapti (`hr`): oxirgi yuborilgan vaqt va hali yuborilmaganlari. */
function CentralSync({ syncedAt, pending }: { syncedAt: string | null; pending: number }) {
  return (
    <div className="mb-3 rounded-lg border border-line bg-surface-2 px-3 py-2">
      <p className="text-[13px] font-medium text-fg">{t('Davomat NYFF admin panelga yuborilmoqda')}</p>
      <p className="mb-1 mt-0.5 text-[11px] leading-snug text-subtle">
        {t("Oylik va ish rejasi ham o'sha yerda — «HR davomat» bo'limida.")}
      </p>
      <dl>
        <Row label={t('Oxirgi yuborilgan')}>{syncedAt ? formatDateTime(syncedAt) : t('Hali yuborilmagan')}</Row>
        {pending > 0 && (
          <Row label={t('Yuborilishini kutmoqda')}>
            <Badge bg="warning">{t('{n} ta hodisa', { n: formatNumber(pending) })}</Badge>
          </Row>
        )}
      </dl>
    </div>
  )
}

/**
 * Manzil va HR kaliti formasi. Birinchi ulanish yoki boshqa filial kaliti — filial nomi tasdiqlatiladi (xodimlar va
 * oylik o'sha filialga yoziladi). Markaz javob bermasa — ogohlantirish, ikkinchi bosishda "Baribir saqlash".
 */
function NyffForm({
  initialUrl,
  onSaved,
  onCancel,
}: {
  initialUrl: string
  onSaved: (state: NyffState) => void
  onCancel?: () => void
}) {
  const toast = useToast()
  const confirm = useConfirm()
  const [url, setUrl] = useState(initialUrl)
  const [key, setKey] = useState('')
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // markaz javob bermadi — keyingi saqlash `force` bilan
  const [warned, setWarned] = useState(false)

  const change = (apply: () => void) => {
    apply()
    setWarned(false)
    setError('')
  }

  const save = async () => {
    setError('')
    if (!url.trim()) return setError(t('Server manzilini kiriting'))
    if (!key.trim()) return setError(t('HR kalitini kiriting'))
    setSaving(true)
    try {
      // markaz javob bersa — har doim filial nomi tekshiriladi (ogohlantirishdan keyin internet qaytgan bo'lishi mumkin)
      const checked = await nyffApi.check(url.trim(), key.trim()).catch((err) => {
        if (warned && err instanceof ApiError && err.code === 'NYFF_UNREACHABLE') return null
        throw err
      })
      const ok =
        !checked?.changed ||
        (await confirm({
          title: t('Bu kompyuter «{branch}» filialidami?', { branch: checked.branchName ?? '—' }),
          message: t(
            "Kiritilgan kalit shu filialniki. Bu yerdagi xodimlar, ularning davomati va oyligi NYFF admin panelda shu filialga yoziladi.",
          ),
          confirmText: t('Ha, ulash'),
          variant: 'primary',
        }))
      if (!ok) return
      const next = await nyffApi.save(url.trim(), key.trim(), checked === null)
      onSaved(next)
      toast.success(
        next.branchName
          ? t('Ulandi — {branch}', { branch: next.branchName })
          : t("Saqlandi — internet bo'lganda markazga o'zi ulanadi"),
      )
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NYFF_UNREACHABLE' && !warned) setWarned(true)
      else setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form onSubmit={save} className="flex flex-col gap-3">
      {error && <Alert variant="danger">{error}</Alert>}
      {warned && (
        <Alert variant="warning">
          {t("Markazga ulanib bo'lmadi. Manzil va internetni tekshiring — baribir saqlasangiz, internet bo'lganda o'zi ulanadi.")}
        </Alert>
      )}
      <Form.Group controlId="nyffUrl">
        <Form.Label>{t('Server manzili')}</Form.Label>
        <Form.Control
          value={url}
          spellCheck={false}
          placeholder={DEFAULT_URL}
          onChange={(e) => change(() => setUrl(e.target.value))}
        />
      </Form.Group>
      <Form.Group controlId="nyffKey">
        <Form.Label>{t('HR kaliti')}</Form.Label>
        <div className="flex gap-2">
          <Form.Control
            type={visible ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            placeholder="br_….…"
            value={key}
            onChange={(e) => change(() => setKey(e.target.value))}
            className="font-mono"
          />
          <Button variant="outline-secondary" onClick={() => setVisible((v) => !v)}>
            {visible ? t('Yashirish') : t("Ko'rsatish")}
          </Button>
        </div>
        <Form.Text>{t('NYFF admin panel → Filiallar → filial → «HR kaliti» → Nusxalash')}</Form.Text>
      </Form.Group>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="outline-secondary" onClick={onCancel} disabled={saving}>
            {t('Bekor qilish')}
          </Button>
        )}
        <Button type="submit" variant={warned ? 'warning' : 'primary'} loading={saving}>
          {!saving && (warned ? <Save /> : <Plug />)}
          {warned ? t('Baribir saqlash') : t('Saqlash')}
        </Button>
      </div>
    </Form>
  )
}

/**
 * Sozlamalar → "NYFF": filial HR'i terminalda Kirish / Chiqish bosib o'tilgan hodisalarni NYFF markaziga yuboradi
 * (kassir smenasini ochish va topshirish uchun). Ulangan bo'lsa — holat, "Sinov", "O'zgartirish", "Uzish". Markaz
 * davomatni ham qabul qilsa (`GET /central` → `hr`) — uning holati ham.
 */
export default function NyffSettings() {
  const toast = useToast()
  const confirm = useConfirm()
  const { hr, state: central, refresh: refreshCentral, refreshAfterChange } = useCentral()
  const state = useAsync(() => nyffApi.get(), [])
  const data = state.data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState<'test' | 'disconnect' | null>(null)

  // Davomatning oxirgi yuborilgan vaqti va kutayotganlari ham shu oraliqda yangilanadi
  useInterval(() => {
    state.reload()
    refreshCentral()
  }, data?.configured && !editing ? REFRESH_MS : null)

  const saved = (next: NyffState) => {
    state.setData(next)
    setEditing(false)
    refreshAfterChange()
  }

  const test = async () => {
    setBusy('test')
    try {
      const next = await nyffApi.test()
      state.setData(next)
      refreshCentral()
      toast.success(t('Markaz javob berdi — {branch}', { branch: next.branchName ?? '—' }))
    } catch (err) {
      toast.error(errorText(err))
      state.reload()
    } finally {
      setBusy(null)
    }
  }

  const disconnect = async () => {
    const ok = await confirm({
      title: t("NYFF'dan uzish"),
      message: hr
        ? t(
            "Davomat va Kirish / Chiqish hodisalari NYFF admin panelga bormay qoladi. Oylik bo'limlari shu dasturda qayta ochiladi: admin panelda kiritilganlar bu yerda bo'lmaydi, bu yerda kiritilgani ham admin panelga o'tmaydi. Filialda FaceID tekshiruvi yoqilgan bo'lsa, kassirlar smena ocholmay qoladi.",
          )
        : t(
            "Kirish / Chiqish hodisalari markazga yuborilmay qoladi, navbatdagilari o'chadi. Filialda FaceID tekshiruvi yoqilgan bo'lsa, kassirlar smena ocholmay qoladi.",
          ),
      confirmText: t('Uzish'),
    })
    if (!ok) return
    setBusy('disconnect')
    try {
      state.setData(await nyffApi.disconnect())
      refreshAfterChange()
      toast.success(t('Uzildi'))
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(null)
    }
  }

  if (state.error && !data) return <Alert variant="danger">{errorText(state.error)}</Alert>
  if (!data) return <Skeleton className="h-40" />

  const intro = (
    <p className="mb-3 text-[12px] leading-relaxed text-muted">
      {!data.configured
        ? t(
            "Ulansangiz, xodimlarning kelib-ketishi NYFF markaziga yuboriladi. Admin panelda «HR davomat» bo'limi bo'lsa, xodimlar ro'yxati, oylik va to'lovlar ham o'sha yerga o'tadi. Rasmlar yuborilmaydi.",
          )
        : hr
          ? t(
              "Xodimlar ro'yxati va ularning kelib-ketishi NYFF admin panelga yuboriladi — kassir smenasi, davomat va oylik uchun. Rasmlar yuborilmaydi.",
            )
          : t(
              "Terminalda «Kirish» yoki «Chiqish» tugmasi bosib o'tilgan hodisalar NYFF markaziga yuboriladi — kassir smenasini ochish va topshirish uchun. Rasm, ism va oylik yuborilmaydi. Hodisa bo'lmasa ham har 5 daqiqada markazga «tirikman» xabari ketadi.",
            )}
    </p>
  )

  if (!data.configured || editing) {
    return (
      <>
        {intro}
        <NyffForm
          initialUrl={data.url ?? DEFAULT_URL}
          onSaved={saved}
          onCancel={data.configured ? () => setEditing(false) : undefined}
        />
      </>
    )
  }

  const errorMessage = lastErrorText(data.lastError)
  return (
    <>
      {intro}
      <div className="mb-3 flex items-center gap-2">
        {data.lastError ? (
          <Badge bg="danger" dot>
            {t("Aloqa yo'q")}
          </Badge>
        ) : (
          <Badge bg="success" dot>
            {t('Ulangan')}
          </Badge>
        )}
        <span className="truncate text-[13px] font-medium text-fg">{data.branchName ?? t('Filial hali tekshirilmagan')}</span>
      </div>
      {errorMessage && (
        <Alert variant={data.lastError === 'network' ? 'warning' : 'danger'} className="mb-3">
          {errorMessage}
        </Alert>
      )}
      {central?.importError && (
        <Alert variant="warning" className="mb-3">
          {t("Oylik ma'lumotlarini admin panel qabul qilmadi ({code}) — oylik hozircha shu dasturda. Dastur o'zi qayta urinadi.", {
            code: central.importError,
          })}
        </Alert>
      )}
      <dl className="mb-3">
        <Row label={t('Server manzili')}>{data.url}</Row>
        <Row label={t('HR kaliti')}>
          <code className="font-mono text-xs">{data.keyHint}</code>
        </Row>
        <Row label={t('Navbatda')}>
          {data.queue > 0 ? (
            <Badge bg="warning">{t('{n} ta hodisa', { n: formatNumber(data.queue) })}</Badge>
          ) : (
            t("Bo'sh")
          )}
        </Row>
        <Row label={t('Oxirgi yuborilgan')}>{formatDateTime(data.lastSentAt)}</Row>
        <Row label={t('Markaz oxirgi javobi')}>{formatDateTime(data.lastSeenAt)}</Row>
      </dl>
      {hr && central && <CentralSync syncedAt={central.syncedAt} pending={central.pending} />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline-danger" onClick={disconnect} loading={busy === 'disconnect'} disabled={busy !== null}>
          {busy !== 'disconnect' && <Unplug />}
          {t('Uzish')}
        </Button>
        <Button variant="outline-secondary" onClick={() => setEditing(true)} disabled={busy !== null}>
          <Pencil />
          {t("O'zgartirish")}
        </Button>
        <Button onClick={test} loading={busy === 'test'} disabled={busy !== null}>
          {busy !== 'test' && <RefreshCw />}
          {t('Sinov')}
        </Button>
      </div>
    </>
  )
}
