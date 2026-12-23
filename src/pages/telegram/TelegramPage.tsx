import { useState, type ReactNode } from 'react'
import { Bot, Copy, ExternalLink, Link2, Plug, RefreshCw, Send, Trash2, Unplug, Users } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Form,
  PageHeader,
  PaginationBar,
  Segmented,
  Skeleton,
  Table,
  useConfirm,
  useToast,
} from '../../ui'
import { errorText, telegramApi, type TelegramEventMode, type TelegramState, type TelegramSubscriber } from '../../api'
import { copyText, useAsync, usePaged } from '../../lib/hooks'
import { formatDateTime } from '../../lib/format'
import { useCentral } from '../../layout/central'
import { InfoRow } from '../../components/common'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const SUBSCRIBERS_PER_PAGE = 15

const EVENT_MODE_OPTIONS: { value: TelegramEventMode; label: string; hint: string }[] = [
  {
    value: 'all',
    label: t('Barcha hodisalarni yuborish'),
    hint: t("Har bir Kirish va Chiqish, tushlik va qo'shimcha ish ham alohida xabar bo'lib keladi."),
  },
  {
    value: 'check',
    label: t('Faqat Kirish va Chiqish'),
    hint: t("Terminalda Kirish yoki Chiqish bosilganda xabar keladi. Tushlik va qo'shimcha ish yuborilmaydi."),
  },
  {
    value: 'daily',
    label: t('Kuniga bir marta Kirish va Chiqish'),
    hint: t(
      "Har bir xodim uchun kuniga ko'pi bilan 2 ta xabar: kunning birinchi Kirishi va birinchi Chiqishi. Keyingi bosishlar, tushlik va qo'shimcha ish yuborilmaydi.",
    ),
  },
]

function TokenForm({ onSaved, compact = false }: { onSaved: (state: TelegramState) => void; compact?: boolean }) {
  const toast = useToast()
  const [token, setToken] = useState('')
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setError('')
    if (!token.trim()) {
      setError(t('Bot tokenini kiriting'))
      return
    }
    setSaving(true)
    try {
      onSaved(await telegramApi.setToken(token.trim()))
      setToken('')
      toast.success(t('Bot ulandi'))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form onSubmit={save} className="flex flex-col gap-2">
      {error && <Alert variant="danger">{error}</Alert>}
      <Form.Group controlId="botToken">
        {!compact && <Form.Label>{t('Bot tokeni')}</Form.Label>}
        <div className="flex gap-2">
          <Form.Control
            type={visible ? 'text' : 'password'}
            autoComplete="off"
            placeholder="123456789:AAE…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="font-mono"
          />
          <Button variant="outline-secondary" onClick={() => setVisible((v) => !v)}>
            {visible ? t('Yashirish') : t("Ko'rsatish")}
          </Button>
          <Button type="submit" loading={saving}>
            {!saving && <Plug />}
            {compact ? t('Almashtirish') : t('Ulash')}
          </Button>
        </div>
      </Form.Group>
    </Form>
  )
}

function HowTo() {
  const steps = [
    t("Telegramda @BotFather ni oching va /newbot buyrug'ini yuboring."),
    t('Botga nom va username bering (oxiri «bot» bilan tugashi kerak).'),
    t('BotFather bergan tokenni nusxalab, shu yerga kiriting.'),
    t("Rahbar havolasini rahbarlarga, xodimning shaxsiy havolasini («Xodimlar» bo'limida) xodimga yuboring."),
    t("Havolani ochib «Start» bosgan odam obuna bo'ladi."),
  ]
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[13px] text-muted marker:text-subtle">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  )
}

