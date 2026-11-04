import { t } from '../i18n'

const TZ = 'Asia/Tashkent'

/** 1250000 → "1 250 000". */
export function formatNumber(value: number | null | undefined): string {
  const n = Math.round(Number(value) || 0)
  const sign = n < 0 ? '−' : ''
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

/** 1250000 → "1 250 000 so'm". */
export function formatMoney(value: number | null | undefined): string {
  return `${formatNumber(value)} ${t("so'm")}`
}

/** Kiritilgan matndan faqat raqamlarni oladi: "1 250 000" → 1250000. */
export function parseMoney(text: string): number {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

/** Soniyalar → "HH:MM" (soat 24 dan oshishi mumkin: "176:30"). */
export function formatDuration(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Soniyalar → "1 soat 5 daq" (qisqa izoh uchun). */
export function formatDurationWords(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (h && m) return t('{h} soat {m} daq', { h, m })
  if (h) return t('{h} soat', { h })
  return t('{m} daq', { m })
}

/** "YYYY-MM-DD" → "DD.MM.YYYY". */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.slice(0, 10).split('-')
  if (!y || !m || !d) return value
  return `${d}.${m}.${y}`
}

/** ISO vaqt belgisi → "DD.MM.YYYY HH:MM" (Toshkent vaqtida). */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('day')}.${get('month')}.${get('year')} ${get('hour')}:${get('minute')}`
}

/** "HH:MM:SS" → "HH:MM". */
export function shortTime(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : '—'
}

/** Toshkent bo'yicha bugungi sana "YYYY-MM-DD". */
export function todayTashkent(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(),
  )
}

/** Toshkent bo'yicha joriy oy "YYYY-MM". */
export function currentMonth(): string {
  return todayTashkent().slice(0, 7)
}

/** Joriy vaqt "HH:MM" (Toshkent). */
export function nowTimeTashkent(): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(),
  )
}

/** "YYYY-MM-DD" ga kun qo'shadi (UTC da, vaqt zonasi siljishisiz). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Oyning birinchi kuni: "2026-10" → "2026-10-01". */
export function monthStart(month: string): string {
  return `${month}-01`
}

/** Oyning oxirgi kuni: "2026-02" → "2026-02-28". */
export function monthEnd(month: string): string {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${month}-${String(last).padStart(2, '0')}`
}

/** ISO hafta kuni (1 Du … 7 Ya) "YYYY-MM-DD" uchun. */
export function isoWeekday(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay()
  return day === 0 ? 7 : day
}

// Brauzerlarda o'zbekcha oy nomlari yo'q ("2026 M10" chiqadi) — shuning uchun ro'yxat qo'lda
const MONTHS = [
  t('Yanvar'),
  t('Fevral'),
  t('Mart'),
  t('Aprel'),
  t('May'),
  t('Iyun'),
  t('Iyul'),
  t('Avgust'),
  t('Sentyabr'),
  t('Oktyabr'),
  t('Noyabr'),
  t('Dekabr'),
]

/** "2026-10" → "Oktyabr 2026" (joriy tilda). */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1] ?? month} ${y}`
}
