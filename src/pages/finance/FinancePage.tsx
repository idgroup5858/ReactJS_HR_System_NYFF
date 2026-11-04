import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeDollarSign, LayoutGrid, Palmtree, UserX, Wallet } from 'lucide-react'
import { PageHeader, Tab, Tabs } from '../../ui'
import OverviewTab from './OverviewTab'
import SalariesTab from './SalariesTab'
import LeavesTab from './LeavesTab'
import DismissedTab from './DismissedTab'
import PaymentDrawer from './PaymentDrawer'
import { t } from '../../i18n'

const TABS = ['overview', 'salaries', 'leaves', 'dismissed'] as const
type TabKey = (typeof TABS)[number]

/** Moliya: umumiy holat, oyliklar, ruxsatlar va ishdan bo'shatilganlar. Tab URL da saqlanadi. */
export default function FinancePage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: TabKey = TABS.includes(raw as TabKey) ? (raw as TabKey) : 'overview'
  const [staffId, setStaffId] = useState<number | null>(null)

  return (
    <div>
      <PageHeader icon={BadgeDollarSign} title={t('Moliya')} description={t("Oyliklar, to'lovlar, ruxsatlar va qarzlar")} />
      <Tabs activeKey={tab} onSelect={(key) => setParams({ tab: key }, { replace: true })}>
        <Tab eventKey="overview" title={<><LayoutGrid /> {t('Umumiy')}</>}>
          <OverviewTab onOpenStaff={setStaffId} />
        </Tab>
        <Tab eventKey="salaries" title={<><Wallet /> {t('Oyliklar')}</>}>
          <SalariesTab onOpenStaff={setStaffId} />
        </Tab>
        <Tab eventKey="leaves" title={<><Palmtree /> {t('Ruxsat')}</>}>
          <LeavesTab />
        </Tab>
        <Tab eventKey="dismissed" title={<><UserX /> {t("Ishdan bo'shatilganlar")}</>}>
          <DismissedTab />
        </Tab>
      </Tabs>

      <PaymentDrawer staffId={staffId} onHide={() => setStaffId(null)} />
    </div>
  )
}
