/** API.md dagi tiplar (NestJS_HR_System_NYFF/API.md bilan bir xil saqlanadi). */

export type Shift = 'day' | 'night' | 'full'
export type PayType = 'monthly' | 'daily' | 'hourly'
export type OvertimeType = 'hourly' | 'bonus'
export type PenaltyKind = 'fixed' | 'percent'
export type Gender = 'male' | 'female'
export type StaffStatus = 'active' | 'dismissed'
export type AttendanceStatus = 'checkIn' | 'checkOut' | 'breakOut' | 'breakIn' | 'overtimeIn' | 'overtimeOut'
export type LeaveType = 'days' | 'hours'
export type PaymentType = 'advance' | 'debt' | 'bonus' | 'salary'
export type PaymentMethod = 'cash' | 'card' | 'corporate'
export type EventSource = 'push' | 'sync'
export type SubscriberKind = 'manager' | 'staff'
export type DeviceSyncStatus = 'ok' | 'pending' | 'error'
export type DayStatus = 'present' | 'late' | 'absent' | 'leave' | 'dayOff' | 'future' | 'noPlan' | 'inactive'

export interface Paged<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

// ---------------------------------------------------------------- auth

export interface Admin {
  id: number
  login: string
}

export interface AuthResult {
  token: string
  admin: Admin
}

// ---------------------------------------------------------------- plans

export interface Plan {
  id: number
  name: string
  shift: Shift
  payType: PayType
  checkIn: string | null
  checkOut: string | null
  breakStart: string | null
  breakEnd: string | null
  overtimeIn: string | null
  overtimeOut: string | null
  checkPenalty: boolean
  breakPenalty: boolean
  overtimePenalty: boolean
  workDays: number[]
  staffCount?: number
  createdAt: string
  updatedAt: string
}

export type PlanInput = Omit<Plan, 'id' | 'staffCount' | 'createdAt' | 'updatedAt'>

// ---------------------------------------------------------------- penalties

export interface Penalty {
  id: number
  payType: PayType
  thresholdMinutes: number
  amount: number
  kind: PenaltyKind
}

export type PenaltyInput = Omit<Penalty, 'id'>

// ---------------------------------------------------------------- staff

export interface StaffPlanRef {
  id: number
  name: string
  shift: Shift
  payType: PayType
}

