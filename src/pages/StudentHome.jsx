import { useCallback, useEffect, useRef, useState } from 'react'
import QrScanner from '../components/QrScanner'
import { api } from '../api/client'
import { parseScanPayload } from '../lib/geo'
import { formatDate, formatTime } from '../lib/session'
import { checkInMessage, NOTICE_MS, useCheckIn } from '../hooks/useCheckIn'

export default function StudentHome() {
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [notice, setNotice] = useState('')
  const [history, setHistory] = useState([])
  const [historyError, setHistoryError] = useState('')
  const checkIn = useCheckIn()
  const codeRef = useRef(null)
  const noticeTimer = useRef(0)

  const showNotice = useCallback((text) => {
    clearTimeout(noticeTimer.current)
    setNotice(text)
    noticeTimer.current = setTimeout(() => setNotice(''), NOTICE_MS)
  }, [])

  const clearNotice = useCallback(() => {
    clearTimeout(noticeTimer.current)
    setNotice('')
  }, [])

  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const loadHistory = useCallback(() => {
    api
      .myAttendance()
      .then((list) => {
        setHistory(list)
        setHistoryError('')
      })
      .catch((error) => setHistoryError(error.message))
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  async function submitCode(value) {
    const cleaned = value.trim().toUpperCase()
    clearNotice()
    if (cleaned.length !== 6) {
      showNotice('The code is six characters long. Check the screen and try again.')
      return
    }
    const result = await checkIn.run(cleaned)
    if (result) loadHistory()
  }

  function handleSubmit(event) {
    event.preventDefault()
    submitCode(code)
  }

  function handleScan(text) {
    setScanning(false)
    const parsed = parseScanPayload(text)
    if (!parsed) {
      showNotice('That QR code is not an attendance code.')
      return
    }
    setCode(parsed)
    submitCode(parsed)
  }

  const busy = checkIn.step === 'locating' || checkIn.step === 'submitting'

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Check in</h1>
          <p className="muted">Scan the code on the screen or type the six characters shown next to it.</p>
        </div>
      </div>

      <div className="student-grid">
        <section className="card">
          <div className="card__head">
            <h2>Join a session</h2>
          </div>
          <div className="card__body stack-sm">
            <form onSubmit={handleSubmit} className="code-form">
              <input
                ref={codeRef}
                className="input input--code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
                placeholder="K7M4QP"
                autoComplete="off"
                spellCheck="false"
                aria-label="Attendance code"
              />
              <button type="submit" className="btn btn--primary" disabled={busy}>
                {busy ? 'Checking…' : 'Check in'}
              </button>
            </form>

            <p className="hint hint--code">Six characters, for example K7M4QP. Spaces are ignored.</p>

            <div className="divider">
              <span>or</span>
            </div>

            <button type="button" className="btn btn--secondary btn--full" onClick={() => setScanning(true)} disabled={busy}>
              Scan QR code
            </button>

            <p className="hint">
              Your location is read once when you check in and only the distance to the room is stored.
            </p>

            {notice && <p className="banner banner--error banner--timed">{notice}</p>}

            {checkIn.step === 'locating' && <p className="banner banner--info">Reading your position…</p>}
            {checkIn.step === 'submitting' && <p className="banner banner--info">Sending your check-in…</p>}

            {checkIn.step === 'done' && checkIn.result && (
              <div className="banner banner--success">
                <strong>You are marked present.</strong>
                <span>
                  {checkIn.result.session.courseCode} · {checkIn.result.session.courseTitle} ·{' '}
                  {checkIn.result.record.distanceMeters} m from the room · {formatTime(checkIn.result.record.checkedInAt)}
                </span>
              </div>
            )}

            {checkIn.step === 'error' && (
              <div className="banner banner--error banner--timed">
                <strong>Check-in failed.</strong>
                <span>{checkInMessage(checkIn.error)}</span>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => submitCode(code)}
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card__head">
            <h2>My attendance</h2>
          </div>
          {historyError && <p className="banner banner--error">{historyError}</p>}
          {history.length === 0 ? (
            <div className="card__body">
              <p className="empty">No lectures recorded yet.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Date</th>
                    <th>Room</th>
                    <th>Checked in</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong>{record.session?.courseCode || '—'}</strong>
                        <span className="cell-sub">{record.session?.courseTitle}</span>
                      </td>
                      <td>{record.session ? formatDate(record.session.startedAt) : '—'}</td>
                      <td>{record.session?.room || '—'}</td>
                      <td>{formatTime(record.checkedInAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {scanning && (
        <QrScanner
          onResult={handleScan}
          onClose={() => {
            setScanning(false)
            codeRef.current?.focus()
          }}
        />
      )}
    </div>
  )
}
