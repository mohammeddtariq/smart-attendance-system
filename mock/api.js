import { randomUUID } from 'node:crypto'
import { createSeed, randomCode } from './seed.js'

const db = createSeed()

function send(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  })
  res.end(payload)
}

function sendCsv(res, filename, text) {
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  })
  res.end(text)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1_000_000) {
        req.destroy()
        reject(new Error('Request body too large'))
      }
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        resolve({})
      }
    })
    req.on('error', reject)
  })
}

function publicUser(user) {
  const { password, ...rest } = user
  return rest
}

function currentUser(req) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) return null
  const userId = db.tokens[header.slice(7).trim()]
  if (!userId) return null
  return db.users.find((user) => user.id === userId) || null
}

function withCount(session) {
  const checkInCount = db.attendance.filter((record) => record.sessionId === session.id).length
  return { ...session, checkInCount }
}

function isExpired(session) {
  return session.status === 'closed' || Date.now() > new Date(session.endsAt).getTime()
}

function distanceMeters(fromLat, fromLng, toLat, toLng) {
  const earthRadius = 6371000
  const toRad = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRad(toLat - fromLat)
  const dLng = toRad(toLng - fromLng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) ** 2
  return 2 * earthRadius * Math.asin(Math.sqrt(a))
}

function csvCell(value) {
  const text = value == null ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function requireRole(res, user, role) {
  if (!user) {
    send(res, 401, { error: 'unauthenticated', message: 'Sign in to continue.' })
    return false
  }
  if (role && user.role !== role) {
    send(res, 403, { error: 'forbidden', message: 'You do not have access to this action.' })
    return false
  }
  return true
}

async function login(req, res) {
  const body = await readBody(req)
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const user = db.users.find((item) => item.email === email)
  if (!user || user.password !== password) {
    send(res, 401, { error: 'invalid_credentials', message: 'Email or password is incorrect.' })
    return
  }
  const token = randomUUID()
  db.tokens[token] = user.id
  send(res, 200, { token, user: publicUser(user) })
}

async function createSession(req, res, user) {
  if (!requireRole(res, user, 'lecturer')) return
  const body = await readBody(req)

  const courseCode = String(body.courseCode || '').trim()
  const courseTitle = String(body.courseTitle || '').trim()
  const room = String(body.room || '').trim()
  const latitude = Number(body.latitude)
  const longitude = Number(body.longitude)
  const radiusMeters = Number(body.radiusMeters) || 150
  const durationMinutes = Number(body.durationMinutes) || 45

  const missing = []
  if (!courseCode) missing.push('courseCode')
  if (!room) missing.push('room')
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) missing.push('latitude/longitude')
  if (missing.length) {
    send(res, 400, { error: 'validation', message: `Missing or invalid: ${missing.join(', ')}` })
    return
  }

  const startedAt = new Date()
  const session = {
    id: `ses_${randomUUID().slice(0, 8)}`,
    lecturerId: user.id,
    lecturerName: user.name,
    courseCode,
    courseTitle: courseTitle || courseCode,
    room,
    latitude,
    longitude,
    radiusMeters: Math.min(Math.max(radiusMeters, 20), 2000),
    code: randomCode(),
    startedAt: startedAt.toISOString(),
    endsAt: new Date(startedAt.getTime() + Math.min(Math.max(durationMinutes, 5), 240) * 60_000).toISOString(),
    status: 'active',
  }

  db.sessions.unshift(session)
  send(res, 201, withCount(session))
}

async function checkIn(req, res, user) {
  if (!requireRole(res, user, 'student')) return
  const body = await readBody(req)

  const code = String(body.code || '').trim().toUpperCase()
  const latitude = Number(body.latitude)
  const longitude = Number(body.longitude)
  const accuracy = Number(body.accuracy)

  const session = db.sessions.find((item) => item.code === code)
  if (!session) {
    send(res, 404, { error: 'invalid_code', message: 'No session matches that code.' })
    return
  }
  if (isExpired(session)) {
    send(res, 410, { error: 'session_closed', message: 'This session has already closed.' })
    return
  }

  const existing = db.attendance.find(
    (record) => record.sessionId === session.id && record.studentId === user.id,
  )
  if (existing) {
    send(res, 409, {
      error: 'already_checked_in',
      message: 'You are already marked present in this session.',
      record: existing,
    })
    return
  }

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    send(res, 400, { error: 'location_required', message: 'Your location is needed to check in.' })
    return
  }

  const distance = distanceMeters(latitude, longitude, session.latitude, session.longitude)
  if (distance > session.radiusMeters) {
    send(res, 422, {
      error: 'out_of_range',
      message: `You are ${Math.round(distance)} m away from ${session.room}.`,
      distanceMeters: Math.round(distance),
      radiusMeters: session.radiusMeters,
    })
    return
  }

  const record = {
    id: `att_${randomUUID().slice(0, 8)}`,
    sessionId: session.id,
    studentId: user.id,
    studentName: user.name,
    universityId: user.universityId || '',
    checkedInAt: new Date().toISOString(),
    distanceMeters: Math.round(distance),
    accuracyMeters: Number.isFinite(accuracy) ? Math.round(accuracy) : null,
    status: 'present',
  }
  db.attendance.push(record)

  send(res, 201, {
    session: withCount(session),
    record,
  })
}

