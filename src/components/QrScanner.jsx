import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

export default function QrScanner({ onResult, onClose }) {
  const videoRef = useRef(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const [error, setError] = useState('')

  useEffect(() => {
    let stream = null
    let frame = 0
    let stopped = false
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })

    function scan() {
      const video = videoRef.current
      if (stopped || !video) return
      if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
        const found = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' })
        if (found?.data) {
          stopped = true
          onResultRef.current(found.data)
          return
        }
      }
      frame = requestAnimationFrame(scan)
    }

    async function start() {
      if (!window.isSecureContext) {
        setError('The camera only opens on an https page. Use the https address of the site, or type the code from the screen.')
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser cannot open the camera. Type the code instead.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        const video = videoRef.current
        if (!video || stopped) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        frame = requestAnimationFrame(scan)
      } catch (err) {
        setError(
          err?.name === 'NotAllowedError'
            ? 'Camera access was blocked. Allow it in the browser, or type the code from the screen.'
            : 'The camera could not be started on this device.',
        )
      }
    }

    start()

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Scan attendance code">
      <div className="scanner__box">
        <div className="scanner__head">
          <h2>Scan the code</h2>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="scanner__video">
          <video ref={videoRef} playsInline muted />
        </div>
        <p className="scanner__hint">Point the camera at the QR code shown by your lecturer.</p>
        {error && <p className="banner banner--error banner--inline">{error}</p>}
      </div>
    </div>
  )
}
