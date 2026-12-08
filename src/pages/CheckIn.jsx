import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { checkInMessage, useCheckIn } from '../hooks/useCheckIn'
import { formatTime } from '../lib/session'

export default function CheckIn() {
  const [params] = useSearchParams()
  const code = (params.get('c') || '').trim().toUpperCase()
  const sessionId = params.get('s')
  const [session, setSession] = useState(null)
  const checkIn = useCheckIn()
  const run = checkIn.run
  const started = useRef(false)

  useEffect(() => {
    if (!sessionId) return
    let active = true
    api
      .getSession(sessionId)
      .then((loaded) => {
        if (active) setSession(loaded)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [sessionId])

  useEffect(() => {
    if (!code || started.current) return
    started.current = true
    run(code)
  }, [code, run])

  function retry() {
    checkIn.reset()
    run(code)
  }

  if (!code) {
    return (
      <div className="result">
        <div className="result__card">
          <h1>Missing session code</h1>
          <p className="muted">This link does not contain a check-in code. Scan the QR code again.</p>
          <Link className="btn btn--primary" to="/student">
            Go to check-in
          </Link>
        </div>
      </div>
    )
  }

  const step = checkIn.step

  return (
    <div className="result">
      <div className="result__card">
        <span className="muted small">Attendance code {code}</span>
        <h1>
          {session ? `${session.courseCode} · ${session.courseTitle}` : 'Checking you in'}
        </h1>
        {session && (
          <p className="muted">
            {session.room} · closes {formatTime(session.endsAt)}
          </p>
        )}

        <ol className="steps">
          <li className={step === 'locating' ? 'step--active' : step === 'idle' ? '' : 'step--done'}>
            Read your position
          </li>
          <li className={step === 'submitting' ? 'step--active' : step === 'locating' || step === 'idle' ? '' : 'step--done'}>
            Send the check-in
          </li>
          <li className={step === 'done' ? 'step--done' : ''}>Confirm</li>
        </ol>

        {step === 'error' && (
          <div className="banner banner--error banner--timed">
            <strong>Could not check in.</strong>
            <span>{checkInMessage(checkIn.error)}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {step === 'done' && checkIn.result && (
          <div className="banner banner--success">
            <strong>Present.</strong>
            <span>
              {checkIn.result.record.studentName} · {checkIn.result.record.distanceMeters} m from the room ·{' '}
              {formatTime(checkIn.result.record.checkedInAt)}
            </span>
          </div>
        )}

        <div className="result__actions">
          <Link className="btn btn--secondary" to="/student">
            My attendance
          </Link>
        </div>
      </div>
    </div>
  )
}
