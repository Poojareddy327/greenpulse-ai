import { motion } from 'framer-motion'
import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'
import {
  TrendingUp,
  TrendingDown,
  Zap,
  Globe,
  Activity,
  Trophy,
  Sliders,
  IndianRupee,
  ArrowRight,
  Target,
} from 'lucide-react'

const STAT_ICON_COLORS = {
  primary: 'text-[#8B4F24]',
  secondary: 'text-[#2D6A4F]',
  accent: 'text-[#B45309]',
}

const COMMUNITY_MONTHLY_PROGRESS = [
  { month: 'Jan', yourCo2: 260, communityAvg: 245 },
  { month: 'Feb', yourCo2: 240, communityAvg: 235 },
  { month: 'Mar', yourCo2: 222, communityAvg: 226 },
  { month: 'Apr', yourCo2: 205, communityAvg: 215 },
  { month: 'May', yourCo2: 192, communityAvg: 206 },
]

const CATEGORY_BREAKDOWN = [
  { name: 'Transportation', value: 35, color: '#2D6A4F' },
  { name: 'Electricity', value: 28, color: '#8B4F24' },
  { name: 'Food & Diet', value: 20, color: '#C27D52' },
  { name: 'Waste', value: 12, color: '#52796F' },
  { name: 'Other', value: 5, color: '#6B7280' },
]

const REGIONAL_BENCHMARKS = [
  { region: 'India Avg', monthlyKg: 165 },
  { region: 'Global Target', monthlyKg: 170 },
  { region: 'Asia Avg', monthlyKg: 380 },
  { region: 'Europe Avg', monthlyKg: 540 },
  { region: 'US Avg', monthlyKg: 1250 },
]

const BASE_LEADERBOARD = [
  { name: 'EcoMaster2024', score: 2850, reduction: 45, badge: '👑' },
  { name: 'GreenNinja', score: 2420, reduction: 42, badge: '🥈' },
  { name: 'ClimateHero', score: 1980, reduction: 38, badge: '🥉' },
  { name: 'ZeroWasteKing', score: 1520, reduction: 34, badge: '⭐' },
]

const ANALYTICS_TABS = [
  { id: 'overview', label: 'Emission Breakdown' },
  { id: 'regional', label: 'Country Benchmarks' },
  { id: 'leaderboard', label: 'Eco Leaderboard' },
]

