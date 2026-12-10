import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  Home,
  Calculator,
  LayoutDashboard,
  Bot,
  Trophy,
  BookOpen,
  Globe,
  TreePine,
  LogOut,
  User,
  Menu,
  X,
  Sliders,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

const Navbar = () => {
  const location = useLocation()
  const { user, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/calculator', label: 'Calculator', icon: Calculator },
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/simulator', label: 'What-If', icon: Sliders },
    { path: '/offsets', label: 'Offsets', icon: TreePine },
    { path: '/ai-advisor', label: 'AI Advisor', icon: Bot },
    { path: '/challenges', label: 'Challenges', icon: Trophy },
    { path: '/learning', label: 'Learning', icon: BookOpen },
  ]

  const mobileExtraItems = [{ path: '/comparison', label: 'Comparison', icon: Globe }]

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-[#DFCBB3]/95 border-b border-[#C5AC8D]">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex justify-between items-center gap-2 h-14">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <motion.div
              whileHover={{ rotate: 360, scale: 1.08 }}
              transition={{ duration: 0.6 }}
              className="p-1.5 bg-[#2D6A4F] rounded-lg shadow-sm"
            >
              <Activity className="w-4 h-4 text-[#FAF4EC]" />
            </motion.div>
            <div className="leading-tight">
              <span className="text-base xl:text-lg font-bold text-[#2C1B10] tracking-tight whitespace-nowrap block">
                GreenPulse AI
              </span>
              <div className="text-[9px] text-[#2D6A4F] tracking-wider font-semibold hidden sm:block whitespace-nowrap">
                CARBON ANALYTICS
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
            {navItems.map(item => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              return (
                <Link key={item.path} to={item.path} className="shrink-0">
                  <motion.div
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    className={`px-1.5 xl:px-2.5 py-1.5 rounded-lg flex items-center gap-1 xl:gap-1.5 transition-all duration-200 ${
                      isActive
                        ? 'bg-[#2D6A4F]/15 text-[#1B4332] border border-[#2D6A4F]/35 font-semibold'
                        : 'text-[#5F4533] hover:text-[#2C1B10] hover:bg-[#EADBC8]/80 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs xl:text-[13px] font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </motion.div>
                </Link>
              )
            })}
          </div>

          {/* Desktop User Menu */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <div
                  title={user.name}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F6EDE0] rounded-lg border border-[#CDB69A] shadow-sm max-w-[125px] xl:max-w-[160px]"
                >
                  <User className="w-3.5 h-3.5 text-[#8B4F24] shrink-0" />
                  <span className="text-xs font-medium text-[#2C1B10] truncate">
                    {user.name}
                  </span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={logout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-1.5 text-[#5F4533] hover:text-[#B91C1C] hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </motion.button>
              </>
            ) : (
              <Link to="/login">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-primary text-xs px-4 py-1.5"
                >
                  Sign In
                </motion.button>
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-2 shrink-0">
            {user && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F6EDE0] rounded-lg border border-[#CDB69A] max-w-[125px]">
                <User className="w-3.5 h-3.5 text-[#8B4F24] shrink-0" />
                <span className="text-xs font-medium text-[#2C1B10] truncate">{user.name}</span>
              </div>
            )}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
              className="p-1.5 text-[#2C1B10] hover:bg-[#EADBC8] rounded-lg transition-all cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-[#C5AC8D] bg-[#DFCBB3]/95 backdrop-blur-xl"
          >
            <div className="px-4 py-4 space-y-2">
              {[...navItems, ...mobileExtraItems].map(item => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}>
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                        isActive
                          ? 'bg-[#2D6A4F]/15 text-[#1B4332] border border-[#2D6A4F]/35 font-semibold'
                          : 'text-[#5F4533] hover:text-[#2C1B10] hover:bg-[#EADBC8]/80'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </motion.div>
                  </Link>
                )
              })}

              {/* Mobile User Actions */}
              <div className="pt-4 border-t border-[#C5AC8D] space-y-2">
                {user ? (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      logout()
                      setMobileMenuOpen(false)
                    }}
                    className="w-full flex items-center space-x-3 px-4 py-3 text-[#B91C1C] hover:bg-red-50 rounded-lg transition-all"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Logout</span>
                  </motion.button>
                ) : (
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="w-full btn-primary text-center py-3 rounded-lg"
                    >
                      Sign In
                    </motion.div>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

export default Navbar
