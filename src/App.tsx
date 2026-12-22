import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { DataProvider } from './lib/data'
import { UiProvider } from './lib/ui'
import Layout from './components/Layout'
import Focus from './pages/Focus'
import Goals from './pages/Goals'
import Rooms from './pages/Rooms'
import Room from './pages/Room'
import Progress from './pages/Progress'
import Badges from './pages/Badges'
import Login from './pages/Login'
import Account from './pages/Account'
import ResetPassword from './pages/ResetPassword'
import { RoomInvite, SessionInvite } from './pages/Invite'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <UiProvider>
        <AuthProvider>
          <DataProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Focus />} />
                <Route path="goals" element={<Goals />} />
                <Route path="rooms" element={<Rooms />} />
                <Route path="rooms/:slug" element={<Room />} />
                <Route path="r/:slug" element={<RoomInvite />} />
                <Route path="s/:slug" element={<SessionInvite />} />
                <Route path="progress" element={<Progress />} />
                <Route path="badges" element={<Badges />} />
                <Route path="login" element={<Login />} />
                <Route path="account" element={<Account />} />
                <Route path="reset-password" element={<ResetPassword />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </DataProvider>
        </AuthProvider>
      </UiProvider>
    </BrowserRouter>
  )
}