const AnalyticsSection = ({ liveSummary = {}, greenPoints = 550 }) => {
  const [activeTab, setActiveTab] = useState('overview')
  const [communityCarbonSaved, setCommunityCarbonSaved] = useState(234567)

  useEffect(() => {
    const interval = setInterval(() => {
      setCommunityCarbonSaved(prev => prev + Math.floor(Math.random() * 15))
    }, 3500)
    return () => clearInterval(interval)
  }, [])

  const monthlyCarbon = Number(liveSummary.carbon) || 180
  const ecoScore = Number(liveSummary.score) || 88
  const streakDays = Number(liveSummary.streakDays) || 14
  const planSavingsInr = Number(liveSummary.planSavingsInr) || 0

  const indiaAvgKg = 180
  const vsIndiaPct = Math.round(((indiaAvgKg - monthlyCarbon) / indiaAvgKg) * 100)
  const vsIndiaValue =
    vsIndiaPct >= 0 ? `${vsIndiaPct}% Lower` : `${Math.abs(vsIndiaPct)}% Higher`
  const treesNeeded = Math.max(1, Math.round((monthlyCarbon * 12) / 21.7))

  const trajectoryData = useMemo(
    () => [
      ...COMMUNITY_MONTHLY_PROGRESS,
      { month: 'Current', yourCo2: monthlyCarbon, communityAvg: 196 },
    ],
    [monthlyCarbon]
  )

  const benchmarkChartData = useMemo(
    () => [{ region: 'Your Footprint', monthlyKg: monthlyCarbon }, ...REGIONAL_BENCHMARKS],
    [monthlyCarbon]
  )

  const leaderboardEntries = useMemo(() => {
    const combined = [
      ...BASE_LEADERBOARD,
      {
        name: 'You (Active Profile)',
        score: greenPoints,
        reduction: Math.max(5, Math.min(60, Math.round(ecoScore * 0.45))),
        badge: '🌿',
        isCurrentUser: true,
      },
    ]
    return combined
      .sort((a, b) => b.score - a.score)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
  }, [greenPoints, ecoScore])

  const tangibleEquivalents = [
    {
      label: 'Yearly Trees Needed to Offset',
      value: `${Math.max(1, Math.round((monthlyCarbon * 12) / 21.7))} trees`,
      icon: '🌳',
      note: 'At ~21.7 kg CO₂/tree/year',
    },
    {
      label: 'Annual Savings Plan',
      value: planSavingsInr > 0 ? `₹${planSavingsInr.toLocaleString('en-IN')}` : 'Not set yet',
      icon: '⚡',
      note: planSavingsInr > 0 ? 'Synced from What-If Simulator' : 'Try What-If Simulator',
    },
    {
      label: 'Monthly Water Tracked',
      value: `${(Number(liveSummary.water) || 2800).toLocaleString()} L`,
      icon: '💧',
      note: 'Personal shower & household estimate',
    },
    {
      label: 'Active EcoSnap Streak',
      value: `${streakDays} / 100 days`,
      icon: '🔥',
      note: 'Toward free live indoor plant reward',
    },
  ]

  return (
    <section id="analytics" className="space-y-6">
      {/* Crisp Section Subheader */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#2C1B10] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#2D6A4F]" />
            <span>Impact Analytics &amp; Benchmarks</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#5F4533] mt-0.5">
            Compare your footprint against India &amp; global averages, emission drivers, and community rank.
          </p>
        </div>

        <Link
          to="/simulator"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold shadow-sm transition self-start sm:self-auto shrink-0"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Open What-If Simulator</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </motion.div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <EndUserStatCard
          icon={TrendingDown}
          label="vs India Average"
          value={vsIndiaValue}
          change={`India avg ~${indiaAvgKg} kg/mo`}
          color="secondary"
        />
        <EndUserStatCard
          icon={IndianRupee}
          label="Yearly Savings Plan"
          value={planSavingsInr > 0 ? `₹${planSavingsInr.toLocaleString('en-IN')}` : '₹0'}
          change={planSavingsInr > 0 ? 'Synced from What-If' : 'Try What-If Simulator'}
          color="primary"
        />
        <EndUserStatCard
          icon={Target}
          label="Trees to Offset / Yr"
          value={`${treesNeeded} trees`}
          change={`To balance ${monthlyCarbon * 12} kg/yr`}
          color="secondary"
        />
        <EndUserStatCard
          icon={Zap}
          label="Community CO₂ Cut"
          value={`${Math.floor(communityCarbonSaved / 1000)}K kg`}
          change="Saved together live"
          color="accent"
          live
        />
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {ANALYTICS_TABS.map(tab => (
          <motion.button
            key={tab.id}
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#2D6A4F] text-[#FAF4EC] shadow-sm'
                : 'bg-[#EFE2D1] text-[#5F4533] border border-[#CDB69A] hover:bg-[#DFCBB3] hover:text-[#2C1B10]'
            }`}
          >
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Emission Breakdown Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h3 className="text-xl font-bold text-[#2C1B10] mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#2D6A4F]" />
              Your Footprint vs Community Average (kg CO₂/month)
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trajectoryData}>
                <defs>
                  <linearGradient id="analyticsUserFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="analyticsCommunityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B4F24" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#8B4F24" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DFCBB3" />
                <XAxis dataKey="month" stroke="#5F4533" />
                <YAxis stroke="#5F4533" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FAF4EC',
                    border: '1px solid #2D6A4F',
                    borderRadius: '10px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="yourCo2"
                  name="Your CO₂ (kg)"
                  stroke="#2D6A4F"
                  fillOpacity={1}
                  fill="url(#analyticsUserFill)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="communityAvg"
                  name="Community Avg (kg)"
                  stroke="#8B4F24"
                  fillOpacity={1}
                  fill="url(#analyticsCommunityFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6"
            >
              <h3 className="text-xl font-bold text-[#2C1B10] mb-6">
                Where Everyday Emissions Come From
              </h3>
              <ResponsiveContainer width="100%" height={290}>
                <PieChart>
                  <Pie
                    data={CATEGORY_BREAKDOWN}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={95}
                    dataKey="value"
                  >
                    {CATEGORY_BREAKDOWN.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FAF4EC',
                      border: '1px solid #2D6A4F',
                      borderRadius: '10px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6"
            >
              <h3 className="text-xl font-bold text-[#2C1B10] mb-6">Real-World Equivalents</h3>
              <div className="space-y-3.5">
                {tangibleEquivalents.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-4 bg-[#EFE2D1] rounded-xl border border-[#DFCBB3]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{item.icon}</span>
                      <div>
                        <div className="text-xs font-medium text-[#5F4533]">{item.label}</div>
                        <div className="text-lg font-bold text-[#2C1B10]">{item.value}</div>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-[#2E5A36] text-right max-w-[140px]">
                      {item.note}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Benchmarks Tab */}
      {activeTab === 'regional' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <h3 className="text-xl font-bold text-[#2C1B10] mb-6 flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#2D6A4F]" />
            Monthly CO₂ Benchmark Comparison (kg/month)
          </h3>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={benchmarkChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DFCBB3" />
              <XAxis dataKey="region" stroke="#5F4533" />
              <YAxis stroke="#5F4533" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FAF4EC',
                  border: '1px solid #2D6A4F',
                  borderRadius: '10px',
                }}
              />
              <Bar dataKey="monthlyKg" name="Monthly CO₂ (kg)" fill="#2D6A4F" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Community Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6">
          <h3 className="text-xl font-bold text-[#2C1B10] mb-6 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#B45309]" />
            Community Eco Leaderboard
          </h3>
          <div className="space-y-3">
            {leaderboardEntries.map(entry => (
              <motion.div
                key={entry.name}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: entry.rank * 0.05 }}
                whileHover={{ scale: 1.01, x: 6 }}
                className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                  entry.isCurrentUser
                    ? 'bg-[#DCEAD9] border-[#2D6A4F] shadow-sm'
                    : 'bg-[#EFE2D1] border-[#DFCBB3] hover:bg-[#DFCBB3]'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="text-2xl font-bold text-[#8B4F24] w-10">#{entry.rank}</div>
                  <div className="text-3xl">{entry.badge}</div>
                  <div>
                    <div className="font-bold text-[#2C1B10]">{entry.name}</div>
                    <div className="text-xs text-[#5F4533]">
                      {entry.reduction}% carbon reduction
                    </div>
                  </div>
                </div>
                <div className="text-xl font-bold text-[#B45309]">
                  {entry.score.toLocaleString()} pts
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </section>
  )
}

const EndUserStatCard = ({ icon: Icon, label, value, change, color, live }) => (
  <motion.div
    whileHover={{ scale: 1.02, y: -3 }}
    className="glass-card p-5 relative overflow-hidden"
  >
    {live && (
      <div className="absolute top-3 right-3">
        <span className="flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
        </span>
      </div>
    )}
    <Icon className={`w-6 h-6 mb-3 ${STAT_ICON_COLORS[color] || 'text-[#2D6A4F]'}`} />
    <div className="text-2xl font-bold text-[#2C1B10] mb-0.5">{value}</div>
    <div className="text-xs font-medium text-[#5F4533] mb-1.5">{label}</div>
    <div className="text-xs text-[#2E5A36] font-semibold">{change}</div>
  </motion.div>
)

export default AnalyticsSection
