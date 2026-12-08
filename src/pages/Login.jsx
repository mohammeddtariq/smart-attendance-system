import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { USING_LOCAL_MOCK } from '../api/client'
import { homePathFor, useAuth } from '../auth/AuthContext'
import { BrandMark } from '../components/AppShell'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const next = params.get('next')

  if (user) return <Navigate to={next?.startsWith('/') ? next : homePathFor(user.role)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const account = await login(email.trim(), password)
      navigate(next?.startsWith('/') ? next : homePathFor(account.role), { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <section className="auth__intro">
        <div className="auth__wordmark">
          <BrandMark light />
          <div>
            <strong>Smart Attendance</strong>
            <span>QR check-in with a location check</span>
          </div>
        </div>

        <div className="auth__pitch">
          <h1>
            Attendance that records
            <br />
            who was in the room.
          </h1>
          <ul className="auth__points">
            <li>
              <span>01</span> The lecturer opens a session and a QR code is issued for the room.
            </li>
            <li>
              <span>02</span> Students scan it on their phone; the server compares their position with the room.
            </li>
            <li>
              <span>03</span> The attendance sheet is live and exports to CSV when the lecture ends.
            </li>
          </ul>
        </div>

        <p className="auth__foot">Egyptian Chinese University · SET 472 Cloud Computing</p>
      </section>

      <section className="auth__panel">
        <form className="auth__form" onSubmit={handleSubmit}>
          <h2>Sign in</h2>
          <p className="auth__sub">Use the account issued by your department.</p>

          {error && <p className="banner banner--error">{error}</p>}

          <label className="field">
            <span className="field__label">University email</span>
            <input
              className="input"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span className="field__label">Password</span>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <button type="submit" className="btn btn--primary btn--full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          {USING_LOCAL_MOCK && (
            <details className="auth__demo">
              <summary>Local test accounts</summary>
              <p>
                Lecturer (Dr. Nadine Kamel): <code>lecturer@ecu.edu.eg</code> / <code>lecturer2026</code>
              </p>
              <p>Students, all with the password <code>student2026</code>:</p>
              <p>
                <code>mohammed.tariq@student.ecu.edu.eg</code>
                <br />
                <code>mazen.abdallah@student.ecu.edu.eg</code>
                <br />
                <code>adham.sameh@student.ecu.edu.eg</code>
              </p>
              <p>These accounts only exist in the local mock API.</p>
            </details>
          )}
        </form>
      </section>
    </div>
  )
}
