import { useSyncExternalStore } from 'react'
import { t } from '../i18n'

/*
 * Tizimning asosiy rangi (accent). ERP dagi palitra bilan bir xil, lekin HR da tanlov
 * faqat shu brauzerda saqlanadi (serverga yuborilmaydi).
 *
 * Har bir variant — OKLCH tonlari (`h`) va to'yinganligi (`c`). Shundan primary, uning
 * "soft" va hover tonlari, fokus halqasi hamda neytral ranglar tonlanishi chiqariladi.
 * Muvaffaqiyat/xavf/ogohlantirish ranglari holat belgisi bo'lgani uchun o'zgarmaydi.
 */
export const ACCENTS = [
  { key: 'indigo', name: t('Indigo'), h: 273, c: 0.21 },
  { key: 'blue', name: t("Ko'k"), h: 250, c: 0.19 },
  { key: 'cyan', name: t('Havorang'), h: 220, c: 0.12 },
  { key: 'teal', name: t('Feruza'), h: 185, c: 0.1 },
  { key: 'green', name: t('Yashil'), h: 150, c: 0.15 },
  { key: 'amber', name: t('Qahrabo'), h: 70, c: 0.12 },
  { key: 'orange', name: t("To'q sariq"), h: 45, c: 0.17 },
  { key: 'red', name: t('Qizil'), h: 25, c: 0.2 },
  { key: 'pink', name: t('Pushti'), h: 350, c: 0.2 },
  { key: 'violet', name: t('Binafsha'), h: 305, c: 0.21 },
] as const

export type AccentKey = (typeof ACCENTS)[number]['key']
type Accent = (typeof ACCENTS)[number]

export const DEFAULT_ACCENT: AccentKey = 'indigo'

/*
 * Mavzu — butun ko'rinish uslubi (yorug'/qorong'i rejim va asosiy rangdan alohida), `<html data-theme>` orqali.
 * `nyff` (standart) — ReactJS_NYFF admin paneli uslubi: tokenlari `index.css` dagi `[data-theme='nyff']`,
 * asosiy rangi doim taksi sarig'i. `classic` — `data-theme` siz, `index.css` dagi asosiy tokenlar + tanlangan rang.
 */
export const UI_THEMES = [
  { key: 'nyff', name: 'NYFF', description: t('Qora panel, sariq aksent, Poppins shrifti') },
  { key: 'classic', name: t('Klassik'), description: t('Tanlangan asosiy rang, yengil soyalar') },
] as const

export type UiThemeKey = (typeof UI_THEMES)[number]['key']

export const DEFAULT_UI_THEME: UiThemeKey = 'nyff'

/** Asosiy rangni tanlash faqat klassik mavzuda — NYFF ning rangi o'zgarmaydi. */
export const themeHasAccent = (key: UiThemeKey) => key === 'classic'

const KEY = 'accent'
const CSS_KEY = 'accentCss' // index.html shu bilan ranglarni React yuklanmasdan oldin qo'yadi
const THEME_KEY = 'uiTheme' // index.html shu bilan `data-theme` ni oldindan qo'yadi
const STYLE_ID = 'app-accent'

const find = (key: string | null) => ACCENTS.find((accent) => accent.key === key)
const num = (value: number) => Number(value.toFixed(4))
const color = (l: number, c: number, h: number, alpha?: number) =>
  `oklch(${l} ${num(c)} ${h}${alpha === undefined ? '' : ` / ${alpha}`})`

/** OKLCH → sRGB [0..255]. */
function oklchToRgb(l: number, c: number, h: number): number[] {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s3 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ]
  return linear.map((value) => {
    const x = Math.min(1, Math.max(0, value))
    const gamma = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
    return Math.round(gamma * 255)
  })
}

/** Soyalar `hsl()` komponentida yoziladi, shuning uchun rangning HSL tonini topamiz. */
function hslHue([r, g, b]: number[]) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const max = Math.max(rn, gn, bn)
  const delta = max - Math.min(rn, gn, bn)
  if (delta === 0) return 0
  const raw = max === rn ? ((gn - bn) / delta) % 6 : max === gn ? (bn - rn) / delta + 2 : (rn - gn) / delta + 4
  return Math.round((((raw * 60) % 360) + 360) % 360)
}

function lightTokens({ h, c }: Accent) {
  return {
    '--app-bg': color(0.985, 0.002, h),
    '--app-bg-accent': color(0.967, 0.006, h),
    '--surface-2': color(0.975, 0.003, h),
    '--surface-3': color(0.955, 0.005, h),
    '--border': color(0.917, 0.005, h),
    '--border-strong': color(0.86, 0.007, h),
    '--fg': color(0.21, 0.014, h),
    '--fg-muted': color(0.52, 0.012, h),
    '--fg-subtle': color(0.645, 0.012, h),
    '--primary': color(0.55, c, h),
    '--primary-hover': color(0.49, c, h),
    '--primary-soft': color(0.955, c * 0.12, h),
    '--primary-soft-fg': color(0.45, c * 0.9, h),
    '--app-glow': color(0.955, 0.03, (h + 40) % 360),
    '--ring': color(0.55, c, h, 0.35),
    '--overlay': color(0.21, 0.014, h, 0.45),
    '--shadow-color': `${hslHue(oklchToRgb(0.55, c, h))} 20% 40%`,
  }
}

