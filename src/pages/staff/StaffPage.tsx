import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Form,
  PageHeader,
  PaginationBar,
  SearchField,
  Tab,
  Table,
  Tabs,
  Tooltip,
  useConfirm,
  useToast,
} from '../../ui'
import { errorText, plansApi, staffApi, type Staff } from '../../api'
import { useAsync, useDebounced } from '../../lib/hooks'
import { formatDate, formatMoney, todayTashkent } from '../../lib/format'
import { exportExcel } from '../../lib/excel'
import { useCentral } from '../../layout/central'
import { StaffAvatar, TableSkeleton } from '../../components/common'
import DismissedTab from '../finance/DismissedTab'
import StaffFormModal from './StaffFormModal'
import StaffAttendanceDrawer from './StaffAttendanceDrawer'
import { DismissModal, ImportModal, TelegramLinkModal } from './StaffDialogs'
import { td } from '../../i18n/enums'
import { t } from '../../i18n'

const LIMIT = 20

/**
 * Faol xodimlar. Oylik NYFF admin panelida bo'lsa (`hr`) oylik, jarima va reja filtri ko'rsatilmaydi, Moliya bo'limi
 * yopilgani uchun ishdan bo'shatilganlar shu yerda alohida tabda ochiladi.
 */
export default function StaffPage() {
  const toast = useToast()
  const confirm = useConfirm()
  const { hr } = useCentral()
  const [params, setParams] = useSearchParams()
  const showDismissed = hr && params.get('tab') === 'dismissed'
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState<number | ''>('')
  const planId = hr ? '' : planFilter
  const [page, setPage] = useState(1)
  const query = useDebounced(search)

  const [formId, setFormId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [viewing, setViewing] = useState<Staff | null>(null)
  const [telegramFor, setTelegramFor] = useState<Staff | null>(null)
  const [dismissing, setDismissing] = useState<Staff | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  const plans = useAsync(() => (hr ? Promise.resolve([]) : plansApi.list()), [hr])
  const list = useAsync(
    () => staffApi.list({ search: query, status: 'active', planId, page, limit: LIMIT }),
    [query, planId, page, hr],
  )

  const openForm = (id: number | null) => {
    setFormId(id)
    setFormOpen(true)
  }

  const resync = async (staff: Staff) => {
    try {
      const { results } = await staffApi.sync(staff.id)
      const failed = results.filter((r) => !r.ok)
      if (!results.length) toast.info(t("Hali qurilma qo'shilmagan"))
      else if (failed.length) toast.warning(t('{failed} / {total} qurilmaga yuborilmadi', { failed: failed.length, total: results.length }))
      else toast.success(t('Barcha qurilmalarga yuborildi'))
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  const remove = async (staff: Staff) => {
    const ok = await confirm({
      title: t("Xodimni butunlay o'chirish"),
      message: hr
        ? t("{name} tizimdan va barcha terminallardan o'chiriladi. Tarixni saqlash uchun «Ishdan bo'shatish» dan foydalaning.", {
            name: staff.fullName,
          })
        : t(
            "{name} tizimdan va barcha terminallardan o'chiriladi. To'lovlar va ruxsatlar ham o'chadi. Tarixni saqlash uchun «Ishdan bo'shatish» dan foydalaning.",
            { name: staff.fullName },
          ),
      confirmText: t("O'chirish"),
    })
    if (!ok) return
    try {
      await staffApi.remove(staff.id)
      toast.success(t("Xodim o'chirildi"))
      list.reload()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  const exportAll = async () => {
    setExporting(true)
    try {
      const all = await staffApi.list({ search: query, status: 'active', planId, page: 1, limit: 0 })
      if (!all.items.length) {
        toast.warning(t("Eksport uchun ma'lumot yo'q"))
        return
      }
      await exportExcel(
        `xodimlar_${todayTashkent()}`,
        t('Xodimlar'),
        all.items.map((staff) => ({
          [t('Tabel')]: staff.employeeNo,
          [t('Familiya')]: staff.lastName,
          [t('Ism')]: staff.firstName,
          [t('Otasining ismi')]: staff.middleName ?? '',
          [t('Telefon')]: staff.phone ?? '',
          [t("Tug'ilgan sana")]: formatDate(staff.birthDate),
          [t('Jinsi')]: staff.gender ? td('gender', staff.gender) : '',
          [t('Manzil')]: staff.address ?? '',
          [t('Ish rejasi')]: staff.plan?.name ?? t('Rejasiz'),
          ...(!hr && {
            [t('Oylik')]: staff.salary,
            [t('Jarima')]: staff.penaltyEnabled ? t('Ha') : t("Yo'q"),
          }),
        })),
      )
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setExporting(false)
    }
  }

  const activeList = (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchField
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          onClear={() => setSearch('')}
          placeholder={t('Ism, familiya yoki tabel raqami...')}
          className="w-full sm:w-72"
        />
        {!hr && (
          <div className="w-full sm:w-56">
            <Form.Select
              value={planId}
              aria-label={t('Ish rejasi')}
              onChange={(e) => {
                setPlanFilter(e.target.value ? Number(e.target.value) : '')
                setPage(1)
              }}
            >
              <option value="">{t('Barcha ish rejalari')}</option>
              {plans.data?.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </Form.Select>
          </div>
        )}
      </div>

      {list.error ? <Alert variant="danger" className="mb-3">{errorText(list.error)}</Alert> : null}

      {list.loading && !list.data ? (
        <TableSkeleton rows={8} />
      ) : !list.data?.items.length ? (
        <EmptyState
          icon={Users}
          title={query || planId ? t('Xodim topilmadi') : t("Hali xodim qo'shilmagan")}
          description={query || planId ? undefined : t("Xodimni qo'lda qo'shing yoki terminaldan import qiling")}
          action={
            !query && !planId ? (
              <Button onClick={() => openForm(null)}>
                <UserPlus />
                {t("Xodim qo'shish")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>{t('Xodim')}</th>
                <th className="hidden md:table-cell">{t('Telefon')}</th>
                <th>{t('Ish rejasi')}</th>
                {!hr && <th className="hidden text-right sm:table-cell">{t('Oylik')}</th>}
                <th className="hidden lg:table-cell">{t('Belgilar')}</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((staff) => (
                <tr key={staff.id} className="cursor-pointer" onClick={() => setViewing(staff)}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <StaffAvatar staff={staff} zoomable />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{staff.fullName}</p>
                        <p className="text-[11px] text-subtle tnum">
                          {t('Tabel')} №{staff.employeeNo}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden text-muted tnum md:table-cell">{staff.phone ?? '—'}</td>
                  <td>
                    {staff.plan ? (
                      <Badge bg="primary">{staff.plan.name}</Badge>
                    ) : (
                      <Badge bg="neutral">{t('Rejasiz')}</Badge>
                    )}
                  </td>
                  {!hr && <td className="hidden text-right tnum sm:table-cell">{formatMoney(staff.salary)}</td>}
                  <td className="hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {!staff.hasPhoto && (
                        <Tooltip content={t("Rasm yo'q — terminal yuzni taniy olmaydi")}>
                          <Badge bg="warning">{t("Rasm yo'q")}</Badge>
                        </Tooltip>
                      )}
                      {!hr && staff.penaltyEnabled && <Badge bg="danger">{t('Jarima')}</Badge>}
                      {staff.telegramSubscribed && <Badge bg="info">Telegram</Badge>}
                      {!staff.telegramNotify && <Badge bg="neutral">{t("Xabarsiz")}</Badge>}
                    </div>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <Dropdown>
                      <Dropdown.Toggle variant="ghost" size="sm" icon caret={false} title={t('Amallar')}>
                        <MoreHorizontal />
                      </Dropdown.Toggle>
                      <Dropdown.Menu align="end">
                        <Dropdown.Item onClick={() => openForm(staff.id)}>
                          <Pencil /> {t('Tahrirlash')}
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => setTelegramFor(staff)}>
                          <Send /> {t('Telegram havola')}
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => resync(staff)}>
                          <RefreshCw /> {t('Qurilmalarga qayta yuborish')}
                        </Dropdown.Item>
                        <Dropdown.Divider />
                        <Dropdown.Item onClick={() => setDismissing(staff)}>
                          <UserMinus /> {t("Ishdan bo'shatish")}
                        </Dropdown.Item>
                        <Dropdown.Item variant="danger" onClick={() => remove(staff)}>
                          <Trash2 /> {t("O'chirish")}
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <PaginationBar page={page} limit={LIMIT} total={list.data.total} onChange={setPage} />
        </>
      )}
    </>
  )

  return (
    <div>
      <PageHeader
        icon={Users}
        title={t('Xodimlar')}
        description={t("Xodimlar ro'yxati. Saqlangan o'zgarishlar terminallarga avtomatik yuboriladi.")}
        actions={
          !showDismissed && (
            <>
              <Button variant="outline-secondary" onClick={() => setImportOpen(true)}>
                <Download />
                <span className="hidden sm:inline">{t('Terminaldan import')}</span>
              </Button>
              <Button variant="outline-success" loading={exporting} onClick={exportAll}>
                {!exporting && <FileSpreadsheet />}
                <span className="hidden sm:inline">{t('Excel')}</span>
              </Button>
              <Button onClick={() => openForm(null)}>
                <UserPlus />
                {t("Xodim qo'shish")}
              </Button>
            </>
          )
        }
      />

      {hr ? (
        <Tabs
          activeKey={showDismissed ? 'dismissed' : 'active'}
          onSelect={(key) => setParams(key === 'dismissed' ? { tab: key } : {}, { replace: true })}
        >
          <Tab eventKey="active" title={<><Users /> {t('Ishlayotganlar')}</>}>
            {activeList}
          </Tab>
          <Tab eventKey="dismissed" title={<><UserX /> {t("Ishdan bo'shatilganlar")}</>}>
            <DismissedTab onRestored={list.reload} />
          </Tab>
        </Tabs>
      ) : (
        activeList
      )}

      <StaffFormModal staffId={formId} show={formOpen} onHide={() => setFormOpen(false)} onSaved={list.reload} />
      <StaffAttendanceDrawer
        staff={viewing}
        onHide={() => setViewing(null)}
        onEdit={(staff) => openForm(staff.id)}
      />
      <TelegramLinkModal staff={telegramFor} onHide={() => setTelegramFor(null)} />
      <DismissModal staff={dismissing} onHide={() => setDismissing(null)} onDone={list.reload} />
      <ImportModal show={importOpen} onHide={() => setImportOpen(false)} onDone={list.reload} />
    </div>
  )
}
