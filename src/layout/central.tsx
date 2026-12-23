import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { centralApi, type CentralState } from '../api'
import { useInterval } from '../lib/hooks'

const REFRESH_MS = 60_000
/** Birinchi so'rov o'tmagan bo'lsa (backend endi ko'tarilyapti) — tezroq qayta so'raladi. */
const RETRY_MS = 5_000
/** NYFF ulangan / uzilgandan keyin backend markaz holatini o'z navbatida (10 s gacha) yangilaydi — shu paytlarda qayta so'raladi. */
const SETTLE_MS = [5_000, 12_000, 25_000]

interface CentralValue {
  /** Birinchi javob (yoki xato) keldi — menyu va sahifalar shungacha chizilmaydi. */
  ready: boolean
  /** Oylik, ish rejasi, jarima, ruxsat va to'lov NYFF admin panelida boshqariladi. Noma'lum bo'lsa — `false`. */
  hr: boolean
  /** Oxirgi muvaffaqiyatli javob. */
  state: CentralState | null
  refresh: () => void
  /** NYFF sozlamasi o'zgardi: hozir va backend yangi holatga o'tib olgach yana so'raladi. */
  refreshAfterChange: () => void
}

const CentralContext = createContext<CentralValue>({
  ready: false,
  hr: false,
  state: null,
  refresh: () => {},
  refreshAfterChange: () => {},
})

/** NYFF markazi nimalarni boshqarishini kuzatib turadi. So'rov o'tmasa oxirgi ma'lum holat saqlanadi. */
export function CentralProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CentralState | null>(null)
  const [ready, setReady] = useState(false)
  const sent = useRef(0)
  const applied = useRef(0)

  const refresh = useCallback(() => {
    const request = ++sent.current
    centralApi
      .get()
      .then((next) => {
        // Kech kelgan eski javob yangisini bosib ketmasin. Sekin serverda keyingi so'rov ketib qolgan bo'lsa ham
        // birinchi javob qo'llanadi — aks holda holat hech qachon ma'lum bo'lmaydi.
        if (request < applied.current) return
        applied.current = request
        setState(next)
      })
      .catch(() => undefined)
      .finally(() => setReady(true))
  }, [])

  const refreshAfterChange = useCallback(() => {
    refresh()
    for (const delay of SETTLE_MS) window.setTimeout(refresh, delay)
  }, [refresh])

  useEffect(refresh, [refresh])
  useInterval(refresh, state ? REFRESH_MS : RETRY_MS)

  const value = useMemo(
    () => ({ ready, hr: state?.hr ?? false, state, refresh, refreshAfterChange }),
    [ready, state, refresh, refreshAfterChange],
  )

  return <CentralContext.Provider value={value}>{children}</CentralContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCentral() {
  return useContext(CentralContext)
}

/** Ish rejasi, Jarima, Moliya: oylik NYFF admin panelida bo'lsa bu sahifalar yopiq — bosh sahifaga. */
export function PayRoute() {
  const { hr } = useCentral()
  return hr ? <Navigate to="/" replace /> : <Outlet />
}
