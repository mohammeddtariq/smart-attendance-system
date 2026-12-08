import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { currentPosition } from '../lib/geo'
import { formatDateTime, formatTime, sessionState, stateLabel } from '../lib/session'

const emptyForm = {
  courseCode: '',
  courseTitle: '',
  room: '',
  durationMinutes: '45',
  radiusMeters: '150',
  latitude: '',
  longitude: '',
}

export default function LecturerSessions() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listSessions()
      .then((list) => {
        if (active) setSessions(list)
      })
      .catch((error) => {
        if (active) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function useMyPosition() {
    setLocating(true)
    setFormError('')
    try {
      const position = await currentPosition()
      setForm((current) => ({
        ...current,
        latitude: String(position.latitude),
        longitude: String(position.longitude),
      }))
    } catch (error) {
      setFormError(error.message)
    } finally {
      setLocating(false)
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    setFormError('')

    if (!form.courseCode.trim() || !form.room.trim()) {
      setFormError('Course code and room are required.')
      return
    }
    const latitude = Number(form.latitude)
    const longitude = Number(form.longitude)
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setFormError('Set the room position with “Use my position” or enter the coordinates.')
      return
    }

    setSaving(true)
    try {
      const session = await api.createSession({
        courseCode: form.courseCode.trim().toUpperCase(),
        courseTitle: form.courseTitle.trim(),
        room: form.room.trim(),
        durationMinutes: Number(form.durationMinutes) || 45,
        radiusMeters: Number(form.radiusMeters) || 150,
        latitude,
        longitude,
      })
      navigate(`/lecturer/sessions/${session.id}`)
    } catch (error) {
      setFormError(error.message)
      setSaving(false)
    }
  }

  const open = sessions.filter((session) => sessionState(session) === 'active')
  const totalCheckIns = sessions.reduce((sum, session) => sum + (session.checkInCount || 0), 0)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Lecture sessions</h1>
          <p className="muted">Open a session, show the code and watch the list fill up.</p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setFormOpen((value) => !value)
            setFormError('')
          }}
        >
          {formOpen ? 'Cancel' : 'New session'}
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat__label">Open now</span>
          <strong className="stat__value">{open.length}</strong>
        </div>
        <div className="stat">
          <span className="stat__label">Sessions this term</span>
          <strong className="stat__value">{sessions.length}</strong>
        </div>
        <div className="stat">
          <span className="stat__label">Total check-ins</span>
          <strong className="stat__value">{totalCheckIns}</strong>
        </div>
      </div>

      {formOpen && (
        <section className="card">
          <div className="card__head">
            <h2>Start a session</h2>
          </div>
          <form className="card__body" onSubmit={handleCreate}>
            {formError && <p className="banner banner--error">{formError}</p>}

            <div className="form-grid">
              <label className="field">
                <span className="field__label">Course code</span>
                <input className="input" value={form.courseCode} onChange={update('courseCode')} placeholder="SET 472" required />
              </label>
              <label className="field">
                <span className="field__label">Course title</span>
                <input className="input" value={form.courseTitle} onChange={update('courseTitle')} placeholder="Cloud Computing" />
              </label>
              <label className="field field--wide">
                <span className="field__label">Room</span>
                <input className="input" value={form.room} onChange={update('room')} placeholder="C Building · Room 204" required />
              </label>
              <label className="field">
                <span className="field__label">Duration (minutes)</span>
                <input className="input" type="number" min="5" max="240" value={form.durationMinutes} onChange={update('durationMinutes')} />
              </label>
              <label className="field">
                <span className="field__label">Allowed distance (metres)</span>
                <input className="input" type="number" min="20" max="2000" value={form.radiusMeters} onChange={update('radiusMeters')} />
              </label>
            </div>

            <div className="location-block">
              <div className="location-block__head">
                <h3>Room position</h3>
                <button type="button" className="btn btn--secondary btn--sm" onClick={useMyPosition} disabled={locating}>
                  {locating ? 'Reading position…' : 'Use my position'}
                </button>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span className="field__label">Latitude</span>
                  <input className="input" value={form.latitude} onChange={update('latitude')} placeholder="30.028900" />
                </label>
                <label className="field">
                  <span className="field__label">Longitude</span>
                  <input className="input" value={form.longitude} onChange={update('longitude')} placeholder="31.493700" />
                </label>
              </div>
              <p className="hint">
                Stand in the room when you press the button. Students outside the allowed distance cannot check in.
              </p>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create session'}
              </button>
              <span className="hint">The code stays valid until the session ends.</span>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="card__head card__head--split">
          <h2>Your sessions</h2>
          {!loading && sessions.length > 0 && <span className="muted small">{sessions.length} total</span>}
        </div>

        {loadError && <p className="banner banner--error">{loadError}</p>}

        {loading ? (
          <p className="card__body muted">Loading sessions…</p>
        ) : sessions.length === 0 ? (
          <div className="card__body">
            <p className="empty">No sessions yet. Create one before the lecture starts.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Room</th>
                  <th>Started</th>
                  <th>Code</th>
                  <th className="num">Check-ins</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => {
                  const state = sessionState(session)
                  return (
                    <tr key={session.id}>
                      <td>
                        <strong>{session.courseCode}</strong>
                        <span className="cell-sub">{session.courseTitle}</span>
                      </td>
                      <td>{session.room}</td>
                      <td>
                        {formatDateTime(session.startedAt)}
                        <span className="cell-sub">ends {formatTime(session.endsAt)}</span>
                      </td>
                      <td>
                        <code className="code code--sm">{session.code}</code>
                      </td>
                      <td className="num">{session.checkInCount ?? 0}</td>
                      <td>
                        <span className={`pill pill--${state}`}>{stateLabel(state)}</span>
                      </td>
                      <td className="row-action">
                        <Link className="btn btn--secondary btn--sm" to={`/lecturer/sessions/${session.id}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
