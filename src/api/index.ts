import { api, authUrl } from './client'
import type {
  AccessEvent,
  Admin,
  AppSettings,
  AuthResult,
  CentralState,
  Device,
  DeviceInput,
  DeviceStep,
  DeviceSyncResult,
  DeviceTestResult,
  DeviceUser,
  FinanceOverview,
  Leave,
  LeaveInput,
  MonthlyReport,
  NyffCheck,
  NyffState,
  Paged,
  Payment,
  PaymentInput,
  PaymentType,
  Penalty,
  PenaltyInput,
  Plan,
  PlanInput,
  StaffAttendance,
  StaffDetail,
  StaffFinance,
  StaffInput,
  Staff,
  StaffStatus,
  SummaryPoint,
  TelegramEventMode,
  TelegramState,
  TodayReport,
} from './types'

export * from './client'
export * from './types'

/** API.md bo'yicha hamma endpointlar. */

export const authApi = {
  status: () => api.get<{ setupRequired: boolean }>('/auth/status'),
  setup: (login: string, password: string) => api.post<AuthResult>('/auth/setup', { login, password }),
  login: (login: string, password: string) => api.post<AuthResult>('/auth/login', { login, password }),
  me: () => api.get<Admin>('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.patch<void>('/auth/password', { currentPassword, newPassword }),
}

export const plansApi = {
  list: () => api.get<Plan[]>('/plans'),
  create: (input: PlanInput) => api.post<Plan>('/plans', input),
  update: (id: number, input: Partial<PlanInput>) => api.patch<Plan>(`/plans/${id}`, input),
  remove: (id: number) => api.delete(`/plans/${id}`),
}

export const penaltiesApi = {
  list: () => api.get<Penalty[]>('/penalties'),
  create: (input: PenaltyInput) => api.post<Penalty>('/penalties', input),
  update: (id: number, input: Partial<PenaltyInput>) => api.patch<Penalty>(`/penalties/${id}`, input),
  remove: (id: number) => api.delete(`/penalties/${id}`),
}

export interface StaffQuery {
  search?: string
  status?: StaffStatus
  planId?: number | ''
  page?: number
  limit?: number
}

export const staffApi = {
  list: (query: StaffQuery = {}) => api.get<Paged<Staff>>('/staff', { ...query }),
  nextEmployeeNo: () => api.get<{ employeeNo: number }>('/staff/next-employee-no'),
  get: (id: number) => api.get<StaffDetail>(`/staff/${id}`),
  create: (input: StaffInput) => api.post<StaffDetail>('/staff', input),
  update: (id: number, input: Partial<StaffInput>) => api.patch<StaffDetail>(`/staff/${id}`, input),
  remove: (id: number) => api.delete(`/staff/${id}`),
  uploadPhoto: (id: number, file: Blob) => {
    const form = new FormData()
    form.append('photo', file, 'photo.jpg')
    return api.upload<StaffDetail>(`/staff/${id}/photo`, form)
  },
  photoUrl: (staff: { id: number; photoVersion?: number }) =>
    authUrl(`/staff/${staff.id}/photo`, { v: staff.photoVersion ?? 0 }),
  sync: (id: number) => api.post<{ results: DeviceSyncResult[] }>(`/staff/${id}/sync`),
  dismiss: (id: number, date: string) => api.post<StaffDetail>(`/staff/${id}/dismiss`, { date }),
  restore: (id: number) => api.post<StaffDetail>(`/staff/${id}/restore`),
  telegramLink: (id: number) => api.get<{ url: string | null }>(`/staff/${id}/telegram-link`),
  regenerateTelegramLink: (id: number) => api.post<{ url: string }>(`/staff/${id}/telegram-link/regenerate`),
}

export const devicesApi = {
  list: () => api.get<Device[]>('/devices'),
  test: (input: Pick<DeviceInput, 'ip' | 'port' | 'useHttps' | 'username' | 'password'>) =>
    api.post<DeviceTestResult>('/devices/test', input),
  create: (input: DeviceInput) => api.post<Device>('/devices', input),
  update: (id: number, input: Partial<DeviceInput>) => api.patch<Device>(`/devices/${id}`, input),
  remove: (id: number) => api.delete(`/devices/${id}`),
  apply: (id: number) => api.post<{ steps: DeviceStep[] }>(`/devices/${id}/apply`),
  syncEvents: (id: number) => api.post<{ imported: number }>(`/devices/${id}/sync-events`),
  syncStaff: (id: number) => api.post<{ total: number; ok: number; failed: number }>(`/devices/${id}/sync-staff`),
  users: (id: number) => api.get<DeviceUser[]>(`/devices/${id}/users`),
  import: (id: number, employeeNos: string[]) =>
    api.post<{ imported: number; skipped: number }>(`/devices/${id}/import`, { employeeNos }),
}

export interface EventsQuery {
  dateFrom?: string
  dateTo?: string
  staffId?: number
  deviceId?: number | ''
  search?: string
  page?: number
  limit?: number
}

export const eventsApi = {
  list: (query: EventsQuery) => api.get<Paged<AccessEvent>>('/events', { ...query }),
}

export const attendanceApi = {
  staff: (id: number, dateFrom: string, dateTo: string, includeLeave: boolean) =>
    api.get<StaffAttendance>(`/attendance/staff/${id}`, { dateFrom, dateTo, includeLeave }),
  today: (date?: string) => api.get<TodayReport>('/attendance/today', { date }),
  summary: (dateFrom: string, dateTo: string) => api.get<SummaryPoint[]>('/attendance/summary', { dateFrom, dateTo }),
  monthly: (query: { month: string; search?: string; page?: number; limit?: number }) =>
    api.get<MonthlyReport>('/attendance/monthly', { ...query }),
}

export const leavesApi = {
  list: (query: { staffId?: number; search?: string; page?: number; limit?: number }) =>
    api.get<Paged<Leave>>('/leaves', { ...query }),
  create: (input: LeaveInput & { staffId?: number; allStaff?: boolean }) =>
    api.post<{ created: number }>('/leaves', input),
  update: (id: number, input: Partial<LeaveInput>) => api.patch<Leave>(`/leaves/${id}`, input),
  remove: (id: number) => api.delete(`/leaves/${id}`),
}

export const paymentsApi = {
  list: (query: { staffId?: number; month?: string; type?: PaymentType; page?: number; limit?: number }) =>
    api.get<Paged<Payment>>('/payments', { ...query }),
  create: (input: PaymentInput) => api.post<Payment>('/payments', input),
  update: (id: number, input: Partial<PaymentInput>) => api.patch<Payment>(`/payments/${id}`, input),
  remove: (id: number) => api.delete(`/payments/${id}`),
}

export const financeApi = {
  staff: (id: number, month: string) => api.get<StaffFinance>(`/finance/staff/${id}`, { month }),
  overview: (month: string) => api.get<FinanceOverview>('/finance/overview', { month }),
}

export const telegramApi = {
  state: () => api.get<TelegramState>('/telegram'),
  setToken: (token: string) => api.put<TelegramState>('/telegram/token', { token }),
  removeToken: () => api.delete<TelegramState>('/telegram/token'),
  updateSettings: (changes: { language?: 'uz' | 'ru'; eventMode?: TelegramEventMode }) =>
    api.patch<TelegramState>('/telegram/settings', changes),
  regenerateManagerLink: () => api.post<TelegramState>('/telegram/manager-link/regenerate'),
  removeSubscriber: (id: number) => api.delete(`/telegram/subscribers/${id}`),
  test: () => api.post<{ sent: number }>('/telegram/test'),
}

export const settingsApi = {
  get: () => api.get<AppSettings>('/settings'),
  update: (companyName: string) => api.patch<AppSettings>('/settings', { companyName }),
}

export const nyffApi = {
  get: () => api.get<NyffState>('/nyff'),
  /** saqlashdan oldin: kalit qaysi filialniki */
  check: (url: string, key: string) => api.post<NyffCheck>('/nyff/check', { url, key }),
  /** `force` — markaz javob bermasa ham saqlash */
  save: (url: string, key: string, force = false) => api.put<NyffState>('/nyff', { url, key, force }),
  test: () => api.post<NyffState>('/nyff/test'),
  disconnect: () => api.delete<NyffState>('/nyff'),
}

export const centralApi = {
  get: () => api.get<CentralState>('/central'),
}
