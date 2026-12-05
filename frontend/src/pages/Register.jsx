import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Mail,
  Lock,
  User,
  Leaf,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const Register = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true })
    }
  }, [user, navigate])

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(email, password, name)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not create account. Please try again.')
    } finally {
      setSubmitting(false)
    }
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
          <h1 className="text-3xl font-extrabold text-[#2C1B10] tracking-tight">
            Create Your Account
          </h1>
          <p className="text-sm text-[#5F4533] mt-1.5">
            Join GreenPulse AI to track savings, EcoSnaps &amp; your 100-day plant reward
          </p>
        </div>

        {/* Auth Card */}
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

          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
            >
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F] transition-colors"
                placeholder="Your name"
                required
                minLength={2}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
              <input
                id="register-email"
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
            <label
              htmlFor="register-password"
              className="block text-xs font-bold uppercase text-[#5F4533] mb-1.5"
            >
              Password (min 6 chars)
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5F4533]" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-[#FAF4EC] border border-[#CDB69A] rounded-xl pl-10 pr-11 py-3 text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F] transition-colors"
                placeholder="Create a strong password"
                required
                minLength={6}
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
            <span>{submitting ? 'Creating Account...' : 'Create Account & Start'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </motion.button>

          <div className="pt-2 border-t border-[#DFCBB3] flex items-center justify-between text-xs text-[#5F4533]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Salted PBKDF2 Auth
            </span>
            <Link to="/login" className="text-[#2D6A4F] hover:underline font-bold">
              Already have an account? Sign in →
            </Link>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default Register
