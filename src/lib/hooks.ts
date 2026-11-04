import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * `deps` o'zgarganda `loader()` ni chaqiradi. Eski javob kech kelsa yangisini bosib ketmaydi.
 * Qayta yuklanayotganda oldingi `data` saqlanadi (sahifa sakramaydi), `loading` esa `true`.
 * `reload()` — xuddi shu so'rovni qaytadan yuborish (saqlash/o'chirishdan keyin).
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => {
    let stale = false
    setLoading(true)
    loaderRef
      .current()
      .then((result) => {
        if (stale) return
        setData(result)
        setError(null)
      })
      .catch((err) => {
        if (!stale) setError(err)
      })
      .finally(() => {
        if (!stale) setLoading(false)
      })
    return () => {
      stale = true
    }
    // So'rov faqat bog'liqliklar yoki `reload` o'zgarganda qayta yuboriladi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])

  return { data, error, loading, reload, setData }
}

/**
 * Bir martada kelgan ro'yxatni brauzerda sahifalash (kunlar, bugungi ro'yxat, obunachilar…).
 * `resetKey` o'zgarsa (sana, filtr) 1-sahifaga qaytadi; ro'yxat qisqarsa sahifa chegaraga tushiriladi.
 */
export function usePaged<T>(items: T[], pageSize: number, resetKey: unknown) {
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [resetKey])
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pageCount)
  return {
    page: current,
    setPage,
    pageSize,
    total: items.length,
    /** Bir sahifadan ko'p bo'lsa — sahifalagich ko'rsatiladi. */
    paged: items.length > pageSize,
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
  }
}

/** Qiymat `delay` ms davomida o'zgarmasa qaytaradi (qidiruv maydonlari uchun). */
export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** Sahifa ochiq turganda har `ms` da chaqiradi (qurilma holati kabi). */
export function useInterval(callback: () => void, ms: number | null) {
  const ref = useRef(callback)
  ref.current = callback
  useEffect(() => {
    if (ms === null) return
    const timer = window.setInterval(() => {
      if (!document.hidden) ref.current()
    }, ms)
    return () => window.clearInterval(timer)
  }, [ms])
}

/** Matnni buferga nusxalash; eski brauzerlar uchun zaxira usul bilan. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}
