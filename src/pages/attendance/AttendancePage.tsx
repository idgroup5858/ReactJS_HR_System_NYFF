import { useSearchParams } from 'react-router-dom'
import { CalendarRange, ClipboardCheck, ScanFace } from 'lucide-react'
import { PageHeader, Tab, Tabs } from '../../ui'
import EventsTab from './EventsTab'
import MonthlyTab from './MonthlyTab'
import { t } from '../../i18n'

/** Davomat: hodisalar ro'yxati va oylik jadval. Tanlangan tab URL da saqlanadi. */
export default function AttendancePage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'monthly' ? 'monthly' : 'events'

  return (
    <div>
      <PageHeader
        icon={ClipboardCheck}
        title={t('Davomat')}
        description={t('Terminal hodisalari va oylik davomat jadvali')}
      />
      <Tabs activeKey={tab} onSelect={(key) => setParams({ tab: key }, { replace: true })}>
        <Tab
          eventKey="events"
          title={
            <>
              <ScanFace /> {t('Hodisalar')}
            </>
          }
        >
          <EventsTab />
        </Tab>
        <Tab
          eventKey="monthly"
          title={
            <>
              <CalendarRange /> {t('Oylik jadval')}
            </>
          }
        >
          <MonthlyTab />
        </Tab>
      </Tabs>
    </div>
  )
}
