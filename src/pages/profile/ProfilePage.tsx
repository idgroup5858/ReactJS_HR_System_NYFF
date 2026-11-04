import { useState } from 'react'
import { KeyRound, LogOut, Save, UserRound } from 'lucide-react'
import { Alert, Button, Card, Form, PageHeader, useToast } from '../../ui'
import { authApi, errorText } from '../../api'
import { useSession } from '../../layout/session'
import { t } from '../../i18n'

export default function ProfilePage() {
  const toast = useToast()
  const { admin, logout } = useSession()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setError('')
    if (!current || !next) {
      setError(t("Barcha maydonlarni to'ldiring"))
      return
    }
    if (next.length < 6) {
      setError(t("Parol kamida 6 ta belgidan iborat bo'lishi kerak"))
      return
    }
    if (next !== repeat) {
      setError(t('Parollar mos kelmadi'))
      return
    }
    setSaving(true)
    try {
      await authApi.changePassword(current, next)
      setCurrent('')
      setNext('')
      setRepeat('')
      toast.success(t("Parol o'zgartirildi"))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader icon={UserRound} title={t('Profil')} description={t('Administrator hisobi')} />

      <div className="flex flex-col gap-4">
        <Card className="flex items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary text-lg font-semibold uppercase text-primary-fg">
            {admin?.login.charAt(0) ?? 'A'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-fg">{admin?.login ?? '…'}</p>
            <p className="text-xs text-subtle">{t('Administrator')}</p>
          </div>
          <Button variant="outline-danger" onClick={logout}>
            <LogOut />
            {t('Chiqish')}
          </Button>
        </Card>

        <Card padded={false}>
          <Card.Header>
            <Card.Title className="inline-flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              {t("Parolni o'zgartirish")}
            </Card.Title>
          </Card.Header>
          <Card.Body>
            <Form onSubmit={save} className="flex flex-col gap-3">
              {error && <Alert variant="danger">{error}</Alert>}
              <Form.Group controlId="currentPassword">
                <Form.Label>{t('Joriy parol')}</Form.Label>
                <Form.Control
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              </Form.Group>
              <div className="grid gap-3 sm:grid-cols-2">
                <Form.Group controlId="newPassword">
                  <Form.Label>{t('Yangi parol')}</Form.Label>
                  <Form.Control type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
                </Form.Group>
                <Form.Group controlId="repeatPassword">
                  <Form.Label>{t('Yangi parolni takrorlang')}</Form.Label>
                  <Form.Control
                    type="password"
                    autoComplete="new-password"
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value)}
                  />
                </Form.Group>
              </div>
              <div>
                <Button type="submit" loading={saving}>
                  {!saving && <Save />}
                  {t('Saqlash')}
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </div>
    </div>
  )
}
