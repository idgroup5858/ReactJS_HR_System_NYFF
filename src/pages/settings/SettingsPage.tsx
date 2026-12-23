import { useEffect, useState, type ReactNode } from 'react'
import { Building2, Check, Copy, Globe, Monitor, Network, Palette, Save, SlidersHorizontal } from 'lucide-react'
import { Alert, Button, Card, Form, LanguageToggle, PageHeader, Skeleton, ThemeToggle, useToast } from '../../ui'
import { errorText, settingsApi } from '../../api'
import { copyText, useAsync } from '../../lib/hooks'
import {
  ACCENTS,
  UI_THEMES,
  accentColor,
  setAccent,
  setUiTheme,
  themeHasAccent,
  useAccent,
  useUiTheme,
  type UiThemeKey,
} from '../../theme/appearance'
import { useTheme } from '../../theme/ThemeProvider'
import { useCentral } from '../../layout/central'
import { useSession } from '../../layout/session'
import { cn } from '../../lib/cn'
import { t } from '../../i18n'
import NyffSettings from './NyffSettings'

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Palette
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Card padded={false}>
      <Card.Header>
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex size-7 items-center justify-center rounded-lg border border-line bg-surface-2 text-primary nyff:border-transparent nyff:bg-primary nyff:text-primary-fg">
            <Icon className="size-3.5" />
          </span>
          <div>
            <Card.Title>{title}</Card.Title>
            {description && <Card.Subtitle className="mt-0.5">{description}</Card.Subtitle>}
          </div>
        </div>
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card>
  )
}

/** Mavzu namunasi: fon · panel · asosiy rang (klassikda — tanlangan rang). */
function themeSwatch(key: UiThemeKey, accentFill: string) {
  return key === 'nyff' ? ['#f3f3f3', '#121212', '#f9b406'] : ['#f7f7f9', '#ffffff', accentFill]
}

export default function SettingsPage() {
  const toast = useToast()
  const accent = useAccent()
  const uiTheme = useUiTheme()
  const accentEnabled = themeHasAccent(uiTheme)
  const { resolvedTheme } = useTheme()
  const { setCompanyName } = useSession()
  const { hr, state: central } = useCentral()
  const settings = useAsync(() => settingsApi.get(), [])
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (settings.data) setName(settings.data.companyName)
  }, [settings.data])

  const saveName = async () => {
    setSaving(true)
    try {
      const saved = await settingsApi.update(name.trim())
      settings.setData(saved)
      setCompanyName(saved.companyName)
      toast.success(t('Saqlandi'))
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader icon={SlidersHorizontal} title={t('Sozlamalar')} description={t("Ko'rinish, til va tizim ma'lumotlari")} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={Palette} title={t("Ko'rinish")} description={t('Mavzu, rejim va asosiy rang shu brauzerda saqlanadi')}>
          <div className="flex flex-col gap-4">
            <div>
              <Form.Label>{t('Mavzu')}</Form.Label>
              <div role="radiogroup" aria-label={t('Mavzu')} className="grid gap-2 sm:grid-cols-2">
                {UI_THEMES.map((item) => {
                  const active = uiTheme === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setUiTheme(item.key)}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors',
                        active ? 'border-primary bg-primary-soft' : 'border-line hover:bg-surface-2',
                      )}
                    >
                      <span className="flex h-7 w-10 shrink-0 overflow-hidden rounded-md ring-1 ring-line">
                        {themeSwatch(item.key, accentColor(accent, 'light')).map((color, index) => (
                          <span key={index} className="flex-1" style={{ backgroundColor: color }} />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-fg">{item.name}</span>
                        <span className="block text-[11px] leading-snug text-subtle">{item.description}</span>
                      </span>
                      {active && <Check className="size-4 shrink-0 text-primary-soft-fg" />}
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <Form.Label>{t('Rejim')}</Form.Label>
              <ThemeToggle withLabels />
            </div>
            <div>
              <Form.Label>{t('Asosiy rang')}</Form.Label>
              <div className={cn('flex flex-wrap gap-2', !accentEnabled && 'opacity-40')}>
                {ACCENTS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    title={item.name}
                    aria-label={item.name}
                    aria-pressed={accent === item.key}
                    disabled={!accentEnabled}
                    onClick={() => setAccent(item.key)}
                    className={cn(
                      'inline-flex size-9 items-center justify-center rounded-full border-2 transition disabled:pointer-events-none',
                      accent === item.key ? 'border-fg' : 'border-transparent hover:scale-110',
                    )}
                  >
                    <span
                      className="inline-flex size-7 items-center justify-center rounded-full text-white shadow-soft"
                      style={{ background: accentColor(item.key, resolvedTheme) }}
                    >
                      {accent === item.key && <Check className="size-3.5" />}
                    </span>
                  </button>
                ))}
              </div>
              {!accentEnabled && <Form.Text>{t("Bu mavzuda asosiy rang o'zgarmaydi")}</Form.Text>}
            </div>
          </div>
        </Section>

        <Section icon={Globe} title={t('Til')} description={t('Interfeys tili (sahifa qayta yuklanadi)')}>
          <LanguageToggle alwaysFull />
          <p className="mt-3 text-[11px] text-subtle">
            {central?.bot
              ? t('Telegram xabarlari tili NYFF admin panelida sozlanadi.')
              : t("Telegram xabarlari tili «Telegram» bo'limida alohida sozlanadi.")}
          </p>
        </Section>

        <Section icon={Building2} title={t('Kompaniya')} description={t("Navbarda va Telegram xabarlarida ko'rinadi")}>
          {settings.loading && !settings.data ? (
            <Skeleton className="h-9" />
          ) : (
            <Form onSubmit={saveName} className="flex gap-2">
              <Form.Control
                value={name}
                placeholder={t('Kompaniya nomi')}
                aria-label={t('Kompaniya nomi')}
                onChange={(e) => setName(e.target.value)}
              />
              <Button type="submit" loading={saving}>
                {!saving && <Save />}
                {t('Saqlash')}
              </Button>
            </Form>
          )}
        </Section>

        <Section
          icon={Monitor}
          title={t('Boshqa kompyuterlardan kirish')}
          description={t('Shu tarmoqdagi boshqa kompyuter yoki telefondan brauzerda oching')}
        >
          {settings.error ? (
            <Alert variant="danger">{errorText(settings.error)}</Alert>
          ) : !settings.data ? (
            <Skeleton className="h-16" />
          ) : settings.data.serverUrls.length === 0 ? (
            <p className="text-[13px] text-muted">{t('Tarmoq manzili aniqlanmadi')}</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {settings.data.serverUrls.map((url) => (
                <li key={url} className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-1.5">
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-fg">{url}</code>
                  <Button
                    size="xs"
                    variant="ghost"
                    icon
                    aria-label={t('Nusxalash')}
                    onClick={async () => {
                      if (await copyText(url)) toast.success(t('Nusxalandi'))
                    }}
                  >
                    <Copy />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[11px] text-subtle">
            {t("Ochilmasa: Windows Firewall'da 3001-port uchun kiruvchi ulanishga ruxsat bering.")}
          </p>
        </Section>

        <Section
          icon={Network}
          title={t('NYFF')}
          description={
            hr
              ? t('New York Fast Food markazi — kassir smenasi va xodimlar davomati')
              : t('New York Fast Food markazi — kassir smenasi uchun Kirish / Chiqish hodisalari')
          }
        >
          <NyffSettings />
        </Section>
      </div>
    </div>
  )
}
