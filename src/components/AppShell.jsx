import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function BrandMark({ light = false }) {
  return <span className={`brand__mark${light ? ' brand__mark--light' : ''}`}>SA</span>
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="brand">
            <BrandMark />
            <span className="brand__name">Smart Attendance</span>
          </Link>

          <nav className="topbar__nav">
            {user?.role === 'lecturer' && <Link to="/lecturer">Sessions</Link>}
            {user?.role === 'student' && <Link to="/student">Check in</Link>}
          </nav>

          <div className="topbar__user">
            <span className="topbar__name">{user?.name}</span>
            <span className="pill pill--muted">{user?.role}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="page">{children}</main>
    </div>
  )
}
