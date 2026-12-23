import { useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { Container, Spinner } from '../ui'
import { getToken } from '../api'
import { Navbar } from './Navbar'
import { CentralProvider, useCentral } from './central'
import { SessionProvider } from './session'
import { NAV_GROUPS, type NavItem } from './nav'
import { t } from '../i18n'

function NavButton({ item, onSelect }: { item: NavItem; onSelect: () => void }) {
  const { Icon, label } = item
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onSelect}
      className={({ isActive }) =>
        cn(
          'group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150',
          // NYFF: kattaroq qalin bandlar, tanlangani — sariq, ostida sariq soya
          'nyff:min-h-11 nyff:gap-3 nyff:px-3 nyff:text-sm nyff:font-semibold nyff:leading-tight',
          isActive
            ? 'bg-primary-soft text-primary-soft-fg nyff:bg-primary nyff:text-primary-fg nyff:shadow-[0_12px_24px_-12px_rgb(249_180_6/0.9)]'
            : 'text-muted hover:bg-surface-2 hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary transition-opacity nyff:hidden',
              isActive ? 'opacity-100' : 'opacity-0',
            )}
          />
          <Icon
            className={cn(
              'size-4 shrink-0 nyff:size-[18px]',
              isActive ? 'text-primary nyff:text-primary-fg' : 'text-subtle nyff:text-current',
            )}
          />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  )
}

/** Kirilmagan bo'lsa — kirish sahifasi; kirilgan bo'lsa NYFF markazi holati bilan birga qobiq. */
export default function AppShell() {
  if (!getToken()) return <Navigate to="/login" replace />
  return (
    <CentralProvider>
      <Shell />
    </CentralProvider>
  )
}

/**
 * Ilovaning asosiy qobig'i: yuqori panel + chap menyu + mazmun. Katta ekranda menyu
 * yopishqoq ustun, kichik ekranda chapdan chiquvchi panel (drawer).
 */
function Shell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const { ready, hr } = useCentral()

  // Drawer ochiq turganda orqa fonni skroll qilmaslik.
  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  const close = () => setMenuOpen(false)

  // Oylik NYFF admin panelida bo'lsa uning bo'limlari menyudan tushadi (bo'sh qolgan guruh ham).
  const groups = NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !(hr && item.pay)) })).filter(
    (group) => group.items.length > 0,
  )

  // Markaz holati kelguncha menyu chizilmaydi — yashiriladigan bandlar bir lahza ko'rinib qolmasin.
  const nav = ready && (
    <nav className="flex flex-col gap-5 nyff:gap-4">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5 nyff:gap-1">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle nyff:px-3 nyff:text-[11px] nyff:font-bold nyff:tracking-[0.14em]">
            {group.label}
          </p>
          {group.items.map((item) => (
            <NavButton key={item.path} item={item} onSelect={close} />
          ))}
        </div>
      ))}
    </nav>
  )

  return (
    <SessionProvider>
      <div className="min-h-svh">
        <Navbar onMenuClick={() => setMenuOpen(true)} />

        {/* Mobil qoplama */}
        <div
          onClick={close}
          aria-hidden="true"
          className={cn(
            'fixed inset-0 z-[1040] bg-overlay backdrop-blur-[2px] transition-opacity duration-200 lg:hidden',
            menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />

        {/* Mobil panel */}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-[1050] w-64 overflow-y-auto border-r border-line bg-surface p-4 shadow-pop',
            'transition-transform duration-250 ease-out lg:hidden',
            menuOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">{t('Navigatsiya')}</p>
            <button
              type="button"
              onClick={close}
              aria-label={t('Menyuni yopish')}
              className="inline-flex size-7 items-center justify-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
          {nav}
        </aside>

        {/* NYFF: menyu — chap chetga yopishgan oq panel */}
        <Container size="full" className="flex lg:nyff:pl-0">
          <div className="flex w-full gap-6">
            {/* Doimiy ustun — faqat katta ekranlarda */}
            <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-56 shrink-0 overflow-y-auto py-5 pr-1 lg:block nyff:w-60 nyff:bg-surface nyff:p-3">
              {nav}
            </aside>

            <main key={pathname} className="min-w-0 flex-1 animate-fade-in py-5 nyff:py-6">
              {ready ? (
                <Outlet />
              ) : (
                <div className="flex justify-center py-16">
                  <Spinner />
                </div>
              )}
            </main>
          </div>
        </Container>
      </div>
    </SessionProvider>
  )
}
