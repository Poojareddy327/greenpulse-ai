import { motion } from 'framer-motion'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  TrendingDown,
  Droplets,
  Zap,
  Award,
  Target,
  Calendar,
  Plus,
  Flame,
  ArrowRight,
  Share2,
  Download,
  CheckCircle2,
  Trash2,
  Receipt,
  Users,
  X,
  LayoutDashboard,
  Activity,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import AnalyticsSection from '../components/AnalyticsSection'
import DailyVoiceTip from '../components/DailyVoiceTip'
import EcoWrappedModal from '../components/EcoWrappedModal'
import { exportToCSV, exportToJSON } from '../utils/exportData'
import { syncGoalsToServer } from '../utils/api'
import { formatCo2ComparisonLine, getMilestoneProgress } from '../utils/impactTranslator'

const GOALS_STORAGE_KEY = 'gpa_dashboard_goals'

const DEFAULT_GOALS = [
  { id: 1, title: 'Reduce monthly carbon by 20%', current: 18, target: 20, completed: false },
  {
    id: 2,
    title: 'Cut ₹800 from AC electricity bill',
    current: 650,
    target: 800,
    completed: false,
  },
  { id: 3, title: 'Complete 30 EcoSnap streak days', current: 14, target: 30, completed: false },
]

const readInitialSummary = () => {
  try {
    const rawCalc = localStorage.getItem('gpa_calculator_summary')
    const rawPlan = localStorage.getItem('gpa_whatif_plan')
    const rawStreak = localStorage.getItem('gpa_streak_count')
    const rawSquad = localStorage.getItem('gpa_squad_name')
    const calc = rawCalc ? JSON.parse(rawCalc) : {}
    const plan = rawPlan ? JSON.parse(rawPlan) : null
    return {
      carbon: Number(calc.carbon) || 180,
      water: Number(calc.water) || 2800,
      electricity: Number(calc.electricity) || 0,
      billAmountInr: Number(calc.billAmountInr) || 0,
      previousBillAmountInr: Number(calc.previousBillAmountInr) || 0,
      previousElectricity: Number(calc.previousElectricity) || 0,
      score: plan?.projectedScore || Number(calc.score) || 88,
      planSavingsInr: plan?.yearlySavingsInr || calc.appliedPlanSavingsInr || 0,
      streakDays: rawStreak !== null ? Number(JSON.parse(rawStreak)) || 14 : 14,
      squadName: rawSquad || 'Campus GreenSquad',
    }
  } catch {
    return {
      carbon: 180,
      water: 2800,
      electricity: 0,
      billAmountInr: 0,
      previousBillAmountInr: 0,
      previousElectricity: 0,
      score: 88,
      planSavingsInr: 0,
      streakDays: 14,
      squadName: 'Campus GreenSquad',
    }
  }
}

