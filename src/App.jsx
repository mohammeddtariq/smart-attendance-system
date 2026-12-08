import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth, homePathFor } from './auth/AuthContext'
import AppShell from './components/AppShell'
import Login from './pages/Login'
import LecturerSessions from './pages/LecturerSessions'
import SessionDetail from './pages/SessionDetail'
import StudentHome from './pages/StudentHome'
import CheckIn from './pages/CheckIn'

function Loading() {
  return (
    <div className="loading">
      <span className="spinner" />
      <span>Loading</span>
    </div>
  )
}

function RequireRole({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  if (role && user.role !== role) return <Navigate to={homePathFor(user.role)} replace />

  return <AppShell>{children}</AppShell>
}

function Home() {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={homePathFor(user.role)} replace />
}

function NotFound() {
  return (
    <div className="empty-page">
      <h1>Page not found</h1>
      <p>The address you opened does not exist in this application.</p>
      <a className="btn btn--primary" href="/">
        Back to start
      </a>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/lecturer"
        element={
          <RequireRole role="lecturer">
            <LecturerSessions />
          </RequireRole>
        }
      />
      <Route
        path="/lecturer/sessions/:id"
        element={
          <RequireRole role="lecturer">
            <SessionDetail />
          </RequireRole>
        }
      />
      <Route
        path="/student"
        element={
          <RequireRole role="student">
            <StudentHome />
          </RequireRole>
        }
      />
      <Route
        path="/checkin"
        element={
          <RequireRole role="student">
            <CheckIn />
          </RequireRole>
        }
      />
      <Route
        path="/lecturer/*"
        element={
          <RequireRole role="lecturer">
            <NotFound />
          </RequireRole>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
