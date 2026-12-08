export function currentPosition({ timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) {
      reject(
        new Error(
          'This page is open over plain http, so the browser blocks location without asking. Open the https address of the site and try again.',
        ),
      )
      return
    }
    if (!navigator.geolocation) {
      reject(new Error('This browser cannot read your location.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy),
        }),
      (error) => {
        const messages = {
          1: 'Location permission was denied. Allow location access for this site and try again.',
          2: 'Your location could not be determined. Step outside or near a window and retry.',
          3: 'Getting your location took too long. Try again.',
        }
        reject(new Error(messages[error.code] || 'Your location is unavailable.'))
      },
      { enableHighAccuracy: true, timeout, maximumAge: 0 },
    )
  })
}

export function parseScanPayload(text) {
  const value = String(text || '').trim()
  if (!value) return null
  try {
    const url = new URL(value)
    const code = url.searchParams.get('c')
    if (code) return code.trim().toUpperCase()
  } catch {
    /* not a URL, fall through */
  }
  const direct = value.match(/^[A-Z0-9]{6}$/i)
  if (direct) return direct[0].toUpperCase()
  return null
}
