import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Menu, SlidersHorizontal, UserRound } from 'lucide-react'
import { BrandMark, Container, Dropdown, LanguageToggle, ThemeToggle } from '../ui'
import { useSession } from './session'
import { t } from '../i18n'

/** Brend belgisi — logotip va nom. */
export function Brand({ to = '/', subtitle }: { to?: string; subtitle?: string }) {
  return (
    <Link to={to} className="group flex min-w-0 items-center gap-2.5">
      <BrandMark className="transition-transform duration-150 group-hover:scale-105" />
      {/* NYFF: taksi uslubidagi ikki qatorli nom — katta harflar, keng oraliq, pastki qator sariq */}
      <span className="hidden min-w-0 leading-tight min-[420px]:block">
        <span className="block text-[13px] font-semibold tracking-tight text-fg nyff:font-extrabold nyff:uppercase nyff:tracking-[0.18em]">
          NYFF HR
        </span>
        <span className="block max-w-48 truncate text-[10px] uppercase tracking-[0.14em] text-subtle nyff:mt-0.5 nyff:font-semibold nyff:tracking-[0.24em] nyff:text-primary">
          {subtitle || t('FaceID davomat')}
        </span>
      </span>
    </Link>
  )
}

/** Ilova ichidagi yuqori panel: yopishqoq, shaffof-xira fonli (NYFF da — qora). */
export function Navbar({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate()
  const { admin, companyName, logout } = useSession()
  const login = admin?.login ?? '…'

  return (
    <header className="nyff-coal sticky top-0 z-[1030] border-b border-line bg-app/80 backdrop-blur-xl nyff:bg-app nyff:backdrop-blur-none">
      <Container size="full" className="flex h-14 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={t('Menyuni ochish')}
          className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:bg-surface-2 hover:text-fg lg:hidden"
        >
          <Menu className="size-4" />
        </button>

        <Brand to="/" subtitle={companyName} />

        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle className="hidden sm:inline-flex" />
          <ThemeToggle compact className="sm:hidden" />

          <Dropdown>
            <Dropdown.Toggle
              as="div"
              className="flex items-center gap-2 rounded-lg border border-line bg-surface py-1 pl-1 pr-2 transition hover:bg-surface-2"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-[11px] font-semibold uppercase text-primary-fg nyff:rounded-full nyff:font-bold">
                {login.charAt(0) || 'A'}
              </span>
              <span className="hidden max-w-32 truncate text-[13px] font-medium text-fg sm:block">{login}</span>
              <ChevronDown className="size-3.5 text-subtle" />
            </Dropdown.Toggle>

            <Dropdown.Menu align="end" className="min-w-56">
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary text-xs font-semibold uppercase text-primary-fg nyff:rounded-full nyff:font-bold">
                  {login.charAt(0) || 'A'}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-fg">{login}</p>
                  <p className="truncate text-[11px] text-subtle">{t('Administrator')}</p>
                </div>
              </div>
              <Dropdown.Divider />
              <Dropdown.Item onClick={() => navigate('/profile')}>
                <UserRound /> {t('Profil')}
              </Dropdown.Item>
              <Dropdown.Item onClick={() => navigate('/settings')}>
                <SlidersHorizontal /> {t('Sozlamalar')}
              </Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item variant="danger" onClick={logout}>
                <LogOut /> {t('Chiqish')}
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </Container>
    </header>
  )
}
