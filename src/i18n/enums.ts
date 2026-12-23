import { t } from '.'

/**
 * API enum qiymatlarining ekrandagi nomlari. Bazada inglizcha kod saqlanadi —
 * tarjima faqat shu yerda. `td('shift', 'day')` → "Kunduzgi".
 */
const ENUMS = {
  shift: { day: t('Kunduzgi'), night: t('Tungi'), full: t("To'liq") },
  payType: { monthly: t('Oylik'), daily: t('Kunlik'), hourly: t('Soatbay') },
  overtimeType: { hourly: t('Soatbay'), bonus: t('Bonus') },
  penaltyKind: { fixed: t('Summa'), percent: t('Foiz') },
  gender: { male: t('Erkak'), female: t('Ayol') },
  staffStatus: { active: t('Faol'), dismissed: t("Ishdan bo'shatilgan") },
  attendanceStatus: {
    checkIn: t('Kirish'),
    checkOut: t('Chiqish'),
    breakOut: t('Tushlikka chiqish'),
    breakIn: t('Tushlikdan qaytish'),
    overtimeIn: t("Qo'shimcha ishga keldi"),
    overtimeOut: t("Qo'shimcha ishdan ketdi"),
  },
  leaveType: { days: t('Kunlar'), hours: t('Soatlar') },
  paymentType: { advance: t('Avans'), debt: t('Qarz'), bonus: t('Bonus'), salary: t('Oylik') },
  paymentMethod: { cash: t('Naqd'), card: t('Karta'), corporate: t('Korporativ') },
  eventSource: { push: t('Jonli'), sync: t('Sinxron') },
  subscriberKind: { manager: t('Rahbar'), staff: t('Xodim') },
  deviceSyncStatus: { ok: t('Yuborilgan'), pending: t('Kutilmoqda'), error: t('Xato') },
  dayStatus: {
    present: t('Keldi'),
    late: t('Kechikdi'),
    absent: t('Kelmadi'),
    leave: t('Ruxsatda'),
    dayOff: t('Dam olish'),
    future: t('Kelgusi'),
    noPlan: t('Rejasiz'),
    inactive: t('Tizimda emas'),
  },
} as const

export type EnumGroup = keyof typeof ENUMS

export function td(group: EnumGroup, value: string | null | undefined): string {
  if (!value) return '—'
  const labels = ENUMS[group] as Record<string, string>
  return labels[value] ?? value
}

/** Select uchun `{ value, label }` ro'yxati. */
export function enumOptions(group: EnumGroup) {
  return Object.entries(ENUMS[group] as Record<string, string>).map(([value, label]) => ({ value, label }))
}

/** ISO hafta kunlari: 1 Dushanba … 7 Yakshanba. */
export const WEEKDAYS = [
  { value: 1, short: t('Du'), name: t('Dushanba') },
  { value: 2, short: t('Se'), name: t('Seshanba') },
  { value: 3, short: t('Ch'), name: t('Chorshanba') },
  { value: 4, short: t('Pa'), name: t('Payshanba') },
  { value: 5, short: t('Ju'), name: t('Juma') },
  { value: 6, short: t('Sh'), name: t('Shanba') },
  { value: 7, short: t('Ya'), name: t('Yakshanba') },
]

/** API xato kodlari (API.md → "Xato kodlari"). */
const ERROR_CODES: Record<string, string> = {
  SETUP_REQUIRED: t('Administrator hali yaratilmagan'),
  SETUP_DONE: t('Administrator allaqachon yaratilgan'),
  INVALID_CREDENTIALS: t("Login yoki parol noto'g'ri"),
  WRONG_PASSWORD: t("Joriy parol noto'g'ri"),
  EMPLOYEE_NO_TAKEN: t('Bu tabel raqami band'),
  PLAN_IN_USE: t("Bu ish rejasi xodimlarga biriktirilgan — avval xodimlardan olib tashlang"),
  DEVICE_IP_TAKEN: t("Bu IP manzil bilan qurilma allaqachon qo'shilgan"),
  DEVICE_UNREACHABLE: t("Qurilmaga ulanib bo'lmadi — IP manzil va tarmoqni tekshiring"),
  DEVICE_AUTH_FAILED: t("Qurilma logini yoki paroli noto'g'ri"),
  DEVICE_ERROR: t('Qurilma xato qaytardi'),
  TELEGRAM_TOKEN_INVALID: t("Bot tokeni noto'g'ri"),
  TELEGRAM_NOT_CONFIGURED: t('Telegram bot ulanmagan'),
  STAFF_DISMISSED: t("Xodim ishdan bo'shatilgan"),
  NYFF_INVALID_URL: t("Server manzili noto'g'ri — masalan: https://fast.newyork24.uz"),
  NYFF_INVALID_KEY: t("HR kaliti noto'g'ri — NYFF admin panel → Filiallar → «HR kaliti» dan nusxalang"),
  NYFF_KEY_REJECTED: t('Markaz bu kalitni qabul qilmadi — NYFF admin paneldan yangisini nusxalang'),
  NYFF_UNREACHABLE: t("Markazga ulanib bo'lmadi — manzil va internetni tekshiring"),
  NYFF_NOT_CONFIGURED: t('NYFF ulanmagan'),
  HR_CENTRAL: t("Buni NYFF admin panelida o'zgartiring — «HR davomat» bo'limida"),
  HR_MOVING: t("Oylik ma'lumotlari NYFF admin paneliga ko'chyapti — birozdan keyin o'chiring"),
  TELEGRAM_CENTRAL: t("Botni NYFF admin panelida sozlang — «AI → Telegram → HR boti» bo'limida"),
}

export function errorCodeLabel(code: string | undefined): string | undefined {
  return code ? ERROR_CODES[code] : undefined
}