function darkTokens({ h, c }: Accent) {
  return {
    '--app-bg': color(0.165, 0.008, h),
    '--app-bg-accent': color(0.185, 0.01, h),
    '--surface': color(0.205, 0.011, h),
    '--surface-2': color(0.235, 0.012, h),
    '--surface-3': color(0.27, 0.013, h),
    '--border': color(0.29, 0.013, h),
    '--border-strong': color(0.36, 0.015, h),
    '--fg': color(0.965, 0.003, h),
    '--fg-muted': color(0.72, 0.014, h),
    '--fg-subtle': color(0.6, 0.014, h),
    '--primary': color(0.65, c * 0.9, h),
    '--primary-hover': color(0.71, c * 0.86, h),
    '--primary-fg': color(0.15, 0.02, h),
    '--primary-soft': color(0.65, c * 0.9, h, 0.16),
    '--primary-soft-fg': color(0.8, c * 0.57, h),
    '--app-glow': color(0.7, 0.14, (h + 40) % 360, 0.16),
    '--ring': color(0.65, c * 0.9, h, 0.45),
    '--overlay': color(0.12, 0.01, h, 0.65),
    '--shadow-color': `${hslHue(oklchToRgb(0.65, c * 0.9, h))} 40% 2%`,
  }
}

const block = (selector: string, tokens: Record<string, string>) =>
  `${selector}{${Object.entries(tokens)
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}`

/** Tokenlarni almashtiradigan CSS. Selektorlar `index.css` dagi `:root`/`.dark` dan kuchliroq. */
function buildCss(key: string) {
  const accent = find(key)
  if (!accent || accent.key === DEFAULT_ACCENT) return ''
  return block(':root:root', lightTokens(accent)) + block(':root.dark', darkTokens(accent))
}

/** Grafiklar uchun aniq rang (CSS o'zgaruvchisi o'qilmaydigan joylar). */
export function accentColor(key: string, mode: 'light' | 'dark') {
  const accent = find(key) ?? ACCENTS[0]
  return mode === 'dark' ? color(0.65, accent.c * 0.9, accent.h) : color(0.55, accent.c, accent.h)
}

// ------------------------------------------------------------------ holat

function readCached(): AccentKey {
  try {
    return find(localStorage.getItem(KEY))?.key ?? DEFAULT_ACCENT
  } catch {
    return DEFAULT_ACCENT
  }
}

function readCachedTheme(): UiThemeKey {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return UI_THEMES.find((theme) => theme.key === stored)?.key ?? DEFAULT_UI_THEME
  } catch {
    return DEFAULT_UI_THEME
  }
}

let current: AccentKey = readCached()
let currentTheme: UiThemeKey = readCachedTheme()
const listeners = new Set<() => void>()

function paint() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (currentTheme === 'classic') root.removeAttribute('data-theme')
  else root.dataset.theme = currentTheme
  const css = themeHasAccent(currentTheme) ? buildCss(current) : ''
  let element = document.getElementById(STYLE_ID)
  if (!css) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('style')
    element.id = STYLE_ID
    document.head.appendChild(element)
  }
  if (element.textContent !== css) element.textContent = css
}

/** Boshlang'ich holatni qo'llaydi (React'dan oldin chaqiriladi). */
export function initAppearance() {
  paint()
}

/** Rangni saqlaydi va darhol qo'llaydi. */
export function setAccent(key: AccentKey) {
  current = key
  try {
    localStorage.setItem(KEY, key)
    localStorage.setItem(CSS_KEY, buildCss(key))
  } catch {
    // saqlash imkoni yo'q — rang shu seans uchun qoladi
  }
  paint()
  listeners.forEach((listener) => listener())
}

/** Mavzuni saqlaydi va darhol qo'llaydi. */
export function setUiTheme(key: UiThemeKey) {
  currentTheme = key
  try {
    if (key === DEFAULT_UI_THEME) localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, key)
  } catch {
    // saqlash imkoni yo'q — mavzu shu seans uchun qoladi
  }
  paint()
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Joriy rang. */
export function useAccent(): AccentKey {
  return useSyncExternalStore(subscribe, () => current)
}

/** Joriy mavzu. */
export function useUiTheme(): UiThemeKey {
  return useSyncExternalStore(subscribe, () => currentTheme)
}