function BotLink({ username }: { username: string | null }) {
  return (
    <a
      href={`https://t.me/${username}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline"
    >
      @{username}
      <ExternalLink className="size-3.5" />
    </a>
  )
}

function PendingMessages({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <Alert variant="warning">
      {t('Navbatda {n} ta xabar kutmoqda (internet yoki Telegram cheklovi).', { n: count })}
    </Alert>
  )
}

/** Obunachilar ro'yxati. `central` — umumiy bot: faqat shu filial xodimlari (rahbarlar NYFF admin panelida). */
function SubscribersCard({
  subscribers,
  busy,
  onRemove,
  central = false,
}: {
  subscribers: TelegramSubscriber[]
  busy: string | null
  onRemove: (subscriber: TelegramSubscriber) => void
  central?: boolean
}) {
  // Har xodim o'z havolasi bilan obuna bo'ladi — ro'yxat xodimlar soni bilan o'sadi
  const pages = usePaged(subscribers, SUBSCRIBERS_PER_PAGE, 'subscribers')

  return (
    <Card padded={false}>
      <Card.Header>
        <Card.Title className="inline-flex items-center gap-2">
          <Users className="size-4 text-primary" />
          {central ? t("Obuna bo'lgan xodimlar") : t('Obunachilar')}
        </Card.Title>
        <span className="text-xs text-subtle">{subscribers.length}</span>
      </Card.Header>
      {subscribers.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={Users}
            title={t("Hali obunachi yo'q")}
            description={
              central
                ? t("Xodimga shaxsiy havolasini yuboring — ochib Start bosgach shu yerda paydo bo'ladi. Havola «Xodimlar» bo'limida, xodim amallari menyusida.")
                : t("Havolani yuboring — ochib Start bosgan odam shu yerda paydo bo'ladi.")
            }
            className="py-8"
          />
        </div>
      ) : (
        <Table responsive={false}>
          <thead>
            <tr>
              <th>{t('Kim')}</th>
              {!central && <th>{t('Turi')}</th>}
              <th className="hidden md:table-cell">{t('Telegram')}</th>
              <th className="hidden sm:table-cell">{t("Qo'shilgan")}</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {pages.pageItems.map((subscriber) => (
              <tr key={subscriber.id}>
                <td className="font-medium text-fg">{subscriber.staffName ?? subscriber.telegramName ?? '—'}</td>
                {!central && (
                  <td>
                    <Badge bg={subscriber.kind === 'manager' ? 'primary' : 'neutral'}>
                      {td('subscriberKind', subscriber.kind)}
                    </Badge>
                  </td>
                )}
                <td className="hidden text-muted md:table-cell">
                  {subscriber.telegramName ?? '—'} <span className="font-mono text-[11px] text-subtle">{subscriber.chatId}</span>
                </td>
                <td className="hidden text-muted tnum sm:table-cell">{formatDateTime(subscriber.createdAt)}</td>
                <td>
                  <Button
                    size="xs"
                    variant="ghost"
                    icon
                    aria-label={t("O'chirish")}
                    loading={busy === `sub-${subscriber.id}`}
                    onClick={() => onRemove(subscriber)}
                  >
                    {busy !== `sub-${subscriber.id}` && <Trash2 />}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {pages.paged && (
        <PaginationBar
          page={pages.page}
          limit={SUBSCRIBERS_PER_PAGE}
          total={pages.total}
          onChange={pages.setPage}
          className="mt-0 border-t border-line px-4 py-3"
        />
      )}
    </Card>
  )
}

/** Umumiy bot: token, rahbarlar, til va xabar rejimi NYFF admin panelida — bu yerda faqat holat va sinov. */
function CentralBotCard({
  username,
  central,
  pendingMessages,
  testButton,
}: {
  username: string | null
  central: NonNullable<TelegramState['central']>
  pendingMessages: number
  testButton: ReactNode
}) {
  return (
    <Card padded={false}>
      <Card.Header>
        <Card.Title className="inline-flex items-center gap-2">
          <Bot className="size-4 text-primary" />
          {t('Umumiy bot')}
        </Card.Title>
        <Badge bg="success" dot>
          {t('Ulangan')}
        </Badge>
      </Card.Header>
      <Card.Body className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BotLink username={username} />
          {testButton}
        </div>
        <div>
          <InfoRow label={t('Filial')}>{central.branchName}</InfoRow>
          <InfoRow label={t('Rahbarlar')} className="border-t border-line">
            {central.managers > 0 ? t('{n} ta', { n: central.managers }) : t("Hali yo'q")}
          </InfoRow>
        </div>
        <Alert variant="info">
          {t("Bot hamma filial uchun bitta. U NYFF admin panelida boshqariladi: «AI → Telegram → HR boti».")}
        </Alert>
        <PendingMessages count={pendingMessages} />
      </Card.Body>
    </Card>
  )
}

export default function TelegramPage() {
  const toast = useToast()
  const confirm = useConfirm()
  // Umumiy bot sahifa ochiq turganda ulansa / uzilsa yoki rahbarlar soni o'zgarsa — holat qayta o'qiladi
  const centralBot = useCentral().state?.bot
  const state = useAsync(() => telegramApi.state(), [centralBot?.username, centralBot?.managers])
  const data = state.data
  const [busy, setBusy] = useState<string | null>(null)

  const act = async (key: string, action: () => Promise<void>) => {
    setBusy(key)
    try {
      await action()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(null)
    }
  }

  const disconnect = async () => {
    const ok = await confirm({
      title: t('Botni uzish'),
      message: t("Xabarlar yuborilmay qoladi. Obunachilar ro'yxati saqlanadi."),
      confirmText: t('Uzish'),
    })
    if (ok) act('disconnect', async () => state.setData(await telegramApi.removeToken()))
  }

  const regenerate = async () => {
    const ok = await confirm({
      title: t('Rahbar havolasini yangilash'),
      message: t("Eski havola ishlamay qoladi, ulangan rahbarlar ham uziladi — ular yangi havolada qayta Start bosishi kerak."),
      confirmText: t('Yangilash'),
      variant: 'primary',
    })
    if (ok)
      act('regenerate', async () => {
        state.setData(await telegramApi.regenerateManagerLink())
        toast.success(t('Yangi havola yaratildi'))
      })
  }

  const removeSubscriber = async (subscriber: TelegramSubscriber) => {
    const ok = await confirm({
      title: t("Obunachini o'chirish"),
      message: subscriber.staffName ?? subscriber.telegramName ?? subscriber.chatId,
      confirmText: t("O'chirish"),
    })
    if (!ok) return
    act(`sub-${subscriber.id}`, async () => {
      await telegramApi.removeSubscriber(subscriber.id)
      state.reload()
    })
  }

  const testButton = (
    <Button
      size="sm"
      variant="outline-secondary"
      loading={busy === 'test'}
      disabled={data?.central?.managers === 0}
      onClick={() =>
        act('test', async () => {
          const { sent } = await telegramApi.test()
          toast.success(t('{n} ta rahbarga sinov xabari yuborildi', { n: sent }))
        })
      }
    >
      {busy !== 'test' && <Send />}
      {t('Sinov xabari')}
    </Button>
  )

  return (
    <div>
      <PageHeader
        icon={Send}
        title={t('Telegram')}
        description={t("Kelib-ketish, to'lov va ruxsat xabarlari Telegram bot orqali")}
      />

      {state.error ? <Alert variant="danger" className="mb-3">{errorText(state.error)}</Alert> : null}

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-48 rounded-card" />
          <Skeleton className="h-48 rounded-card" />
        </div>
      ) : data.central ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <CentralBotCard
            username={data.botUsername}
            central={data.central}
            pendingMessages={data.pendingMessages}
            testButton={testButton}
          />
          <SubscribersCard central subscribers={data.subscribers} busy={busy} onRemove={removeSubscriber} />
        </div>
      ) : !data.configured ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Card padded={false}>
            <Card.Header>
              <Card.Title className="inline-flex items-center gap-2">
                <Bot className="size-4 text-primary" />
                {t('Botni ulash')}
              </Card.Title>
            </Card.Header>
            <Card.Body>
              <TokenForm onSaved={state.setData} />
              <p className="mt-2 text-[11px] text-subtle">
                {t("Token faqat shu kompyuterdagi bazada saqlanadi. Bot xabarlarni internet orqali yuboradi — tashqi manzil kerak emas.")}
              </p>
            </Card.Body>
          </Card>
          <Card padded={false}>
            <Card.Header>
              <Card.Title>{t("Qanday ulanadi")}</Card.Title>
            </Card.Header>
            <Card.Body>
              <HowTo />
            </Card.Body>
          </Card>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card padded={false}>
              <Card.Header>
                <Card.Title className="inline-flex items-center gap-2">
                  <Bot className="size-4 text-primary" />
                  {t('Bot')}
                </Card.Title>
                <Badge bg="success" dot>
                  {t('Ulangan')}
                </Badge>
              </Card.Header>
              <Card.Body className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <BotLink username={data.botUsername} />
                  <div className="flex gap-2">
                    {testButton}
                    <Button size="sm" variant="outline-danger" loading={busy === 'disconnect'} onClick={disconnect}>
                      {busy !== 'disconnect' && <Unplug />}
                      {t('Uzish')}
                    </Button>
                  </div>
                </div>
                <div>
                  <Form.Label>{t('Xabarlar tili')}</Form.Label>
                  <Segmented<'uz' | 'ru'>
                    value={data.language}
                    onChange={(language) =>
                      act('language', async () => {
                        state.setData(await telegramApi.updateSettings({ language }))
                      })
                    }
                    options={[
                      { value: 'uz', label: "O'zbekcha" },
                      { value: 'ru', label: 'Русский' },
                    ]}
                  />
                </div>
                <div>
                  <Form.Label>{t('Kelib-ketish xabarlari')}</Form.Label>
                  <div className="flex flex-col gap-2.5">
                    {EVENT_MODE_OPTIONS.map((option) => (
                      <div key={option.value}>
                        <Form.Check
                          type="radio"
                          name="telegramEventMode"
                          id={`eventMode-${option.value}`}
                          label={<span className="text-[13px] font-medium text-fg">{option.label}</span>}
                          checked={data.eventMode === option.value}
                          disabled={busy === 'eventMode'}
                          onChange={() =>
                            act('eventMode', async () => {
                              state.setData(await telegramApi.updateSettings({ eventMode: option.value }))
                              toast.success(t('Saqlandi'))
                            })
                          }
                        />
                        <p className="ml-6 mt-0.5 text-[11px] leading-snug text-subtle">{option.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <PendingMessages count={data.pendingMessages} />
                <details className="text-[13px]">
                  <summary className="cursor-pointer text-muted hover:text-fg">{t('Tokenni almashtirish')}</summary>
                  <div className="mt-2">
                    <TokenForm compact onSaved={state.setData} />
                  </div>
                </details>
              </Card.Body>
            </Card>

            <Card padded={false}>
              <Card.Header>
                <Card.Title className="inline-flex items-center gap-2">
                  <Link2 className="size-4 text-primary" />
                  {t('Rahbar havolasi')}
                </Card.Title>
              </Card.Header>
              <Card.Body className="flex flex-col gap-3">
                <p className="text-[13px] text-muted">
                  {t("Bu havolani ochib Start bosgan har bir kishi barcha xodimlarning kelib-ketishi va moliya xabarlarini oladi.")}
                </p>
                {data.managerLink ? (
                  <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-fg">{data.managerLink}</code>
                  </div>
                ) : (
                  <Alert variant="warning">{t('Havola hali yaratilmagan')}</Alert>
                )}
                <div className="flex flex-wrap gap-2">
                  {data.managerLink && (
                    <Button
                      size="sm"
                      onClick={async () => {
                        if (data.managerLink && (await copyText(data.managerLink))) toast.success(t('Havola nusxalandi'))
                      }}
                    >
                      <Copy />
                      {t('Nusxalash')}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" loading={busy === 'regenerate'} onClick={regenerate}>
                    {busy !== 'regenerate' && <RefreshCw />}
                    {t('Yangilash')}
                  </Button>
                </div>
                <p className="text-[11px] text-subtle">
                  {t("Xodimning shaxsiy havolasi «Xodimlar» bo'limida, xodim amallari menyusida.")}
                </p>
              </Card.Body>
            </Card>
          </div>

          <SubscribersCard subscribers={data.subscribers} busy={busy} onRemove={removeSubscriber} />
        </div>
      )}
    </div>
  )
}
