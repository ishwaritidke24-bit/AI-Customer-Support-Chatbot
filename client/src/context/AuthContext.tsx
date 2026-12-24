import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ApiClientError,
  authApi,
  setApiToken,
  setUnauthorizedHandler,
  type UserProfile,
} from '../lib/api'

const TOKEN_STORAGE_KEY = 'kairo_auth_token'

interface AuthContextValue {
  user: UserProfile | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  authError: string | null
  clearAuthError: () => void
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      const saved = window.localStorage.getItem(TOKEN_STORAGE_KEY)
      if (saved) setApiToken(saved)
      return saved
    } catch {
      return null
    }
  })
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(token))
  const [authError, setAuthError] = useState<string | null>(null)

  const clearSession = useCallback((message?: string) => {
    setApiToken(null)
    setToken(null)
    setUser(null)
    setIsLoading(false)
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // Ignore storage failures
    }
    if (message) {
      setAuthError(message)
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession('Your session expired. Please sign in again.')
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  useEffect(() => {
    if (!token || user) {
      return
    }

    let cancelled = false

    authApi
      .me()
      .then((res) => {
        if (!cancelled) {
          setUser(res.user)
          setAuthError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg =
            err instanceof ApiClientError && err.statusCode === 401
              ? 'Your session expired. Please sign in again.'
              : undefined
          clearSession(msg)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, user, clearSession])

  const persistSession = useCallback((nextToken: string, nextUser: UserProfile) => {
    setApiToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)
    setAuthError(null)
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
    } catch {
      // Ignore storage failures
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthError(null)
      const res = await authApi.login({ email, password })
      persistSession(res.token, res.user)
    },
    [persistSession]
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null)
      const res = await authApi.register({ name, email, password })
      persistSession(res.token, res.user)
    },
    [persistSession]
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const clearAuthError = useCallback(() => setAuthError(null), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      authError,
      clearAuthError,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, authError, clearAuthError, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