const readSavedGoals = () => {
  try {
    const raw = localStorage.getItem(GOALS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GOALS
}

const getRatingLabel = score => {
  if (score >= 85) return 'Eco Champion'
  if (score >= 70) return 'Good'
  if (score >= 50) return 'Improving'
  return 'Starter'
}

const DASHBOARD_VIEWS = [
  { id: 'personal', label: 'My Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Impact Analytics', icon: Activity },
]

const Dashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const activeView = tabParam === 'analytics' ? 'analytics' : 'personal'
  const [liveSummary] = useState(readInitialSummary)
  const [goals, setGoals] = useState(readSavedGoals)
  const [showAddGoal, setShowAddGoal] = useState(false)
  const [newGoalTitle, setNewGoalTitle] = useState('')
  const [newGoalTarget, setNewGoalTarget] = useState('100')
  const [showWrapped, setShowWrapped] = useState(false)
  const [exportNotice, setExportNotice] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals))
    } catch {
      // ignore storage errors
    }
  }, [goals])

  const updateAndSyncGoals = updater => {
    setGoals(prev => {
      const next = updater(prev)
      syncGoalsToServer(next)
      return next
    })
  }

  const handleAddGoal = e => {
    e.preventDefault()
    const cleanTitle = newGoalTitle.trim()
    const parsedTarget = Math.max(1, Number(newGoalTarget) || 100)
    if (!cleanTitle) return

    updateAndSyncGoals(prev => [
      {
        id: Date.now(),
        title: cleanTitle,
        current: 0,
        target: parsedTarget,
        completed: false,
      },
      ...prev,
    ])
    setNewGoalTitle('')
    setNewGoalTarget('100')
    setShowAddGoal(false)
  }

  const handleToggleGoalComplete = id => {
    updateAndSyncGoals(prev =>
      prev.map(goal => {
        if (goal.id !== id) return goal
        const nextCompleted = !goal.completed
        return {
          ...goal,
          completed: nextCompleted,
          current: nextCompleted ? goal.target : Math.round(goal.target * 0.5),
        }
      })
    )
  }

  const handleIncrementGoal = id => {
    updateAndSyncGoals(prev =>
      prev.map(goal => {
        if (goal.id !== id) return goal
        const step = Math.max(1, Math.round(goal.target * 0.2))
        const nextCurrent = Math.min(goal.target, goal.current + step)
        return {
          ...goal,
          current: nextCurrent,
          completed: nextCurrent >= goal.target,
        }
      })
    )
  }

  const handleDeleteGoal = id => {
    updateAndSyncGoals(prev => prev.filter(goal => goal.id !== id))
  }

  const monthlyData = useMemo(
    () => [
      { month: 'Jan', carbon: 320, water: 4200, score: 65 },
      { month: 'Feb', carbon: 280, water: 3900, score: 72 },
      { month: 'Mar', carbon: 250, water: 3600, score: 78 },
      { month: 'Apr', carbon: 220, water: 3300, score: 82 },
      { month: 'May', carbon: 200, water: 3000, score: 85 },
      {
        month: 'Current',
        carbon: liveSummary.carbon,
        water: liveSummary.water,
        score: liveSummary.score,
      },
    ],
    [liveSummary]
  )

  const categoryData = [
    { category: 'Transport', value: 35 },
    { category: 'Energy', value: 28 },
    { category: 'Water', value: 18 },
    { category: 'Diet', value: 12 },
    { category: 'Waste', value: 7 },
  ]

  const completedGoalsCount = goals.filter(g => g.completed || g.current >= g.target).length
  const greenPoints = 550 + liveSummary.streakDays * 50 + completedGoalsCount * 100

  const badges = [
    { name: 'Eco Starter', icon: '🌱', unlocked: true },
    { name: 'Water Saver', icon: '💧', unlocked: true },
    { name: 'Green Warrior', icon: '⚔️', unlocked: liveSummary.streakDays >= 7 },
    {
      name: 'Carbon Cutter',
      icon: '✂️',
      unlocked: liveSummary.score >= 80 || liveSummary.planSavingsInr > 0,
    },
    { name: 'Planet Hero', icon: '🦸', unlocked: liveSummary.streakDays >= 30 },
  ]

  const recentActivities = useMemo(() => {
    const items = []
    if (liveSummary.planSavingsInr > 0) {
      items.push({
        action: `Applied What-If Plan (₹${liveSummary.planSavingsInr.toLocaleString('en-IN')}/yr savings target)`,
        points: '+150',
        time: 'Synced live',
        icon: '🎛️',
      })
    }
    if (liveSummary.billAmountInr > 0) {
      items.push({
        action: `Scanned Current Bill (₹${liveSummary.billAmountInr.toLocaleString('en-IN')} / ${liveSummary.electricity} kWh)`,
        points: '+75',
        time: 'Calculator sync',
        icon: '🧾',
      })
    }
    items.push(
      {
        action: `Maintained ${liveSummary.streakDays}-Day EcoSnap Streak (${liveSummary.squadName})`,
        points: '+50',
        time: 'Active streak',
        icon: '🔥',
      },
      {
        action: 'Completed carbon footprint checkup',
        points: '+50',
        time: 'Recent',
        icon: '📊',
      }
    )
    return items.slice(0, 4)
  }, [liveSummary])

  const plantStreakPct = Math.min(100, Math.round((liveSummary.streakDays / 100) * 100))
  const milestoneState = useMemo(
    () => getMilestoneProgress(liveSummary.streakDays),
    [liveSummary.streakDays]
  )
  const billDeltaInr =
    liveSummary.previousBillAmountInr > 0 && liveSummary.billAmountInr > 0
      ? liveSummary.previousBillAmountInr - liveSummary.billAmountInr
      : null
  const billDeltaKwh =
    liveSummary.previousElectricity > 0 && liveSummary.electricity > 0
      ? liveSummary.previousElectricity - liveSummary.electricity
      : null

  const handleExportCSV = () => {
    exportToCSV(monthlyData, 'greenpulse-monthly-impact.csv')
    setExportNotice('Exported CSV report!')
    setTimeout(() => setExportNotice(''), 2500)
  }

  const handleExportJSON = () => {
    exportToJSON(
      {
        summary: liveSummary,
        greenPoints,
        goals,
        monthlyTrends: monthlyData,
      },
      'greenpulse-impact-report.json'
    )
    setExportNotice('Exported JSON report!')
    setTimeout(() => setExportNotice(''), 2500)
  }

  const handleViewChange = viewId => {
    setSearchParams(viewId === 'personal' ? {} : { tab: viewId })
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Compact Header + Export / Share Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-[#2C1B10] mb-1">
              Your <span className="text-[#2D6A4F]">Eco Dashboard</span>
            </h1>
            <p className="text-sm text-[#5F4533]">
              Track your monthly footprint, streaks, bills, and detailed analytics at a glance
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {exportNotice && (
              <span className="px-3 py-1.5 rounded-lg bg-[#DCEAD9] text-[#2E5A36] text-xs font-bold border border-[#AFC8AA]">
                ✅ {exportNotice}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportJSON}
              className="px-3.5 py-2 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => setShowWrapped(true)}
              className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Eco-Wrapped
            </button>
          </div>
        </motion.div>

        {/* Segmented Dashboard Tabs */}
        <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#EFE2D1] border border-[#CDB69A] mb-6">
          {DASHBOARD_VIEWS.map(view => {
            const ViewIcon = view.icon
            const isSelected = activeView === view.id
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => handleViewChange(view.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#2D6A4F] text-[#FAF4EC] shadow-sm'
                    : 'text-[#5F4533] hover:bg-[#DFCBB3]/70 hover:text-[#2C1B10]'
                }`}
              >
                <ViewIcon className="w-4 h-4" />
                <span>{view.label}</span>
              </button>
            )
          })}
        </div>

        {activeView === 'personal' && (
          <>
            {/* 1-Tap Daily Voice Eco-Tip */}
            <div className="mb-4">
              <DailyVoiceTip compact />
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <StatCard
            icon={TrendingDown}
            label="Carbon Footprint"
            value={`${liveSummary.carbon} kg`}
            change="-10% vs baseline"
            positive={true}
          />
          <StatCard
            icon={Droplets}
            label="Water Usage"
            value={`${liveSummary.water.toLocaleString()} L`}
            change="-7% monthly"
            positive={true}
          />
          <StatCard
            icon={Target}
            label="Sustainability Score"
            value={`${liveSummary.score}/100`}
            change={
              liveSummary.planSavingsInr
                ? `₹${liveSummary.planSavingsInr.toLocaleString('en-IN')}/yr`
                : '+3%'
            }
            positive={true}
          />
          <StatCard
            icon={Award}
            label="Green Points"
            value={greenPoints.toLocaleString()}
            change={`${liveSummary.streakDays}-day streak`}
            positive={true}
          />
        </div>

        {/* Relatable Local Impact Strip */}
        <div className="mb-5 px-4 py-2 rounded-xl bg-[#DCEAD9]/70 border border-[#AFC8AA] text-xs font-medium text-[#1B4332]">
          🛵 Monthly Footprint ({liveSummary.carbon} kg CO₂):{' '}
          {formatCo2ComparisonLine(liveSummary.carbon, 'footprint')}
        </div>

        {/* Live 100-Day Plant Streak & Scanned Bill Summary Strip */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="glass-card p-5 border border-[#CDB69A] flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B45309] uppercase">
                  <Flame className="w-4 h-4" />
                  100-Day Live Plant Reward
                </div>
                <div className="text-xl font-extrabold text-[#2C1B10] mt-1">
                  {liveSummary.streakDays} / 100 Days Completed
                </div>
                <div className="text-xs text-[#5F4533] mt-0.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>
                    Active Squad: <strong>{liveSummary.squadName}</strong>
                  </span>
                </div>
              </div>
              <Link
                to="/challenges"
                className="px-3 py-1.5 rounded-lg bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold transition shrink-0"
              >
                Log EcoSnap
              </Link>
            </div>
            <div>
              <div className="w-full h-2.5 rounded-full bg-[#DFCBB3] overflow-hidden">
                <div
                  className="h-full bg-[#2D6A4F] rounded-full transition-all duration-500"
                  style={{ width: `${plantStreakPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-medium text-[#5F4533] mt-1">
                <span>
                  {milestoneState.nextMilestone
                    ? `Next: Day ${milestoneState.nextMilestone.days} ${milestoneState.nextMilestone.icon} (${milestoneState.daysToNext}d left)`
                    : '100-Day Live Plant Unlocked! 🪴'}
                </span>
                <span>{plantStreakPct}% toward 100d</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-5 border border-[#CDB69A] flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D6A4F] uppercase">
                  <Receipt className="w-4 h-4" />
                  Electricity Bill &amp; Savings Sync
                </div>
                {liveSummary.billAmountInr > 0 ? (
                  <>
                    <div className="text-xl font-extrabold text-[#2C1B10] mt-1">
                      ₹{liveSummary.billAmountInr.toLocaleString('en-IN')} /{' '}
                      {liveSummary.electricity} kWh
                    </div>
                    <div className="text-xs text-[#2E5A36] font-medium mt-0.5">
                      Synced from Smart Bill Scanner
                      {liveSummary.planSavingsInr > 0
                        ? ` • Target Save: ₹${liveSummary.planSavingsInr.toLocaleString('en-IN')}/yr`
                        : ''}
                    </div>
                    {billDeltaInr !== null && (
                      <div
                        className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          billDeltaInr >= 0
                            ? 'bg-[#DCEAD9] text-[#1B4332] border border-[#AFC8AA]'
                            : 'bg-[#EFE2D1] text-[#8B4F24] border border-[#CDB69A]'
                        }`}
                      >
                        {billDeltaInr >= 0
                          ? `Saved ₹${billDeltaInr.toLocaleString('en-IN')}${billDeltaKwh > 0 ? ` (${billDeltaKwh} kWh)` : ''} vs last month`
                          : `+₹${Math.abs(billDeltaInr).toLocaleString('en-IN')} vs last month`}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-lg font-extrabold text-[#2C1B10] mt-1">
                      No Bill Scanned Yet
                    </div>
                    <div className="text-xs text-[#5F4533] mt-0.5">
                      Upload your monthly electricity bill on Calculator to auto-extract kWh &amp; ₹
                      savings.
                    </div>
                  </>
                )}
              </div>
              <Link
                to="/calculator"
                className="px-3 py-1.5 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] text-xs font-bold transition shrink-0"
              >
                {liveSummary.billAmountInr > 0 ? 'Rescan Bill' : 'Scan Bill'}
              </Link>
            </div>
            <div className="text-xs text-[#5F4533] bg-[#EFE2D1] px-3 py-2 rounded-lg flex items-center justify-between gap-2">
              <span>Want customized rupee cuts based on this bill?</span>
              <Link to="/ai-advisor" className="text-[#2D6A4F] font-bold hover:underline shrink-0">
                Ask EcoAdvisor →
              </Link>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {/* Trend Chart */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-5"
          >
            <h3 className="text-lg font-bold text-[#2C1B10] mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2D6A4F]" />
              Monthly Trends (Live Sync)
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={monthlyData}>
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
                <Line
                  type="monotone"
                  dataKey="carbon"
                  name="CO₂ (kg)"
                  stroke="#C27D52"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="EcoScore"
                  stroke="#2D6A4F"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Category Breakdown */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-5"
          >
            <h3 className="text-lg font-bold text-[#2C1B10] mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#2D6A4F]" />
              Impact by Category
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DFCBB3" />
                <XAxis dataKey="category" stroke="#5F4533" />
                <YAxis stroke="#5F4533" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FAF4EC',
                    border: '1px solid #2D6A4F',
                    borderRadius: '10px',
                  }}
                />
                <Bar dataKey="value" fill="#2D6A4F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Badges */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5 mb-6"
        >
          <h3 className="text-lg font-bold text-[#2C1B10] mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-[#2D6A4F]" />
            Your Achievements
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {badges.map((badge, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.03 }}
                className={`p-3.5 rounded-xl text-center border transition ${badge.unlocked
                  ? 'bg-[#DCEAD9] border-[#2D6A4F] text-[#2C1B10] shadow-sm'
                  : 'bg-[#EFE2D1] border-[#CDB69A] text-[#5F4533] opacity-55 grayscale'
                  }`}
              >
                <div className="text-3xl mb-1.5">{badge.icon}</div>
                <div className="text-sm font-bold">{badge.name}</div>
                <div className="text-[11px] font-medium text-[#2E5A36] mt-0.5">
                  {badge.unlocked ? 'Unlocked' : 'Locked'}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Goals & Activities Grid */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {/* Interactive Goals Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-[#2C1B10] flex items-center gap-2">
                <Target className="w-5 h-5 text-[#2D6A4F]" />
                Your Goals
              </h3>
              <button
                type="button"
                onClick={() => setShowAddGoal(prev => !prev)}
                aria-label="Add new eco goal"
                className="p-2 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2D6A4F] border border-[#CDB69A] transition-colors cursor-pointer"
              >
                {showAddGoal ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>

            {showAddGoal && (
              <form
                onSubmit={handleAddGoal}
                className="mb-4 p-3.5 rounded-xl bg-[#EFE2D1] border border-[#CDB69A] space-y-2.5"
              >
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={e => setNewGoalTitle(e.target.value)}
                  placeholder="e.g., Save ₹1,000 on electricity bill"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF4EC] border border-[#CDB69A] text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={newGoalTarget}
                    onChange={e => setNewGoalTarget(e.target.value)}
                    placeholder="Target"
                    className="w-28 px-3 py-2 rounded-lg bg-[#FAF4EC] border border-[#CDB69A] text-sm text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                  />
                  <button
                    type="submit"
                    className="flex-1 py-2 px-4 rounded-lg bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold transition cursor-pointer"
                  >
                    Save Goal
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {goals.map(goal => {
                const percentage = Math.min(
                  100,
                  Math.round((Number(goal.current) / Math.max(1, Number(goal.target))) * 100)
                )
                return (
                  <div
                    key={goal.id}
                    className="p-4 bg-[#EFE2D1] rounded-xl border border-[#DFCBB3]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`font-semibold text-sm ${goal.completed ? 'line-through text-[#5F4533]' : 'text-[#2C1B10]'
                          }`}
                      >
                        {goal.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[#2D6A4F] text-sm font-bold">{percentage}%</span>
                        <button
                          type="button"
                          onClick={() => handleIncrementGoal(goal.id)}
                          title="Add progress"
                          className="px-2 py-0.5 rounded bg-[#FAF4EC] hover:bg-[#DCEAD9] text-[11px] font-bold text-[#2D6A4F] border border-[#CDB69A] cursor-pointer"
                        >
                          +20%
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleGoalComplete(goal.id)}
                          title="Mark complete"
                          className={`p-1 rounded cursor-pointer ${goal.completed
                            ? 'text-[#2D6A4F]'
                            : 'text-[#5F4533] hover:text-[#2D6A4F]'
                            }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(goal.id)}
                          title="Remove goal"
                          className="p-1 rounded text-[#5F4533] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="w-full bg-[#DFCBB3] rounded-full h-2.5 overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className="bg-[#2D6A4F] h-2.5 rounded-full transition-all duration-500"
                      />
                    </div>
                    <div className="text-xs text-[#5F4533] mt-1">
                      {goal.current}/{goal.target}
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* Recent Activities */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-[#2C1B10] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#B45309]" />
                Recent Activity
              </h3>
            </div>
            <div className="space-y-3">
              {recentActivities.map((activity, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.08 }}
                  whileHover={{ scale: 1.01, x: 4 }}
                  className="flex items-center gap-3 p-3.5 bg-[#EFE2D1] rounded-xl border border-[#DFCBB3] transition-all"
                >
                  <div className="text-2xl">{activity.icon}</div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-[#2C1B10]">{activity.action}</div>
                    <div className="text-xs text-[#5F4533]">{activity.time}</div>
                  </div>
                  <div className="text-[#2D6A4F] font-bold text-sm">{activity.points}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-xl font-bold text-[#2C1B10] mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <Link to="/calculator">
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="p-4 bg-[#EFE2D1] hover:bg-[#DCEAD9]/70 rounded-xl text-center cursor-pointer border border-[#CDB69A] hover:border-[#2D6A4F] transition-all group"
              >
                <div className="text-3xl mb-2">📊</div>
                <div className="text-sm font-semibold text-[#2C1B10]">
                  Calculate &amp; Scan Bill
                </div>
                <ArrowRight className="w-4 h-4 mx-auto mt-2 text-[#2D6A4F] opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </Link>
            <Link to="/simulator">
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="p-4 bg-[#EFE2D1] hover:bg-[#DCEAD9]/70 rounded-xl text-center cursor-pointer border border-[#CDB69A] hover:border-[#2D6A4F] transition-all group"
              >
                <div className="text-3xl mb-2">🎛️</div>
                <div className="text-sm font-semibold text-[#2C1B10]">What-If Simulator</div>
                <ArrowRight className="w-4 h-4 mx-auto mt-2 text-[#2D6A4F] opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </Link>
            <Link to="/challenges">
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="p-4 bg-[#EFE2D1] hover:bg-[#DCEAD9]/70 rounded-xl text-center cursor-pointer border border-[#CDB69A] hover:border-[#2D6A4F] transition-all group"
              >
                <div className="text-3xl mb-2">📸</div>
                <div className="text-sm font-semibold text-[#2C1B10]">Log EcoSnap</div>
                <ArrowRight className="w-4 h-4 mx-auto mt-2 text-[#2D6A4F] opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </Link>
            <Link to="/ai-advisor">
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="p-4 bg-[#EFE2D1] hover:bg-[#DCEAD9]/70 rounded-xl text-center cursor-pointer border border-[#CDB69A] hover:border-[#2D6A4F] transition-all group"
              >
                <div className="text-3xl mb-2">🤖</div>
                <div className="text-sm font-semibold text-[#2C1B10]">Ask EcoAdvisor</div>
                <ArrowRight className="w-4 h-4 mx-auto mt-2 text-[#2D6A4F] opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </Link>
            <Link to="/learning">
              <motion.div
                whileHover={{ scale: 1.04, y: -4 }}
                className="p-4 bg-[#EFE2D1] hover:bg-[#DCEAD9]/70 rounded-xl text-center cursor-pointer border border-[#CDB69A] hover:border-[#2D6A4F] transition-all group"
              >
                <div className="text-3xl mb-2">📚</div>
                <div className="text-sm font-semibold text-[#2C1B10]">Learning Hub</div>
                <ArrowRight className="w-4 h-4 mx-auto mt-2 text-[#2D6A4F] opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </Link>
          </div>
        </motion.div>
          </>
        )}

        {/* Combined End-User Analytics */}
        {activeView === 'analytics' && (
          <AnalyticsSection liveSummary={liveSummary} greenPoints={greenPoints} />
        )}
      </div>

      {/* Shareable Eco-Wrapped Impact Card Modal */}
      <EcoWrappedModal
        isOpen={showWrapped}
        onClose={() => setShowWrapped(false)}
        score={liveSummary.score}
        rating={getRatingLabel(liveSummary.score)}
        carbon={liveSummary.carbon}
        water={liveSummary.water}
        streakDays={liveSummary.streakDays}
        ecoPoints={greenPoints}
        squadName={liveSummary.squadName}
        monthlySavingsInr={
          liveSummary.planSavingsInr > 0 ? Math.round(liveSummary.planSavingsInr / 12) : 650
        }
      />
    </div>
  )
}

const StatCard = ({ icon: Icon, label, value, change, positive }) => (
  <motion.div whileHover={{ scale: 1.02, y: -3 }} className="glass-card p-5">
    <div className="flex items-center justify-between mb-3">
      <Icon className="w-6 h-6 text-[#2D6A4F]" />
      <span
        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          positive ? 'bg-[#DCEAD9] text-[#2E5A36]' : 'bg-red-100 text-[#991B1B]'
        }`}
      >
        {change}
      </span>
    </div>
    <div className="text-2xl font-bold text-[#2C1B10] mb-0.5">{value}</div>
    <div className="text-xs font-medium text-[#5F4533]">{label}</div>
  </motion.div>
)

export default Dashboard
