import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './theme/ThemeProvider'
import { ConfirmProvider, PhotoViewerProvider, Spinner, ToastProvider } from './ui'
import AppShell from './layout/AppShell'
import { PayRoute } from './layout/central'
import LoginPage from './pages/auth/LoginPage'

// Sahifalar alohida bo'laklarda yuklanadi — birinchi ochilish tezroq.
const HomePage = lazy(() => import('./pages/HomePage'))
const AttendancePage = lazy(() => import('./pages/attendance/AttendancePage'))
const StaffPage = lazy(() => import('./pages/staff/StaffPage'))
const PlansPage = lazy(() => import('./pages/plans/PlansPage'))
const PenaltiesPage = lazy(() => import('./pages/penalties/PenaltiesPage'))
const FinancePage = lazy(() => import('./pages/finance/FinancePage'))
const DevicesPage = lazy(() => import('./pages/devices/DevicesPage'))
const TelegramPage = lazy(() => import('./pages/telegram/TelegramPage'))
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'))
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'))

function PageFallback() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <PhotoViewerProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route element={<AppShell />}>
                    <Route index element={<HomePage />} />
                    <Route path="attendance" element={<AttendancePage />} />
                    <Route path="staff" element={<StaffPage />} />
                    <Route element={<PayRoute />}>
                      <Route path="plans" element={<PlansPage />} />
                      <Route path="penalties" element={<PenaltiesPage />} />
                      <Route path="finance" element={<FinancePage />} />
                    </Route>
                    <Route path="devices" element={<DevicesPage />} />
                    <Route path="telegram" element={<TelegramPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </PhotoViewerProvider>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
