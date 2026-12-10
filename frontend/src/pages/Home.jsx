import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  ArrowRight,
  Calculator,
  Bot,
  Camera,
  LayoutDashboard,
  BookOpen,
  Globe,
  TreePine,
  Mic,
} from 'lucide-react'
import DailyVoiceTip from '../components/DailyVoiceTip'

const PREVIEW_MODES = {
  calculator: {
    eyebrow: 'MONTHLY SNAPSHOT',
    rows: [
      { label: 'Home Electricity (240 kWh)', value: '120.0 kg CO₂' },
      { label: 'Weekly Commute & Transit', value: '64.0 kg CO₂' },
      { label: 'Food & Water Habits', value: '51.0 kg CO₂' },
      { label: 'Potential Savings (24°C AC)', value: '~₹800 / mo' },
    ],
    netLabel: 'Monthly Footprint',
    netValue: '235.0 kg CO₂',
    netColor: 'text-[#2D6A4F]',
    ctaLabel: 'Open Calculator',
    ctaPath: '/calculator',
  },
  ecosnap: {
    eyebrow: 'ECOSNAP DAILY STREAK',
    rows: [
      { label: 'Active Streak', value: '14 Days 🔥' },
      { label: 'Daily EcoSnap Proof', value: '+50 EcoPoints' },
      { label: 'Streak Freezes', value: '1 Available' },
      { label: 'Next Milestone (30 Days)', value: 'Silver Guardian' },
    ],
    netLabel: '100-Day Grand Reward',
    netValue: 'Live Indoor Plant',
    netColor: 'text-[#2D6A4F]',
    ctaLabel: 'Log Today’s Snap',
    ctaPath: '/challenges',
  },
  advisor: {
    eyebrow: 'VOICE AI ECOADVISOR',
    rows: [
      { label: 'Languages', value: 'EN • తెలుగు • Telugish' },
      { label: 'Voice Input (STT)', value: 'Gemini Audio' },
      { label: 'Voice Output (TTS)', value: 'Murf AI Audio' },
      { label: 'Advice Focus', value: 'Bills, Fuel & Solar' },
    ],
    netLabel: 'Estimated Bill Cut',
    netValue: '₹800–₹1,200 / mo',
    netColor: 'text-[#8B4F24]',
    ctaLabel: 'Talk to EcoAdvisor',
    ctaPath: '/ai-advisor',
  },
}

const FEATURES = [
  {
    icon: Calculator,
    title: 'Calculator & Bill Scanner',
    description: 'Scan electricity bills for kWh & CO₂ tips.',
    path: '/calculator',
    badge: 'AI Scan',
    iconBg: 'bg-[#8B4F24]',
  },
  {
    icon: Camera,
    title: 'EcoSnap & GreenSquads',
    description: 'Verify green habits for 100-day plant rewards.',
    path: '/challenges',
    badge: 'Vision AI',
    iconBg: 'bg-[#2D6A4F]',
  },
  {
    icon: LayoutDashboard,
    title: 'Eco Dashboard & Analytics',
    description: 'Track CO₂, bills, goals & benchmarks.',
    path: '/dashboard',
    badge: 'Insights',
    iconBg: 'bg-[#2D6A4F]',
  },
  {
    icon: BarChart3,
    title: 'What-If Savings Simulator',
    description: 'Preview AC, metro, solar & waste ₹ cuts.',
    path: '/simulator',
    badge: 'Savings',
    iconBg: 'bg-[#5C4433]',
  },
  {
    icon: TreePine,
    title: 'Carbon Offsets',
    description: 'Support Indian projects or redeem EcoPoints.',
    path: '/offsets',
    badge: 'Net Zero',
    iconBg: 'bg-[#2D6A4F]',
  },
  {
    icon: Bot,
    title: 'AI EcoAdvisor (Voice)',
    description: 'Voice & chat eco-help in EN, TE & Telugish.',
    path: '/ai-advisor',
    badge: 'Voice AI',
    iconBg: 'bg-[#6F3D19]',
  },
  {
    icon: BookOpen,
    title: 'Eco Learning Hub',
    description: 'Quick sustainability guides & mini quizzes.',
    path: '/learning',
    badge: 'Guides',
    iconBg: 'bg-[#2D6A4F]',
  },
  {
    icon: Globe,
    title: 'Global Comparison',
    description: 'Compare your CO₂ against India & global targets.',
    path: '/comparison',
    badge: 'Compare',
    iconBg: 'bg-[#7C441E]',
  },
]

