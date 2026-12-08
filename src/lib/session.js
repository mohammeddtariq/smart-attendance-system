export function formatTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function formatDateTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' })
}

export function sessionState(session, now = Date.now()) {
  if (!session) return 'unknown'
  if (session.status === 'closed') return 'closed'
  const endsAt = new Date(session.endsAt).getTime()
  if (Number.isNaN(endsAt)) return 'active'
  return now >= endsAt ? 'ended' : 'active'
}

export function timeLeft(session, now = Date.now()) {
  if (!session) return 0
  const endsAt = new Date(session.endsAt).getTime()
  if (Number.isNaN(endsAt)) return 0
  return Math.max(0, endsAt - now)
}

export function formatCountdown(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function stateLabel(state) {
  if (state === 'active') return 'Open'
  if (state === 'closed') return 'Closed'
  if (state === 'ended') return 'Ended'
  return 'Unknown'
}