function sessionAttendance(session) {
  return db.attendance
    .filter((record) => record.sessionId === session.id)
    .sort((a, b) => new Date(a.checkedInAt) - new Date(b.checkedInAt))
}

function exportSession(res, session) {
  const rows = sessionAttendance(session)
  const lines = [['Student ID', 'Student name', 'Status', 'Checked in at', 'Distance (m)', 'GPS accuracy (m)'].join(',')]
  for (const record of rows) {
    lines.push(
      [
        csvCell(record.universityId),
        csvCell(record.studentName),
        csvCell(record.status),
        csvCell(new Date(record.checkedInAt).toISOString()),
        csvCell(record.distanceMeters),
        csvCell(record.accuracyMeters ?? ''),
      ].join(','),
    )
  }
  const filename = `attendance-${session.courseCode.replace(/\s+/g, '')}-${session.code}.csv`
  sendCsv(res, filename, `${lines.join('\r\n')}\r\n`)
}

export async function handleApi(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1')
  const path = url.pathname.replace(/^\/api/, '') || '/'
  const method = (req.method || 'GET').toUpperCase()
  const user = currentUser(req)

  try {
    if (method === 'POST' && path === '/auth/login') return await login(req, res)

    if (method === 'POST' && path === '/auth/logout') {
      const header = req.headers.authorization || ''
      if (header.startsWith('Bearer ')) delete db.tokens[header.slice(7).trim()]
      return send(res, 200, { ok: true })
    }

    if (method === 'GET' && path === '/auth/me') {
      if (!user) return send(res, 401, { error: 'unauthenticated', message: 'Sign in to continue.' })
      return send(res, 200, publicUser(user))
    }

    if (method === 'GET' && path === '/sessions') {
      if (!requireRole(res, user, 'lecturer')) return
      const list = db.sessions
        .filter((session) => session.lecturerId === user.id)
        .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
        .map(withCount)
      return send(res, 200, list)
    }

    if (method === 'POST' && path === '/sessions') return await createSession(req, res, user)

    if (method === 'POST' && path === '/checkin') return await checkIn(req, res, user)

    if (method === 'GET' && path === '/me/attendance') {
      if (!requireRole(res, user, 'student')) return
      const list = db.attendance
        .filter((record) => record.studentId === user.id)
        .map((record) => {
          const session = db.sessions.find((item) => item.id === record.sessionId)
          return {
            ...record,
            session: session
              ? {
                  id: session.id,
                  courseCode: session.courseCode,
                  courseTitle: session.courseTitle,
                  room: session.room,
                  startedAt: session.startedAt,
                }
              : null,
          }
        })
        .sort((a, b) => new Date(b.checkedInAt) - new Date(a.checkedInAt))
      return send(res, 200, list)
    }

    const match = path.match(/^\/sessions\/([A-Za-z0-9_-]+)(?:\/(attendance|export|close))?$/)
    if (match) {
      const [, id, action] = match
      const session = db.sessions.find((item) => item.id === id)
      if (!session) return send(res, 404, { error: 'not_found', message: 'Session not found.' })

      if (method === 'GET' && !action) {
        if (!user) return send(res, 401, { error: 'unauthenticated', message: 'Sign in to continue.' })
        return send(res, 200, withCount(session))
      }

      if (session.lecturerId !== user?.id) {
        return send(res, 403, { error: 'forbidden', message: 'Only the session owner can do this.' })
      }

      if (method === 'GET' && action === 'attendance') {
        return send(res, 200, sessionAttendance(session))
      }

      if (method === 'GET' && action === 'export') {
        return exportSession(res, session)
      }

      if (method === 'POST' && action === 'close') {
        session.status = 'closed'
        session.endsAt = new Date(Math.min(Date.now(), new Date(session.endsAt).getTime())).toISOString()
        return send(res, 200, withCount(session))
      }
    }

    send(res, 404, { error: 'not_found', message: `${method} ${path} is not an API route.` })
  } catch (error) {
    send(res, 500, { error: 'server_error', message: error.message })
  }
}
