import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, tokenStore } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))

  useEffect(() => {
    if (!tokenStore.get()) return
    let active = true
    api
      .me()
      .then((profile) => {
        if (active) setUser(profile)
      })
      .catch(() => {
        tokenStore.clear()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await api.login(email, password)
    tokenStore.set(result.token)
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(async () => {
    tokenStore.clear()
    setUser(null)
    await api.logout()
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, logout, homePath: user ? homePathFor(user.role) : '/login' }),
    [user, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function homePathFor(role) {
  return role === 'lecturer' ? '/lecturer' : '/student'
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
