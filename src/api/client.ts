import { errorCodeLabel } from '../i18n/enums'
import { t } from '../i18n'

const BASE = '/api'
const TOKEN_KEY = 'hr_token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // localStorage mavjud emas — token faqat xotirada yo'qoladi
  }
}

/** Backend xatosi: `{ statusCode, message, code? }`. */
export class ApiError extends Error {
  status: number
  code?: string
  messages: string[]

  constructor(status: number, messages: string[], code?: string) {
    super(messages[0] || `HTTP ${status}`)
    this.status = status
    this.code = code
    this.messages = messages
  }
}

/** Foydalanuvchiga ko'rsatiladigan xato matni: kod tarjimasi, bo'lmasa server xabari. */
export function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    const byCode = errorCodeLabel(error.code)
    if (byCode) return byCode
    if (error.status === 0) return t("Serverga ulanib bo'lmadi")
    return error.messages.join('; ') || t('Server xatosi')
  }
  if (error instanceof Error) return error.message
  return t("Noma'lum xato")
}

type Query = Record<string, string | number | boolean | null | undefined>

function buildUrl(path: string, query?: Query) {
  const url = `${BASE}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

/** 401 bo'lganda (token eskirgan) — tokenni o'chirib, kirish sahifasiga. */
function handleUnauthorized(path: string) {
  if (path.startsWith('/auth/login') || path.startsWith('/auth/setup')) return
  setToken(null)
  if (window.location.pathname !== '/login') window.location.assign('/login')
}

interface RequestOptions {
  query?: Query
  body?: unknown
  form?: FormData
  signal?: AbortSignal
}

export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.form) body = options.form
  else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, options.query), { method, headers, body, signal: options.signal })
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') throw error
    throw new ApiError(0, [t("Serverga ulanib bo'lmadi")])
  }

  if (response.status === 401) handleUnauthorized(path)

  if (response.status === 204) return undefined as T

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const payload = (data && typeof data === 'object' ? data : {}) as { message?: unknown; code?: string }
    const raw = payload.message
    const messages = Array.isArray(raw) ? raw.map(String) : raw ? [String(raw)] : typeof data === 'string' ? [data] : []
    throw new ApiError(response.status, messages, payload.code)
  }

  return data as T
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>('GET', path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, { form }),
}

/** `<img src>` uchun: token query orqali (rasm sarlavha yubora olmaydi). */
export function authUrl(path: string, extra?: Query): string {
  return buildUrl(path, { ...extra, token: getToken() })
}
