import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail,
  Lock,
  Leaf,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getApiBase } from '../utils/api'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Forgot Password / Email OTP state
  const [mode, setMode] = useState('login') // 'login' | 'forgot'
  const [resetStep, setResetStep] = useState('request') // 'request' | 'verify'
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [devOtpHint, setDevOtpHint] = useState('')

  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo = location.state?.from?.pathname || '/'

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true })
    }
  }, [user, navigate, redirectTo])

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSendOtp = async e => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setDevOtpHint('')
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter your registered email address.')
      return
    }

    setSubmitting(true)
    try {
      const resp = await fetch(`${getApiBase()}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      })
      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        throw new Error(data.detail || 'Could not send reset OTP.')
      }
      setResetStep('verify')
      setSuccessMsg(data.message || `OTP sent to ${cleanEmail}.`)
      if (data.devOtp) {
        setDevOtpHint(data.devOtp)
      }
    } catch (err) {
      setError(err.message || 'Failed to request OTP. Make sure the backend server is running.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetPassword = async e => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    if (otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.')
      return
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const resp = await fetch(`${getApiBase()}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otpCode.trim(),
          newPassword,
        }),
      })
      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        throw new Error(data.detail || 'Invalid or expired OTP.')
      }

      setMode('login')
      setResetStep('request')
      setOtpCode('')
      setNewPassword('')
      setConfirmPassword('')
      setDevOtpHint('')
      setPassword('')
      setSuccessMsg(
        data.message || 'Password reset successfully! Sign in below with your new password.'
      )
    } catch (err) {
      setError(err.message || 'Password reset failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const openForgotMode = () => {
    setMode('forgot')
    setResetStep('request')
    setError('')
    setSuccessMsg('')
    setDevOtpHint('')
    setOtpCode('')
    setNewPassword('')
    setConfirmPassword('')
  }

  const backToLogin = () => {
    setMode('login')
    setResetStep('request')
    setError('')
    setSuccessMsg('')
    setDevOtpHint('')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#EADBC8]">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Brand Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center p-3.5 bg-[#2D6A4F] rounded-2xl shadow-md mb-4">
            <Leaf className="w-8 h-8 text-[#FAF4EC]" />
          </div>
          <h1 className="text-3xl font-extrabold text-[#2C1B10] tracking-tight">GreenPulse AI</h1>
          <p className="text-sm text-[#5F4533] mt-1.5">
            {mode === 'login'
              ? 'Sign in to access your Carbon Analytics, Bill Scanner & EcoAdvisor'
              : 'Reset your password via 6-digit email OTP verification'}
          </p>
        </div>

        {/* Auth Card */}
        {mode === 'login' ? (
          <form
            onSubmit={handleSubmit}
            className="glass-card p-7 sm:p-8 space-y-5 border border-[#C3A888] shadow-xl"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#2E5A36] text-xs font-medium flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2D6A4F]" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F] transition-colors"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase text-[#5F4533]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgotMode}
                  className="text-xs font-bold text-[#2D6A4F] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-11 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F] transition-colors"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5F4533] hover:text-[#2C1B10] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In to GreenPulse'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </motion.button>

            <div className="pt-2 border-t border-[#DFCBB3] flex items-center justify-between text-xs text-[#5F4533]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
                Authenticated Access Only
              </span>
              <Link to="/register" className="text-[#2D6A4F] hover:underline font-bold">
                Create an Account →
              </Link>
            </div>
          </form>
        ) : (
          <form
            onSubmit={resetStep === 'request' ? handleSendOtp : handleResetPassword}
            className="glass-card p-7 sm:p-8 space-y-5 border border-[#C3A888] shadow-xl"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={backToLogin}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5F4533] hover:text-[#2C1B10] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D6A4F] bg-[#DCEAD9] px-2.5 py-0.5 rounded-full">
                <KeyRound className="w-3 h-3" /> Email OTP Reset
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-medium flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#2E5A36] text-xs font-medium flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2D6A4F]" />
                <span>{successMsg}</span>
              </div>
            )}

            {devOtpHint && (
              <div className="p-3 rounded-xl bg-[#F3E5AB]/70 border border-[#C3A888] text-xs text-[#2C1B10] font-semibold text-center">
                Local Preview OTP:{' '}
                <span className="text-base tracking-widest font-extrabold">{devOtpHint}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
              >
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  disabled={resetStep === 'verify'}
                  className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F] disabled:opacity-70"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            {resetStep === 'verify' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="reset-otp"
                      className="block text-xs font-bold uppercase text-[#5F4533]"
                    >
                      6-Digit Email OTP
                    </label>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={submitting}
                      className="text-xs font-bold text-[#2D6A4F] hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  </div>
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl px-4 py-3 text-center text-lg font-extrabold tracking-[0.4em] text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                    placeholder="••••••"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-11 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                      placeholder="Minimum 6 characters"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(prev => !prev)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5F4533] hover:text-[#2C1B10] cursor-pointer"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
                    <input
                      id="reset-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                      placeholder="Re-enter new password"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <span>
                {submitting
                  ? resetStep === 'request'
                    ? 'Sending OTP...'
                    : 'Resetting Password...'
                  : resetStep === 'request'
                    ? 'Send 6-Digit OTP to Email'
                    : 'Verify OTP & Reset Password'}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </motion.button>
          </form>
        )}
      </motion.div>
    </div>
  )
}

export default Login
