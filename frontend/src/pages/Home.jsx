import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  TrendingDown,
  BarChart3,
  Zap,
  Users,
  ArrowRight,
  Calculator,
  Bot,
  Camera,
  LayoutDashboard,
  BookOpen,
  Globe,
  TreePine,
  Flame,
  Mic,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const Home = () => {
  const { user } = useAuth()
  const [previewTab, setPreviewTab] = useState('calculator')

  const previewModes = {
    calculator: {
      eyebrow: 'MONTHLY HOME & TRAVEL SNAPSHOT',
      rows: [
        { label: 'Home Electricity (240 kWh)', value: '120.0 kg CO₂' },
        { label: 'Weekly Commute & Transit', value: '64.0 kg CO₂' },
        { label: 'Food & Water Habits', value: '51.0 kg CO₂' },
        { label: 'Potential Monthly Savings (24°C AC)', value: 'about ₹800/mo' },
      ],
      netLabel: 'Monthly Footprint',
      netValue: '235.0 kg CO₂',
      netColor: 'text-[#2D6A4F]',
      noteTitle: 'Estimated breakdown',
      noteLines: [
        {
          heading: 'AC optimization:',
          text: 'raising AC from 18°C to 24°C with a ceiling fan cuts compressor duty cycle and saves ₹600–₹900/month.',
        },
        {
          heading: 'EcoScore rating:',
          text: '78 / 100 — Good. Replacing 2 car trips with metro cuts another ~45 kg CO₂ monthly.',
        },
      ],
      ctaLabel: 'Open Calculator',
      ctaPath: '/calculator',
    },
    ecosnap: {
      eyebrow: 'ECOSNAP DAILY STREAK LEDGER',
      rows: [
        { label: 'Active Streak', value: '14 Days 🔥' },
        { label: 'Daily EcoSnap Proof', value: '+50 EcoPoints' },
        { label: 'Available Streak Freezes', value: '1 Freeze' },
        { label: 'Next Milestone (30 Days)', value: 'Silver Guardian' },
      ],
      netLabel: '100-Day Grand Reward',
      netValue: 'Live Indoor Plant',
      netColor: 'text-[#2D6A4F]',
      noteTitle: 'Verified daily habit categories',
      noteLines: [
        {
          heading: 'Zero Single-Use Plastic:',
          text: 'reusable steel/copper bottles and tote bags save ~0.35 kg CO₂ per snap.',
        },
        {
          heading: 'Green Mobility & Energy:',
          text: 'cycling, metro passes, daylight work, and watering terrace plants count toward your 100-day tree.',
        },
      ],
      ctaLabel: 'Log Today’s Snap',
      ctaPath: '/challenges',
    },
    advisor: {
      eyebrow: 'VOICE-FIRST AI ECOADVISOR',
      rows: [
        { label: 'Supported Languages', value: 'EN • తెలుగు • Telugish' },
        { label: 'Voice Input (STT)', value: 'Gemini Multimodal' },
        { label: 'Natural Voice Output', value: 'Murf AI Audio' },
        { label: 'Response Style', value: 'Deep + Actionable' },
      ],
      netLabel: 'Estimated Bill Cut',
      netValue: 'Save ₹800–₹1,200/mo',
      netColor: 'text-[#8B4F24]',
      noteTitle: 'Ask naturally in your own words',
      noteLines: [
        {
          heading: 'Real physics & rupee math:',
          text: 'explains phantom standby loads, AC compressor cycles, fuel efficiency, and solar payback clearly.',
        },
        {
          heading: 'Telugish friendly:',
          text: 'ask “bro current bill ekkuva vastondi em cheyali” and hear practical guidance spoken back aloud.',
        },
      ],
      ctaLabel: 'Talk to EcoAdvisor',
      ctaPath: '/ai-advisor',
    },
  }

  const activePreview = previewModes[previewTab]

  const steps = [
    {
      step: '01',
      title: 'Measure Your Footprint',
      description:
        'Use lifestyle presets or sliders for travel, electricity, water, and diet to see your exact CO₂ and EcoScore.',
      icon: Calculator,
      accent: 'text-[#8B4F24] bg-[#EFE2D1] border-[#CDB69A]',
    },
    {
      step: '02',
      title: 'Build Daily EcoSnap Streaks',
      description:
        'Capture quick photo check-ins of real green habits—like cycling or saving power—toward the 100-day plant reward.',
      icon: Camera,
      accent: 'text-[#2D6A4F] bg-[#DCEAD9] border-[#AFC8AA]',
    },
    {
      step: '03',
      title: 'Get Voice & Chat Guidance',
      description:
        'Ask questions in English, Telugu, or Telugish and receive actionable money- and energy-saving advice aloud.',
      icon: Mic,
      accent: 'text-[#92400E] bg-[#F3E2C7] border-[#D7B98E]',
    },
  ]

  const features = [
    {
      icon: Calculator,
      title: 'Calculator & Current Bill Scanner',
      description:
        'Scan your monthly electricity bill photo for instant kWh auto-fill, rupee savings, and full CO₂ scoring.',
      path: '/calculator',
      badge: 'AI Bill Scan',
      iconBg: 'bg-[#8B4F24]',
    },
    {
      icon: Camera,
      title: 'EcoSnap Vision & GreenSquads',
      description:
        'Live AI camera detection for bottles, cycling, fans & plants—plus squad leaderboards and 100-day plant rewards.',
      path: '/challenges',
      badge: 'Live Vision',
      iconBg: 'bg-[#2D6A4F]',
    },
    {
      icon: Bot,
      title: 'AI EcoAdvisor (Chat & Voice)',
      description:
        'Context-aware advisor in English, Telugu & Telugish—available full screen or via the floating chat bubble.',
      path: '/ai-advisor',
      badge: 'Gemini + Murf',
      iconBg: 'bg-[#6F3D19]',
    },
    {
      icon: LayoutDashboard,
      title: 'Personal Impact Dashboard',
      description:
        'Track month-by-month CO₂ and water reductions, category breakdowns, and unlocked sustainability badges.',
      path: '/dashboard',
      badge: 'Progress',
      iconBg: 'bg-[#2D6A4F]',
    },
    {
      icon: BarChart3,
      title: 'Predictive Analytics',
      description:
        'Forecast your next 6 months of emissions using linear regression and explore platform-wide trends.',
      path: '/analytics',
      badge: 'ML Forecast',
      iconBg: 'bg-[#5C4433]',
    },
    {
      icon: BookOpen,
      title: 'Eco Learning Hub',
      description:
        'Read practical sustainability guides with 60-second summaries, checklists, bookmarks, and quick quizzes.',
      path: '/learning',
      badge: 'Guides & Quizzes',
      iconBg: 'bg-[#2D6A4F]',
    },
    {
      icon: Globe,
      title: 'Global Carbon Comparison',
      description:
        'Benchmark your footprint against India, EU, US, global averages, and the Paris Agreement target.',
      path: '/comparison',
      badge: 'Benchmarks',
      iconBg: 'bg-[#7C441E]',
    },
    {
      icon: TreePine,
      title: 'Verified Carbon Offsets',
      description:
        'Explore reforestation, wind, rural solar, and ocean cleanup initiatives to balance unavoidable emissions.',
      path: '/offsets',
      badge: 'Climate Action',
      iconBg: 'bg-[#2D6A4F]',
    },
  ]

  const stats = [
    { icon: Users, label: 'Community Trackers', value: '15.4K+', color: 'text-[#8B4F24]' },
    { icon: TrendingDown, label: 'CO₂ Saved Together', value: '234K+ kg', color: 'text-[#2D6A4F]' },
    { icon: Flame, label: 'Grand Streak Goal', value: '100 Days', color: 'text-[#B45309]' },
    { icon: Zap, label: 'Voice Languages', value: 'EN • TE • TG', color: 'text-[#2D6A4F]' },
  ]

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Hero Section (Warm Coffee Latte + Forest Green Editorial Layout) */}
      <section className="relative pt-12 pb-20 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Hero Left */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 pt-4 text-center lg:text-left"
          >
            <div className="text-xs font-bold tracking-[0.14em] uppercase text-[#2D6A4F] mb-4">
              VOICE-FIRST SUSTAINABILITY PLATFORM FOR EVERYDAY LIFE
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold mb-6 leading-[1.08] tracking-tight text-[#2C1B10]">
              Measure every choice.{' '}
              <span className="text-[#2D6A4F]">Why are bills still rising?</span>
            </h1>

            <p className="text-base sm:text-lg text-[#5F4533] mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              GreenPulse AI explains everyday carbon emissions, high electricity bills, and hidden
              energy waste in{' '}
              <strong className="text-[#2C1B10]">English, Telugu, or Telugish</strong>. Ask by
              voice, track daily EcoSnaps, and see the real math.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start items-center mb-6">
              <Link
                to="/ai-advisor"
                className="inline-flex items-center justify-center gap-2.5 text-sm sm:text-base px-6 py-3.5 w-full sm:w-auto rounded-xl font-semibold bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] shadow-md transition-all"
              >
                <Mic className="w-4 h-4" />
                Talk to AI EcoAdvisor
              </Link>

              <Link
                to="/calculator"
                className="btn-secondary inline-flex items-center justify-center gap-2 text-sm sm:text-base px-6 py-3.5 w-full sm:w-auto"
              >
                See your footprint breakdown
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <p className="text-xs text-[#6B503D] max-w-md mx-auto lg:mx-0 leading-relaxed">
              Practical eco-education &amp; personal habit tracking. Build a 100-day EcoSnap streak
              to earn a live indoor plant and GPS-certified tree.
            </p>
          </motion.div>

          {/* Hero Right: Warm Coffee Latte Statement Card + Bordered Notes */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="lg:col-span-6 space-y-4"
          >
            {/* Preview Switcher Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F4533]">
                Interactive Platform Preview
              </span>
              <div className="inline-flex rounded-lg bg-[#DFCBB3] p-1 border border-[#C5AC8D]">
                {[
                  { id: 'calculator', label: 'Impact Math' },
                  { id: 'ecosnap', label: 'EcoSnap Streak' },
                  { id: 'advisor', label: 'Voice AI' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                      previewTab === tab.id
                        ? 'bg-[#F6EDE0] text-[#2D6A4F] shadow-sm'
                        : 'text-[#5F4533] hover:text-[#2C1B10]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Warm Coffee Foam Statement Card */}
            <div className="bg-[#F6EDE0] border border-[#CDB69A] rounded-2xl p-6 sm:p-7 shadow-[0_12px_32px_-10px_rgba(44,27,16,0.12)]">
              <div className="space-y-3.5">
                {activePreview.rows.map(row => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-2 border-b border-[#E3D1BA] text-sm"
                  >
                    <span className="text-[#5F4533]">{row.label}</span>
                    <span className="font-semibold text-[#2C1B10] tabular-nums">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-dashed border-[#BFA483] flex items-center justify-between gap-4">
                <span className="text-base font-bold text-[#2C1B10]">{activePreview.netLabel}</span>
                <span className={`text-base font-bold tabular-nums ${activePreview.netColor}`}>
                  {activePreview.netValue}
                </span>
              </div>

              <div className="mt-4 pt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#6B503D]">{activePreview.noteTitle}</p>
                  <p className="text-[11px] font-bold tracking-wider uppercase text-[#2D6A4F]">
                    {activePreview.eyebrow}
                  </p>
                </div>
                <Link
                  to={activePreview.ctaPath}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B4F24] hover:underline shrink-0"
                >
                  {activePreview.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Bordered Notes Card */}
            <div className="bg-[#EFE2D1] border border-[#CDB69A] rounded-2xl p-5 space-y-2.5 text-xs sm:text-[13px] text-[#5F4533] leading-relaxed">
              {activePreview.noteLines.map(item => (
                <p key={item.heading}>
                  <strong className="text-[#2C1B10]">{item.heading}</strong> {item.text}
                </p>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative py-10 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  className="glass-card p-6 flex items-start gap-4"
                >
                  <div className={`p-3 rounded-xl border shrink-0 ${item.accent}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold tracking-wider uppercase text-[#6B503D] mb-1">
                      Step {item.step}
                    </div>
                    <h3 className="text-lg font-bold text-[#2C1B10] mb-1.5">{item.title}</h3>
                    <p className="text-sm text-[#5F4533] leading-relaxed">{item.description}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Complete Interactive Feature Grid */}
      <section className="relative py-16 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="text-xs font-bold tracking-[0.14em] uppercase text-[#2D6A4F] mb-2">
              COMPLETE PLATFORM SUITE
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold mb-3 tracking-tight text-[#2C1B10]">
              Everything You Need for Sustainable Living
            </h2>
            <p className="text-base text-[#5F4533] max-w-2xl mx-auto">
              Click any tool below to calculate your footprint, build EcoSnap streaks, or talk to
              the multilingual AI EcoAdvisor.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <Link key={feature.path} to={feature.path} className="block group">
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.04 }}
                    className="glass-card p-6 h-full flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div
                          className={`w-11 h-11 rounded-xl ${feature.iconBg} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                        >
                          <Icon className="w-5 h-5 text-[#FAF4EC]" />
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFE2D1] text-[#5F4533] border border-[#CDB69A]">
                          {feature.badge}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold mb-2 text-[#2C1B10] group-hover:text-[#8B4F24] transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-[#5F4533] leading-relaxed mb-4">
                        {feature.description}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B4F24] group-hover:translate-x-1 transition-transform">
                      Open Feature
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats + Bottom CTA Section */}
      <section className="relative py-10 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto space-y-10">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {stats.map((stat, index) => {
              const Icon = stat.icon
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="stat-card"
                >
                  <Icon className={`w-7 h-7 mx-auto mb-3 ${stat.color}`} />
                  <div className="text-2xl md:text-3xl font-bold text-[#2C1B10] mb-1">
                    {stat.value}
                  </div>
                  <div className="text-xs md:text-sm text-[#5F4533] font-medium">{stat.label}</div>
                </motion.div>
              )
            })}
          </div>

          {/* Final CTA Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-4xl mx-auto glass-card p-8 md:p-12 text-center"
          >
            <h2 className="text-2xl sm:text-4xl font-bold mb-4 tracking-tight text-[#2C1B10]">
              Start Your Sustainability Journey Today
            </h2>
            <p className="text-base sm:text-lg text-[#5F4533] mb-8 max-w-2xl mx-auto">
              Calculate your footprint in under a minute, log your first EcoSnap, and chat with our
              voice-enabled EcoAdvisor.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="btn-primary inline-flex items-center justify-center gap-2 text-base px-8"
              >
                {user ? (
                  <>
                    <LayoutDashboard className="w-5 h-5" />
                    Go to Dashboard
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    Get Started Free
                  </>
                )}
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/challenges"
                className="btn-secondary inline-flex items-center justify-center gap-2 text-base px-8"
              >
                <Flame className="w-5 h-5 text-[#B45309]" />
                Explore EcoSnap Streaks
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

export default Home
