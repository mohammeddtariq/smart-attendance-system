import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { api } from '../api/client'
import { downloadText } from '../lib/download'
import {
  formatCountdown,
  formatDateTime,
  formatTime,
  sessionState,
  stateLabel,
  timeLeft,
} from '../lib/session'

export default function SessionDetail() {
  const { id } = useParams()
  const [session, setSession] = useState(null)
  const [records, setRecords] = useState([])
  const [error, setError] = useState('')
  const [qr, setQr] = useState('')
  const [now, setNow] = useState(Date.now())
  const [syncedAt, setSyncedAt] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [closing, setClosing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [loadedSession, loadedRecords] = await Promise.all([
        api.getSession(id),
        api.getAttendance(id),
      ])
      setSession(loadedSession)
      setRecords(loadedRecords)
      setSyncedAt(new Date())
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [id])

  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const checkInLink = session
    ? `${window.location.origin}/checkin?s=${session.id}&c=${session.code}`
    : ''

  useEffect(() => {
    if (!checkInLink) return
    let active = true
    QRCode.toDataURL(checkInLink, {
      margin: 1,
      width: 520,
      errorCorrectionLevel: 'M',
      color: { dark: '#101614', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQr(url)
      })
      .catch(() => setQr(''))
    return () => {
      active = false
    }
  }, [checkInLink])

  async function handleExport() {
    setExporting(true)
    try {
      const { filename, text } = await api.exportSession(id)
      downloadText(filename, text)
    } catch (err) {
      setError(err.message)
    } finally {
      setExporting(false)
    }
  }

  async function handleClose() {
    if (!window.confirm('End this session? Students will no longer be able to check in.')) return
    setClosing(true)
    try {
      const updated = await api.closeSession(id)
      setSession(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setClosing(false)
    }
  }

  if (error && !session) {
    return (
      <div className="stack">
        <Link to="/lecturer" className="back-link">
          ← All sessions
        </Link>
        <p className="banner banner--error">{error}</p>
      </div>
    )
  }

  if (!session) return <p className="muted">Loading session…</p>

  const state = sessionState(session, now)
  const remaining = timeLeft(session, now)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <Link to="/lecturer" className="back-link">
            ← All sessions
          </Link>
          <h1>
            {session.courseCode} <span className="muted">· {session.courseTitle}</span>
          </h1>
          <p className="muted">
            {session.room} · started {formatDateTime(session.startedAt)} · {session.radiusMeters} m check-in radius
          </p>
        </div>
        <div className="page-head__actions">
          <span className={`pill pill--${state}`}>{stateLabel(state)}</span>
          <button type="button" className="btn btn--secondary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Preparing…' : 'Download CSV'}
          </button>
          {state === 'active' && (
            <button type="button" className="btn btn--danger" onClick={handleClose} disabled={closing}>
              {closing ? 'Ending…' : 'End session'}
            </button>
          )}
        </div>
      </div>

      {error && <p className="banner banner--error">{error}</p>}

      <div className="session-grid">
        <section className="card qr-card">
          <div className="card__head">
            <h2>Check-in code</h2>
          </div>
          <div className="card__body qr-card__body">
            {qr ? (
              <img className="qr" src={qr} alt={`QR code for session ${session.code}`} />
            ) : (
              <div className="qr qr--placeholder" />
            )}
            <div className="qr-card__code">
              <span className="muted small">Manual code</span>
              <code className="code">{session.code}</code>
            </div>
            <div className={`countdown${state === 'active' ? '' : ' countdown--ended'}`}>
              {state === 'active' ? `Closes in ${formatCountdown(remaining)}` : 'Check-in closed'}
            </div>
            <p className="hint">
              Students scan this with their phone camera or enter the code on the check-in page.
            </p>
          </div>
        </section>

        <section className="card">
          <div className="card__head card__head--split">
            <h2>
              Attendance <span className="muted">({records.length})</span>
            </h2>
            <span className="muted small">
              {syncedAt ? `Updated ${formatTime(syncedAt.toISOString())} · refreshes every 5 s` : 'Refreshing…'}
            </span>
          </div>

          {records.length === 0 ? (
            <div className="card__body">
              <p className="empty">Nobody has checked in yet. The list updates automatically.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>ID</th>
                    <th>Checked in</th>
                    <th className="num">Distance</th>
                    <th className="num">GPS accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>{record.studentName}</td>
                      <td>
                        <code>{record.universityId || '—'}</code>
                      </td>
                      <td>{formatTime(record.checkedInAt)}</td>
                      <td className="num">{record.distanceMeters} m</td>
                      <td className="num">{record.accuracyMeters != null ? `± ${record.accuracyMeters} m` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
