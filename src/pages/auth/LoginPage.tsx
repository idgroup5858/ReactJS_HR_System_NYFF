import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LogIn, ShieldCheck, UserPlus } from 'lucide-react'
import { Alert, Button, Container, Form, LanguageToggle, Spinner, ThemeToggle } from '../../ui'
import { Brand } from '../../layout/Navbar'
import { authApi, errorText, getToken, setToken } from '../../api'
import { t } from '../../i18n'

function PasswordInput({
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  autoComplete: string
  placeholder: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Form.Control
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="pr-10"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('Parolni yashirish') : t("Parolni ko'rsatish")}
        className="absolute right-1 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

/**
 * Kirish sahifasi. Administrator hali yaratilmagan bo'lsa (birinchi ishga tushirish) —
 * shu yerning o'zida administrator yaratish formasi ko'rsatiladi.
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const [setupRequired, setSetupRequired] = useState<boolean | null>(null)
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (getToken()) {
      navigate('/', { replace: true })
      return
    }
    authApi
      .status()
      .then((res) => setSetupRequired(res.setupRequired))
      .catch((err) => {
        setSetupRequired(false)
        setError(errorText(err))
      })
  }, [navigate])

  const submit = async () => {
    setError('')
    if (!login.trim() || !password) {
      setError(t('Login va parolni kiriting'))
      return
    }
    if (setupRequired) {
      if (password.length < 6) {
        setError(t("Parol kamida 6 ta belgidan iborat bo'lishi kerak"))
        return
      }
      if (password !== password2) {
        setError(t('Parollar mos kelmadi'))
        return
      }
    }
    setBusy(true)
    try {
      const result = setupRequired
        ? await authApi.setup(login.trim(), password)
        : await authApi.login(login.trim(), password)
      setToken(result.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    // NYFF: kirish ekrani qora, forma — oq kartochkada (`nyff-paper`)
    <div className="nyff-coal flex min-h-svh flex-col nyff:bg-app">
      <header className="sticky top-0 z-[1030] border-b border-line bg-app/80 backdrop-blur-xl">
        <Container className="flex h-14 items-center gap-3">
          <Brand to="/login" />
          <div className="ml-auto flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle compact />
          </div>
        </Container>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          {setupRequired === null ? (
            <div className="flex justify-center">
              <Spinner />
            </div>
          ) : (
            <>
              <div className="mb-6 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-medium text-muted shadow-soft">
                  <ShieldCheck className="size-3.5 text-primary" />
                  {setupRequired ? t('Birinchi sozlash') : t('Himoyalangan kirish')}
                </span>
                <h1 className="mt-4 text-xl font-semibold tracking-tight text-fg">
                  {setupRequired ? t('Administrator yaratish') : t('Tizimga xush kelibsiz')}
                </h1>
                <p className="mt-1 text-[13px] text-muted">
                  {setupRequired
                    ? t("Tizim birinchi marta ishga tushirildi. Administrator login va parolini o'ylab toping.")
                    : t('Davom etish uchun tizimga kiring')}
                </p>
              </div>

              <div className="nyff-paper rounded-2xl border border-line-card bg-surface p-5 shadow-raised">
                {error && (
                  <Alert variant="danger" className="mb-4">
                    {error}
                  </Alert>
                )}
                <Form onSubmit={submit} className="flex flex-col gap-4">
                  <Form.Group controlId="login">
                    <Form.Label>{t('Login')}</Form.Label>
                    <Form.Control
                      autoComplete="username"
                      placeholder={t('Loginni kiriting')}
                      value={login}
                      onChange={(e) => setLogin(e.target.value)}
                    />
                  </Form.Group>
                  <Form.Group controlId="password">
                    <Form.Label>{t('Parol')}</Form.Label>
                    <PasswordInput
                      value={password}
                      onChange={setPassword}
                      autoComplete={setupRequired ? 'new-password' : 'current-password'}
                      placeholder={t('Parolni kiriting')}
                    />
                  </Form.Group>
                  {setupRequired && (
                    <Form.Group controlId="password2">
                      <Form.Label>{t('Parolni takrorlang')}</Form.Label>
                      <PasswordInput
                        value={password2}
                        onChange={setPassword2}
                        autoComplete="new-password"
                        placeholder={t('Parolni qayta kiriting')}
                      />
                    </Form.Group>
                  )}
                  <Button type="submit" block loading={busy}>
                    {!busy && (setupRequired ? <UserPlus /> : <LogIn />)}
                    {setupRequired ? t('Yaratish va kirish') : t('Kirish')}
                  </Button>
                </Form>
              </div>
              <p className="mt-5 text-center text-[11px] text-subtle">
                {t('Lokal tarmoqda ishlaydigan FaceID davomat tizimi')}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
