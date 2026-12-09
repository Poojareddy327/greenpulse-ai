import { createContext, useContext, useState, useEffect } from 'react'
import {
  clearUserStorageCaches,
  getApiBase,
  syncUserStateFromServer,
} from '../utils/api'

export const AuthContext = createContext()

const USER_STORAGE_KEY = 'user'
const TOKEN_STORAGE_KEY = 'gpa_auth_token'
const LOCAL_ACCOUNTS_KEY = 'gpa_local_accounts'

const hashLocalPassword = password => {
  let hash = 0
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i)
    hash |= 0
  }
  return `lh_${hash}`
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedUser = localStorage.getItem(USER_STORAGE_KEY)
        const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)

        if (storedUser && storedToken) {
          const parsed = JSON.parse(storedUser)
          if (parsed && parsed.email) {
            setUser(parsed)

            // Verify token cleanly against backend if reachable
            try {
              const resp = await fetch(`${getApiBase()}/api/auth/me`, {
                headers: { Authorization: `Bearer ${storedToken}` },
              })
              if (resp.status === 401) {
                setUser(null)
                localStorage.removeItem(USER_STORAGE_KEY)
                localStorage.removeItem(TOKEN_STORAGE_KEY)
                clearUserStorageCaches()
              } else if (resp.ok) {
                const ct = resp.headers.get('content-type') || ''
                if (ct.includes('application/json')) {
                  const data = await resp.json()
                  if (data.user) {
                    setUser(data.user)
                    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
                    await syncUserStateFromServer()
                  }
                }
              }
            } catch {
              // Keep verified stored session if backend is temporarily offline
            }
          }
        }
      } catch {
        localStorage.removeItem(USER_STORAGE_KEY)
        localStorage.removeItem(TOKEN_STORAGE_KEY)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  const login = async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase()
    if (!cleanEmail || !password) {
      throw new Error('Please enter both email and password.')
    }

    try {
      const resp = await fetch(`${getApiBase()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      })

      const ct = resp.headers.get('content-type') || ''
      if (!ct.includes('application/json')) {
        throw new TypeError('Backend returned non-JSON response')
      }

      const data = await resp.json().catch(() => ({}))
      if (!resp.ok || !data.user) {
        throw new Error(data.detail || 'Invalid email or password.')
      }

      clearUserStorageCaches()
      setUser(data.user)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
      if (data.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      }
      await syncUserStateFromServer()
      return data.user
    } catch (err) {
      // Only fall back to local registered accounts if backend server is unreachable
      if (err instanceof TypeError) {
        const rawAccounts = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
        const accounts = rawAccounts ? JSON.parse(rawAccounts) : []
        const match = accounts.find(
          acc => acc.email === cleanEmail && acc.passwordHash === hashLocalPassword(password)
        )
        if (!match) {
          throw new Error(
            'Unable to reach server or account not found locally. Please create an account or check server.'
          )
        }
        const localUser = { id: match.id, name: match.name, email: match.email }
        setUser(localUser)
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(localUser))
        localStorage.setItem(TOKEN_STORAGE_KEY, `local_${match.id}`)
        return localUser
      }
      throw err
    }
  }

  const register = async (email, password, name) => {
    const cleanEmail = (email || '').trim().toLowerCase()
    const cleanName = (name || '').trim()
    if (cleanName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters).')
    }
    if (!cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address.')
    }
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.')
    }

    try {
      const resp = await fetch(`${getApiBase()}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, name: cleanName }),
      })

      const ct = resp.headers.get('content-type') || ''
      if (!ct.includes('application/json')) {
        throw new TypeError('Backend returned non-JSON response')
      }

      const data = await resp.json().catch(() => ({}))
      if (!resp.ok || !data.user) {
        throw new Error(data.detail || 'Registration failed.')
      }

      clearUserStorageCaches()
      setUser(data.user)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
      if (data.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      }
      await syncUserStateFromServer()
      return data.user
    } catch (err) {
      if (err instanceof TypeError) {
        const rawAccounts = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
        const accounts = rawAccounts ? JSON.parse(rawAccounts) : []
        if (accounts.some(acc => acc.email === cleanEmail)) {
          throw new Error('An account with this email already exists.')
        }
        const newAccount = {
          id: String(Date.now()),
          name: cleanName,
          email: cleanEmail,
          passwordHash: hashLocalPassword(password),
        }
        localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]))
        const localUser = { id: newAccount.id, name: newAccount.name, email: newAccount.email }
        setUser(localUser)
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(localUser))
        localStorage.setItem(TOKEN_STORAGE_KEY, `local_${newAccount.id}`)
        return localUser
      }
      throw err
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(USER_STORAGE_KEY)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    clearUserStorageCaches()
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