export interface Staff {
  id: number
  employeeNo: number
  firstName: string
  lastName: string
  middleName: string | null
  fullName: string
  birthDate: string | null
  gender: Gender | null
  phone: string | null
  address: string | null
  salary: number
  overtimeRate: number
  overtimeType: OvertimeType
  planId: number | null
  plan: StaffPlanRef | null
  penaltyEnabled: boolean
  telegramNotify: boolean
  telegramSubscribed: boolean
  hasPhoto: boolean
  photoVersion: number
  status: StaffStatus
  dismissedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface StaffDeviceSync {
  deviceId: number
  deviceName: string
  status: DeviceSyncStatus
  error: string | null
  updatedAt: string
}

export interface StaffDetail extends Staff {
  deviceSync: StaffDeviceSync[]
}

export interface DeviceSyncResult {
  deviceId: number
  deviceName: string
  ok: boolean
  error: string | null
}

export interface StaffInput {
  employeeNo: number
  firstName: string
  lastName: string
  middleName?: string | null
  birthDate?: string | null
  gender?: Gender | null
  phone?: string | null
  address?: string | null
  /** Oylik NYFF admin panelida bo'lsa (`CentralState.hr`) yuborilmaydi — bu va quyidagi oylik maydonlari. */
  salary?: number
  overtimeRate?: number
  overtimeType?: OvertimeType
  planId?: number | null
  penaltyEnabled?: boolean
  telegramNotify?: boolean
}

// ---------------------------------------------------------------- devices

export interface Device {
  id: number
  name: string
  ip: string
  port: number
  useHttps: boolean
  username: string
  model: string | null
  serialNo: string | null
  mac: string | null
  firmware: string | null
  checkEnabled: boolean
  breakEnabled: boolean
  overtimeEnabled: boolean
  online: boolean
  lastSeenAt: string | null
  lastSyncAt: string | null
  lastError: string | null
  pendingStaff: number
  createdAt: string
  updatedAt: string
}

export interface DeviceInput {
  name: string
  ip: string
  port?: number
  useHttps?: boolean
  username: string
  password: string
  checkEnabled: boolean
  breakEnabled: boolean
  overtimeEnabled: boolean
}

export interface DeviceStep {
  name: string
  ok: boolean
  error: string | null
}

export interface DeviceUser {
  employeeNo: string
  name: string
  hasFace: boolean
  existsInSystem: boolean
}

export interface DeviceTestResult {
  ok: true
  model: string | null
  serialNo: string | null
  firmware: string | null
}

// ---------------------------------------------------------------- events

export interface AccessEvent {
  id: number
  occurredAt: string
  date: string
  time: string
  employeeNo: string
  staffId: number | null
  staffName: string | null
  /** Xodimning asosiy rasmi (ro'yxatda shu ko'rsatiladi). */
  staffHasPhoto: boolean
  staffPhotoVersion: number
  status: AttendanceStatus
  rawStatus: AttendanceStatus | null
  /** Hisobga olinmagan: terminal tugma rejimida, lekin tugma bosilmagan (davomat va Telegramga ta'sir qilmaydi). */
  ignored: boolean
  label: string | null
  deviceId: number
  deviceName: string
  source: EventSource
}

// ---------------------------------------------------------------- attendance

export interface EventRef {
  eventId: number | null
  time: string
  status: AttendanceStatus
  label: string | null
}

export interface Segment {
  in: EventRef | null
  out: EventRef | null
  planIn: string | null
  planOut: string | null
  lateSeconds: number
  earlySeconds: number
  workSeconds: number
  isOvertime: boolean
  isLeave: boolean
}

export interface AttendanceDay {
  date: string
  isWorkDay: boolean
  status: DayStatus
  leave: { id: number; type: LeaveType; comment: string | null } | null
  segments: Segment[]
  events: EventRef[]
  firstIn: string | null
  lastOut: string | null
  workSeconds: number
  penaltySeconds: number
  overtimeSeconds: number
}

export interface SalaryCalc {
  mode: 'calculated' | 'fixed'
  hourlyRate: number
  earned: number
  planAmount: number
  normalAmount: number
  penaltyAmount: number
  overtimeAmount: number
  total: number
}

export interface AttendanceTotals {
  workSeconds: number
  normalSeconds: number
  overtimeSeconds: number
  penaltySeconds: number
  planSeconds: number
  overtimeCount: number
  workDays: number
  presentDays: number
  absentDays: number
}

export interface StaffAttendance {
  staff: Staff
  plan: Plan | null
  days: AttendanceDay[]
  totals: AttendanceTotals
  /** `null` — oylik NYFF admin panelida hisoblanadi */
  salary: SalaryCalc | null
}

export interface TodayItem {
  staffId: number
  employeeNo: number
  fullName: string
  planName: string | null
  status: DayStatus
  firstIn: string | null
  lastOut: string | null
  lateSeconds: number
}

export interface TodayReport {
  date: string
  totalStaff: number
  present: number
  absent: number
  late: number
  onLeave: number
  items: TodayItem[]
}

export interface SummaryPoint {
  date: string
  present: number
  absent: number
  late: number
}

export interface MonthlyRow {
  staffId: number
  employeeNo: number
  fullName: string
  planName: string | null
  days: Record<string, DayStatus>
  presentDays: number
  absentDays: number
  lateDays: number
  workSeconds: number
}

export interface MonthlyReport extends Paged<MonthlyRow> {
  month: string
  days: string[]
}

// ---------------------------------------------------------------- leaves

export interface Leave {
  id: number
  staffId: number
  staffName: string
  employeeNo: number
  type: LeaveType
  dateFrom: string | null
  dateTo: string | null
  date: string | null
  timeFrom: string | null
  timeTo: string | null
  comment: string | null
  createdAt: string
}

export interface LeaveInput {
  type: LeaveType
  dateFrom?: string | null
  dateTo?: string | null
  date?: string | null
  timeFrom?: string | null
  timeTo?: string | null
  comment?: string | null
}

// ---------------------------------------------------------------- finance

export interface Payment {
  id: number
  staffId: number
  staffName: string
  employeeNo: number
  type: PaymentType
  amount: number
  method: PaymentMethod
  comment: string | null
  date: string
  time: string
  salarySnapshot: number
  createdAt: string
}

export interface PaymentInput {
  staffId: number
  type: PaymentType
  amount: number
  method: PaymentMethod
  comment?: string | null
  date?: string
  time?: string
}

export interface StaffFinance {
  month: string
  salary: SalaryCalc
  paid: number
  bonus: number
  debt: number
  debtTotal: number
  toPay: number
  payments: Payment[]
}

export interface FinanceOverview {
  month: string
  budget: number
  paid: number
  remaining: number
  debtTotal: number
  debtors: { staffId: number; fullName: string; amount: number }[]
  unpaid: { staffId: number; fullName: string; salary: number; paid: number; remaining: number }[]
}

// ---------------------------------------------------------------- telegram

export interface TelegramSubscriber {
  id: number
  chatId: string
  kind: SubscriberKind
  staffId: number | null
  staffName: string | null
  telegramName: string | null
  createdAt: string
}

export type TelegramEventMode = 'all' | 'check' | 'daily'

export interface TelegramState {
  configured: boolean
  botUsername: string | null
  managerLink: string | null
  language: 'uz' | 'ru'
  /** Kelib-ketish xabarlari: hammasi / faqat Kirish va Chiqish / kuniga bir marta Kirish va Chiqish. */
  eventMode: TelegramEventMode
  /** umumiy bot bo'lsa — faqat xodimlar */
  subscribers: TelegramSubscriber[]
  pendingMessages: number
  /** Hamma filial uchun umumiy bot (NYFF admin panelida boshqariladi); `null` — filialning o'z boti. */
  central: { branchName: string; managers: number } | null
}

// ---------------------------------------------------------------- settings

export interface AppSettings {
  companyName: string
  serverUrls: string[]
}

// ---------------------------------------------------------------- NYFF markazi

/** Sozlamalar → "NYFF": markazga Kirish / Chiqish hodisalarini yuborish holati (API.md — "NYFF markazi"). */
export interface NyffState {
  url: string | null
  /** `br_3f2a9c1b.…a1b2` — kalitning o'zi qaytarilmaydi */
  keyHint: string | null
  configured: boolean
  /** kalit tekshirilganda markaz aytgan filial (markaz javob bermay saqlangan bo'lsa — null) */
  branchName: string | null
  /** navbatda, markazga hali yetib bormagan hodisalar */
  queue: number
  lastSentAt: string | null
  /** markaz oxirgi marta javob bergan vaqt — "tirikman" (har 5 daqiqada) yoki hodisa yuborish */
  lastSeenAt: string | null
  /** `network` — internet / markaz yo'q, `unauthorized` — kalit qabul qilinmadi, boshqasi — markaz kodi */
  lastError: string | null
}

/** `POST /nyff/check`: kalit qaysi filialniki; `changed` — birinchi ulanish yoki boshqa filial. */
export interface NyffCheck {
  branchName: string | null
  changed: boolean
}

/** `GET /central`: nimalar NYFF admin panelida boshqarilishi. */
export interface CentralState {
  /** oylik, ish rejasi, jarima, ruxsat va to'lov — admin panelda; bu dasturda ko'rsatilmaydi */
  hr: boolean
  /** davomat admin panelga oxirgi yuborilgan vaqt */
  syncedAt: string | null
  /** hali yuborilmagan kelib-ketishlar */
  pending: number
  /** umumiy Telegram bot; `null` — filialning o'z boti */
  bot: { username: string; branchName: string; managers: number } | null
  branchName: string | null
  /** markaz oylik ma'lumotlarini qabul qilmadi (sababi) — oylik hozircha shu dasturda */
  importError: string | null
}
