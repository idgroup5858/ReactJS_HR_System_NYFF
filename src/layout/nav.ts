import {
  BadgeDollarSign,
  CalendarClock,
  ClipboardCheck,
  Cpu,
  Gavel,
  LayoutDashboard,
  Send,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { t } from '../i18n'

export interface NavItem {
  path: string
  label: string
  Icon: LucideIcon
}

/** Chap menyu tuzilmasi. */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: t('Asosiy'),
    items: [
      { path: '/', label: t('Bosh sahifa'), Icon: LayoutDashboard },
      { path: '/attendance', label: t('Davomat'), Icon: ClipboardCheck },
    ],
  },
  {
    label: t('Xodimlar'),
    items: [
      { path: '/staff', label: t('Xodimlar'), Icon: Users },
      { path: '/plans', label: t('Ish rejasi'), Icon: CalendarClock },
      { path: '/penalties', label: t('Jarima'), Icon: Gavel },
    ],
  },
  {
    label: t('Moliya'),
    items: [{ path: '/finance', label: t('Moliya'), Icon: BadgeDollarSign }],
  },
  {
    label: t('Tizim'),
    items: [
      { path: '/devices', label: t('Qurilmalar'), Icon: Cpu },
      { path: '/telegram', label: t('Telegram'), Icon: Send },
      { path: '/settings', label: t('Sozlamalar'), Icon: SlidersHorizontal },
    ],
  },
]
