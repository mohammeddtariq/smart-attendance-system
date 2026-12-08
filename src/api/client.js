const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const TOKEN_KEY = 'attendance.token'

export const USING_LOCAL_MOCK = !import.meta.env.VITE_API_URL && !import.meta.env.PROD

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* storage can be blocked in private mode */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
  },
}

async function request(path, { method = 'GET', body, raw = false } = {}) {
  if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
    throw new ApiError('This build has no VITE_API_URL set, so it cannot reach the API.', {
      code: 'not_configured',
    })
  }

  const token = tokenStore.get()
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: raw ? '*/*' : 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', {
      code: 'network',
    })
  }

  if (raw) {
    if (!response.ok) {
      throw new ApiError('The file could not be downloaded.', { status: response.status, code: 'download' })
    }
    return response
  }

  const text = await response.text()
  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    throw new ApiError(payload?.message || `Request failed with status ${response.status}.`, {
      status: response.status,
      code: payload?.error || 'request_failed',
      details: payload,
    })
  }

  return payload
}

export const api = {
  login(email, password) {
    return request('/auth/login', { method: 'POST', body: { email, password } })
  },

  logout() {
    return request('/auth/logout', { method: 'POST' }).catch(() => null)
  },

  me() {
    return request('/auth/me')
  },

  listSessions() {
    return request('/sessions')
  },

  createSession(payload) {
    return request('/sessions', { method: 'POST', body: payload })
  },

  getSession(id) {
    return request(`/sessions/${id}`)
  },

  closeSession(id) {
    return request(`/sessions/${id}/close`, { method: 'POST' })
  },

  getAttendance(id) {
    return request(`/sessions/${id}/attendance`)
  },

  async exportSession(id) {
    const response = await request(`/sessions/${id}/export`, { raw: true })
    const text = await response.text()
    const disposition = response.headers.get('content-disposition') || ''
    const match = disposition.match(/filename="?([^";]+)"?/i)
    return { filename: match ? match[1] : `attendance-${id}.csv`, text }
  },

  checkIn(payload) {
    return request('/checkin', { method: 'POST', body: payload })
  },

  myAttendance() {
    return request('/me/attendance')
  },
}
