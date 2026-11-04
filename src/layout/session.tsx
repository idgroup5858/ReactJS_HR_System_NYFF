import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi, settingsApi, setToken, type Admin } from '../api'

interface SessionValue {
  admin: Admin | null
  companyName: string
  setCompanyName: (name: string) => void
  logout: () => void
}

const SessionContext = createContext<SessionValue>({
  admin: null,
  companyName: '',
  setCompanyName: () => {},
  logout: () => {},
})

/** Kirgan administrator va kompaniya nomi (navbar va profil uchun). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [companyName, setCompanyName] = useState('')

  useEffect(() => {
    authApi.me().then(setAdmin).catch(() => undefined)
    settingsApi
      .get()
      .then((settings) => setCompanyName(settings.companyName || ''))
      .catch(() => undefined)
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    window.location.assign('/login')
  }, [])

  const value = useMemo(() => ({ admin, companyName, setCompanyName, logout }), [admin, companyName, logout])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  return useContext(SessionContext)
}
