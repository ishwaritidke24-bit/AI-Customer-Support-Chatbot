import { useState } from 'react'
import { Lock, LogIn, UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ApiClientError } from '../../lib/api'

export function AuthPanel() {
  const { login, register, authError, clearAuthError } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setLocalError(null)
    clearAuthError()

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
      } else {
        await register(name.trim(), email.trim(), password)
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setLocalError(err.message)
      } else {
        setLocalError('Authentication failed. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const displayedError = localError || authError

  return (
    <div className="p-4 sm:p-8 flex flex-col items-center justify-center min-h-[420px] bg-[#0E0E12] text-[#F4F3EF]">
      <div className="w-full max-w-md rounded-xl border border-[#24242A] bg-[#141418] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24242A] pb-4">
          <div className="flex items-center gap-2 text-sm uppercase tracking-[0.1em] text-[#D4D4D8] font-semibold whitespace-nowrap">
            <Lock className="h-4 w-4 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
            <span>Support Chat</span>
          </div>
          <div className="flex rounded-md border border-[#27272E] p-0.5 text-[13px] shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setLocalError(null)
              }}
              className={`rounded px-3.5 py-1 uppercase whitespace-nowrap cursor-pointer ${
                mode === 'login' ? 'bg-[#F4F3EF] text-[#09090B] font-semibold' : 'text-[#A1A1AA]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setLocalError(null)
              }}
              className={`rounded px-3.5 py-1 uppercase whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#F4F3EF] text-[#09090B] font-semibold'
                  : 'text-[#A1A1AA]'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        <p className="mt-4 text-[15px] text-[#D4D4D8] leading-relaxed">
          {mode === 'login'
            ? 'Sign in to ask questions, view your past chats, and track support requests.'
            : 'Create an account to start chatting with our support assistant.'}
        </p>

        {displayedError && (
          <div
            role="alert"
            className="mt-4 border border-[#FF4D1C] bg-[#FF4D1C]/10 px-4 py-3 text-sm text-[#FF4D1C]"
          >
            {displayedError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-sm font-medium text-[#D4D4D8] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-base text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-[#D4D4D8] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-base text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-[#D4D4D8] mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-base text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F4F3EF] px-5 py-3 text-[15px] font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? 'Signing In...' : 'Sign In to Chat'}</span>
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
