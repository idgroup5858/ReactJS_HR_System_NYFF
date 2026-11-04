/**
 * Interfeys tili (o'zbekcha / ruscha).
 *
 * Kalit — o'zbekcha matnning o'zi: `t("Xodimlar")`. Rus tarjimasi topilmasa o'zbekcha matn
 * qaytadi, shuning uchun yangi matn qo'shilganda ekran buzilmaydi (faqat tarjimasiz qoladi).
 * O'zgaruvchilar `{nom}` bilan yoziladi: `t("{n} ta xodim", { n })`.
 *
 * Til sahifa umri davomida o'zgarmaydi: almashtirilganda sahifa qayta yuklanadi. Shu sabab
 * modul darajasidagi konstantalar (menyu, yorliqlar …) ham to'g'ri tilda hosil bo'ladi.
 */
import ru from './ru'

const STORAGE_KEY = 'lang'

export type Lang = 'uz' | 'ru'

export const LANGUAGES: { code: Lang; label: string; name: string }[] = [
  { code: 'uz', label: 'UZ', name: "O'zbekcha" },
  { code: 'ru', label: 'RU', name: 'Русский' },
]

function readStoredLanguage(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'ru' || stored === 'uz') return stored
  } catch {
    /* localStorage bloklangan bo'lishi mumkin — standart til. */
  }
  return 'uz'
}

export const lang: Lang = readStoredLanguage()

/** Sana va raqamlarni formatlash uchun mahalliy sozlama. */
export const locale = lang === 'ru' ? 'ru-RU' : 'uz-UZ'

if (typeof document !== 'undefined') document.documentElement.lang = lang

const dictionary: Record<string, string> = ru
const reported = new Set<string>()

type Params = Record<string, string | number>

function fill(text: string, params?: Params) {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}

export function t(text: string, params?: Params): string {
  let out = text
  if (lang === 'ru') {
    if (Object.hasOwn(dictionary, text)) out = dictionary[text]
    else if (import.meta.env.DEV && !reported.has(text)) {
      reported.add(text)
      console.warn(`[i18n] tarjima yo'q: ${text}`)
    }
  }
  return fill(out, params)
}

/** Tilni saqlaydi va sahifani qayta yuklaydi (URL saqlanadi). */
export function setLanguage(code: Lang) {
  if (code === lang) return
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    return
  }
  window.location.reload()
}
