import { useCallback, useState } from 'react'
import { api } from '../api/client'
import { currentPosition } from '../lib/geo'

const initialState = { step: 'idle', error: null, result: null }

export function checkInMessage(error) {
  const details = error?.details || {}
  switch (error?.code) {
    case 'out_of_range':
      return `You are about ${Math.round(details.distanceMeters ?? 0)} m from the room. You need to be within ${
        details.radiusMeters ?? 150
      } m to check in.`
    case 'already_checked_in':
      return 'You are already marked present in this session.'
    case 'session_closed':
      return 'This session has closed, so check-in is no longer available.'
    case 'invalid_code':
      return 'That code does not belong to an open session. Check the code on the screen.'
    case 'location_required':
      return 'Your location is required. Allow location access and try again.'
    case 'forbidden':
      return 'Only student accounts can check in through this page.'
    default:
      return error?.message || 'Check-in failed. Try again.'
  }
}

export function useCheckIn() {
  const [state, setState] = useState(initialState)

  const reset = useCallback(() => setState(initialState), [])

  const run = useCallback(async (code) => {
    setState({ step: 'locating', error: null, result: null })
    try {
      const position = await currentPosition()
      setState({ step: 'submitting', error: null, result: null })
      const result = await api.checkIn({ code, ...position })
      setState({ step: 'done', error: null, result })
      return result
    } catch (error) {
      setState({ step: 'error', error, result: null })
      return null
    }
  }, [])

  return { ...state, run, reset }
}