const Home = () => {
  const [previewTab, setPreviewTab] = useState('calculator')
  const activePreview = PREVIEW_MODES[previewTab]

  return (
    <div className="relative overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-7 pb-6 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Hero Left */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 text-center lg:text-left"
          >
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#2D6A4F] mb-2">
              EVERYDAY SUSTAINABILITY TRACKER
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold mb-3 leading-[1.12] tracking-tight text-[#2C1B10]">
              Measure every choice. <span className="text-[#2D6A4F]">Cut bills &amp; CO₂.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#5F4533] mb-5 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              Track power, commute, and water habits, snap daily eco-proof, and get voice advice
              in <strong className="text-[#2C1B10]">English, Telugu, or Telugish</strong>.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start items-center mb-4">
              <Link
                to="/ai-advisor"
                className="inline-flex items-center justify-center gap-2 text-sm px-5 py-2.5 w-full sm:w-auto rounded-xl font-semibold bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] shadow-md transition-all"
              >
                <Mic className="w-4 h-4" />
                Talk to AI EcoAdvisor
              </Link>

              <Link
                to="/calculator"
                className="btn-secondary inline-flex items-center justify-center gap-2 text-sm px-5 py-2.5 w-full sm:w-auto"
              >
                Calculate Footprint
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex flex-wrap justify-center lg:justify-start gap-2 text-[11px] font-semibold text-[#5F4533]">
              <span className="px-2.5 py-1 rounded-full bg-[#EFE2D1] border border-[#CDB69A]">
                ⚡ Bill OCR
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#DCEAD9] text-[#1B4332] border border-[#AFC8AA]">
                📸 100-Day Live Plant
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#EFE2D1] border border-[#CDB69A]">
                🎙️ EN • TE • Telugish
              </span>
            </div>
          </motion.div>

          {/* Hero Right: Compact Interactive Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-6 space-y-2.5"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F4533]">
                Live Preview
              </span>
              <div className="inline-flex rounded-lg bg-[#DFCBB3] p-1 border border-[#C5AC8D]">
                {[
                  { id: 'calculator', label: 'Impact Math' },
                  { id: 'ecosnap', label: 'EcoSnap' },
                  { id: 'advisor', label: 'Voice AI' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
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

            <div className="bg-[#F6EDE0] border border-[#CDB69A] rounded-2xl p-5 shadow-[0_10px_28px_-10px_rgba(44,27,16,0.12)]">
              <div className="space-y-2.5">
                {activePreview.rows.map(row => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-1.5 border-b border-[#E3D1BA] text-xs sm:text-sm"
                  >
                    <span className="text-[#5F4533]">{row.label}</span>
                    <span className="font-semibold text-[#2C1B10] tabular-nums">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 pt-3 border-t border-dashed border-[#BFA483] flex items-center justify-between gap-4">
                <span className="text-sm font-bold text-[#2C1B10]">{activePreview.netLabel}</span>
                <span className={`text-sm font-bold tabular-nums ${activePreview.netColor}`}>
                  {activePreview.netValue}
                </span>
              </div>

              <div className="mt-3 pt-2 flex items-center justify-between gap-3">
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#2D6A4F]">
                  {activePreview.eyebrow}
                </span>
                <Link
                  to={activePreview.ctaPath}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B4F24] hover:underline shrink-0"
                >
                  {activePreview.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Compact 1-Tap Daily Voice Eco-Tip */}
      <section className="relative px-4 sm:px-6 lg:px-8 pb-2 z-10">
        <div className="max-w-7xl mx-auto">
          <DailyVoiceTip compact />
        </div>
      </section>

      {/* Compact Tools Grid */}
      <section className="relative pt-4 pb-8 px-4 sm:px-6 lg:px-8 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#2C1B10]">Explore Tools</h2>
            <span className="text-xs text-[#5F4533]">Click any tool to open</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon
              return (
                <Link key={feature.path} to={feature.path} className="block group">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="glass-card p-4 h-full flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-9 h-9 rounded-lg ${feature.iconBg} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                      >
                        <Icon className="w-4 h-4 text-[#FAF4EC]" />
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE2D1] text-[#5F4533] border border-[#CDB69A]">
                        {feature.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#2C1B10] group-hover:text-[#8B4F24] transition-colors flex items-center justify-between gap-1">
                        <span>{feature.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#8B4F24] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </h3>
                      <p className="text-xs text-[#5F4533] mt-1 leading-snug">
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
