import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { syncWhatIfToServer } from '../utils/api'
import {
  Sparkles,
  Zap,
  Bike,
  PlugZap,
  Sun,
  TreePine,
  IndianRupee,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Sliders,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { Link } from 'react-router-dom'

const WHATIF_STORAGE_KEY = 'gpa_whatif_plan'
const CALC_STORAGE_KEY = 'gpa_calculator_summary'

const DEFAULT_CONFIG = {
  ac24: true,
  commuteDays: 2,
  standbyLeds: true,
  solarKw: 0,
}

const readSavedBaseline = () => {
  try {
    const raw = localStorage.getItem(CALC_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        score: Number(parsed.score) || 68,
        carbon: Number(parsed.carbon) || 240,
        electricity: Number(parsed.electricity) || 300,
        billAmountInr: Number(parsed.billAmountInr) || 2400,
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    score: 68,
    carbon: 240,
    electricity: 300,
    billAmountInr: 2400,
  }
}

const readSavedConfig = () => {
  try {
    const raw = localStorage.getItem(WHATIF_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        config: {
          ac24: Boolean(parsed.ac24),
          commuteDays: Math.min(5, Math.max(0, Number(parsed.commuteDays) || 0)),
          standbyLeds: Boolean(parsed.standbyLeds),
          solarKw: Math.min(3, Math.max(0, Number(parsed.solarKw) || 0)),
        },
        appliedAt: parsed.appliedAt || null,
      }
    }
  } catch {
    // ignore storage errors
  }
  return { config: DEFAULT_CONFIG, appliedAt: null }
}

const WhatIfSimulator = ({ onPlanApplied }) => {
  const [baseline, setBaseline] = useState(readSavedBaseline)
  const initialSaved = useMemo(() => readSavedConfig(), [])
  const [config, setConfig] = useState(initialSaved.config)
  const [appliedAt, setAppliedAt] = useState(initialSaved.appliedAt)
  const [justApplied, setJustApplied] = useState(false)

  useEffect(() => {
    setBaseline(readSavedBaseline())
  }, [])

  const simulation = useMemo(() => {
    const acMoneyYr = config.ac24 ? 9600 : 0
    const acCo2Yr = config.ac24 ? 780 : 0
    const acScore = config.ac24 ? 8 : 0

    const commuteMoneyYr = config.commuteDays * 3600
    const commuteCo2Yr = config.commuteDays * 240
    const commuteScore = Math.min(12, Math.round(config.commuteDays * 2.5))

    const standbyMoneyYr = config.standbyLeds ? 4200 : 0
    const standbyCo2Yr = config.standbyLeds ? 320 : 0
    const standbyScore = config.standbyLeds ? 5 : 0

    const solarMoneyYr = config.solarKw * 10800
    const solarCo2Yr = config.solarKw * 1080
    const solarScore = config.solarKw * 5

    const yearlySavingsInr = acMoneyYr + commuteMoneyYr + standbyMoneyYr + solarMoneyYr
    const monthlySavingsInr = Math.round(yearlySavingsInr / 12)
    const yearlyCo2CutKg = acCo2Yr + commuteCo2Yr + standbyCo2Yr + solarCo2Yr
    const monthlyCo2CutKg = Math.round(yearlyCo2CutKg / 12)
    const treesEquivalent = Math.round(yearlyCo2CutKg / 21.7)

    const scoreBoost = acScore + commuteScore + standbyScore + solarScore
    const baseScore = baseline.score
    const projectedScore = Math.min(100, baseScore + scoreBoost)

    const currentAnnualCo2 = Math.max(yearlyCo2CutKg + 400, baseline.carbon * 12)
    const plannedAnnualCo2 = Math.max(120, currentAnnualCo2 - yearlyCo2CutKg)

    const activeActions = []
    if (config.ac24) activeActions.push('AC at 24°C + Fan')
    if (config.commuteDays > 0) activeActions.push(`${config.commuteDays}d/wk Metro/Cycle`)
    if (config.standbyLeds) activeActions.push('Standby Off + LEDs')
    if (config.solarKw > 0) activeActions.push(`${config.solarKw} kW Rooftop Solar`)

    return {
      yearlySavingsInr,
      monthlySavingsInr,
      yearlyCo2CutKg,
      monthlyCo2CutKg,
      treesEquivalent,
      scoreBoost,
      baseScore,
      projectedScore,
      currentAnnualCo2,
      plannedAnnualCo2,
      activeActions,
    }
  }, [config, baseline])

  const chartData = useMemo(
    () => [
      {
        name: 'Current Path',
        co2: simulation.currentAnnualCo2,
        fill: '#C27D52',
      },
      {
        name: 'With What-If Plan',
        co2: simulation.plannedAnnualCo2,
        fill: '#2D6A4F',
      },
    ],
    [simulation]
  )

  const handleApplyPreset = preset => {
    setJustApplied(false)
    if (preset === 'starter') {
      setConfig({ ac24: true, commuteDays: 2, standbyLeds: true, solarKw: 0 })
    } else if (preset === 'urban') {
      setConfig({ ac24: true, commuteDays: 4, standbyLeds: true, solarKw: 1 })
    } else if (preset === 'netzero') {
      setConfig({ ac24: true, commuteDays: 5, standbyLeds: true, solarKw: 3 })
    } else {
      setConfig({ ac24: false, commuteDays: 0, standbyLeds: false, solarKw: 0 })
    }
  }

  const handleApplyPlan = () => {
    const timestamp = new Date().toISOString()
    const payload = {
      ...config,
      yearlySavingsInr: simulation.yearlySavingsInr,
      monthlySavingsInr: simulation.monthlySavingsInr,
      yearlyCo2CutKg: simulation.yearlyCo2CutKg,
      treesEquivalent: simulation.treesEquivalent,
      projectedScore: simulation.projectedScore,
      scoreBoost: simulation.scoreBoost,
      activeActions: simulation.activeActions,
      appliedAt: timestamp,
    }

    try {
      localStorage.setItem(WHATIF_STORAGE_KEY, JSON.stringify(payload))
      const updatedCalc = {
        ...baseline,
        score: simulation.projectedScore,
        carbon: Math.max(20, Math.round(simulation.plannedAnnualCo2 / 12)),
        appliedPlanSavingsInr: simulation.yearlySavingsInr,
        updatedAt: timestamp,
      }
      localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(updatedCalc))
    } catch {
      // ignore storage errors
    }

    setAppliedAt(timestamp)
    setJustApplied(true)
    syncWhatIfToServer(payload)
    if (onPlanApplied) {
      onPlanApplied(payload)
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6 sm:p-8 mb-8 border border-[#CDB69A]"
      aria-label="What-If Savings and Carbon Simulator"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCEAD9] text-[#2E5A36] border border-[#AFC8AA] text-xs font-bold mb-2">
            <Sliders className="w-3.5 h-3.5" />
            INTERACTIVE WHAT-IF SIMULATOR
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1B10]">
            What-If Money &amp; Carbon Simulator
          </h2>
          <p className="text-sm text-[#5F4533] mt-1">
            Toggle everyday eco-habits below to preview your 12-month rupee savings, CO₂ cut, and
            tree equivalents live.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleApplyPreset('starter')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] transition cursor-pointer"
          >
            ⚡ Quick Start
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset('urban')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] transition cursor-pointer"
          >
            🚇 Urban Saver
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset('netzero')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#DCEAD9] hover:bg-[#CBE0C7] text-[#2E5A36] border border-[#AFC8AA] transition cursor-pointer"
          >
            ☀️ Net-Zero Pro
          </button>
          <button
            type="button"
            onClick={() => handleApplyPreset('reset')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F6EDE0] hover:bg-[#EFE2D1] text-[#5F4533] border border-[#CDB69A] transition cursor-pointer inline-flex items-center gap-1"
            title="Reset toggles"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Interactive Layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: 4 Toggles & Sliders */}
        <div className="lg:col-span-6 space-y-4">
          {/* 1. AC 24°C + Fan Toggle */}
          <button
            type="button"
            onClick={() => {
              setJustApplied(false)
              setConfig(prev => ({ ...prev, ac24: !prev.ac24 }))
            }}
            className={`w-full text-left p-4 rounded-xl border transition cursor-pointer flex items-center justify-between gap-4 ${
              config.ac24
                ? 'bg-[#DCEAD9]/70 border-[#2D6A4F] shadow-sm'
                : 'bg-[#EFE2D1]/70 border-[#CDB69A] hover:border-[#9E8264]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  config.ac24 ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'bg-[#DFCBB3] text-[#5F4533]'
                }`}
              >
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-[#2C1B10] flex items-center gap-2">
                  <span>❄️ AC at 24°C + Ceiling Fan</span>
                </div>
                <p className="text-xs text-[#5F4533] mt-0.5">
                  Avoids continuous compressor overload; saves ~₹800/mo &amp; 65 kg CO₂/mo
                </p>
              </div>
            </div>
            <div
              className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                config.ac24 ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[#FAF4EC] shadow transition-transform ${
                  config.ac24 ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* 2. Commute Metro/Cycle Days Slider */}
          <div className="p-4 rounded-xl bg-[#EFE2D1]/70 border border-[#CDB69A]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#DFCBB3] text-[#2D6A4F]">
                  <Bike className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#2C1B10]">🚲 Metro / Cycling Commute</div>
                  <div className="text-xs text-[#5F4533]">Swap solo petrol rides each week</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#2D6A4F] text-[#FAF4EC] text-xs font-bold">
                {config.commuteDays} {config.commuteDays === 1 ? 'day' : 'days'}/wk
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              step="1"
              value={config.commuteDays}
              onChange={e => {
                setJustApplied(false)
                setConfig(prev => ({ ...prev, commuteDays: Number(e.target.value) }))
              }}
              aria-label="Metro or cycling days per week"
              className="w-full accent-[#2D6A4F] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-medium text-[#5F4533] mt-1">
              <span>0 days</span>
              <span>Saves ₹{(config.commuteDays * 3600).toLocaleString('en-IN')}/yr</span>
              <span>5 days</span>
            </div>
          </div>

          {/* 3. Kill Standby Power + LEDs Toggle */}
          <button
            type="button"
            onClick={() => {
              setJustApplied(false)
              setConfig(prev => ({ ...prev, standbyLeds: !prev.standbyLeds }))
            }}
            className={`w-full text-left p-4 rounded-xl border transition cursor-pointer flex items-center justify-between gap-4 ${
              config.standbyLeds
                ? 'bg-[#DCEAD9]/70 border-[#2D6A4F] shadow-sm'
                : 'bg-[#EFE2D1]/70 border-[#CDB69A] hover:border-[#9E8264]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  config.standbyLeds ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'bg-[#DFCBB3] text-[#5F4533]'
                }`}
              >
                <PlugZap className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-[#2C1B10]">🔌 Kill Standby Power + LED Bulbs</div>
                <p className="text-xs text-[#5F4533] mt-0.5">
                  Switch off phantom TV/charger strips &amp; swap old bulbs; saves ₹4,200/yr
                </p>
              </div>
            </div>
            <div
              className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                config.standbyLeds ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[#FAF4EC] shadow transition-transform ${
                  config.standbyLeds ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* 4. Rooftop Solar Slider */}
          <div className="p-4 rounded-xl bg-[#EFE2D1]/70 border border-[#CDB69A]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#DFCBB3] text-[#B45309]">
                  <Sun className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#2C1B10]">☀️ Rooftop Solar Capacity</div>
                  <div className="text-xs text-[#5F4533]">
                    Grid offset with net-metering &amp; PM Surya Ghar
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#B45309] text-[#FAF4EC] text-xs font-bold">
                {config.solarKw} kW
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="3"
              step="1"
              value={config.solarKw}
              onChange={e => {
                setJustApplied(false)
                setConfig(prev => ({ ...prev, solarKw: Number(e.target.value) }))
              }}
              aria-label="Rooftop solar capacity in kW"
              className="w-full accent-[#2D6A4F] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-medium text-[#5F4533] mt-1">
              <span>0 kW</span>
              <span>Saves ₹{(config.solarKw * 10800).toLocaleString('en-IN')}/yr</span>
              <span>3 kW</span>
            </div>
          </div>
        </div>

        {/* Right: Live Animated Results + Chart + Apply Action */}
        <div className="lg:col-span-6 space-y-4">
          {/* 3 Hero Output Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2E5A36] uppercase">
                <IndianRupee className="w-3.5 h-3.5" />
                Yearly Savings
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#2C1B10] mt-1">
                ₹{simulation.yearlySavingsInr.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-[#2E5A36] font-semibold mt-0.5">
                ₹{simulation.monthlySavingsInr.toLocaleString('en-IN')} / month
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#EFE2D1] border border-[#CDB69A]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#5F4533] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#2D6A4F]" />
                CO₂ Avoided
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#2C1B10] mt-1">
                {simulation.yearlyCo2CutKg.toLocaleString('en-IN')} kg
              </div>
              <div className="text-xs text-[#5F4533] font-semibold mt-0.5">
                {simulation.monthlyCo2CutKg} kg / month
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D6A4F] uppercase">
                <TreePine className="w-3.5 h-3.5" />
                Trees Equal
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#2D6A4F] mt-1">
                🌳 {simulation.treesEquivalent}
              </div>
              <div className="text-xs text-[#5F4533] font-semibold mt-0.5">Trees planted / yr</div>
            </div>
          </div>

          {/* EcoScore Preview + Comparison BarChart */}
          <div className="p-4 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-bold text-[#5F4533] uppercase">
                  Projected EcoScore Impact
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-sm font-semibold text-[#5F4533]">
                    {simulation.baseScore}/100
                  </span>
                  <span className="text-[#2D6A4F] font-bold">→</span>
                  <span className="text-2xl font-extrabold text-[#2D6A4F]">
                    {simulation.projectedScore}/100
                  </span>
                  {simulation.scoreBoost > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#DCEAD9] text-[#2E5A36] text-xs font-bold">
                      +{simulation.scoreBoost} pts
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <div className="text-[11px] text-[#5F4533]">Annual CO₂ Comparison</div>
                <div className="text-xs font-bold text-[#2D6A4F]">
                  {Math.round(
                    (simulation.yearlyCo2CutKg / Math.max(1, simulation.currentAnnualCo2)) * 100
                  )}
                  % Reduction
                </div>
              </div>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DFCBB3" />
                  <XAxis type="number" stroke="#5F4533" fontSize={11} unit=" kg" />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#2C1B10"
                    fontSize={12}
                    width={118}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FAF4EC',
                      border: '1px solid #2D6A4F',
                      borderRadius: '10px',
                    }}
                    formatter={val => [
                      `${Number(val).toLocaleString('en-IN')} kg CO₂/yr`,
                      'Annual',
                    ]}
                  />
                  <Bar dataKey="co2" radius={[0, 8, 8, 0]} barSize={26}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Apply Plan CTA + Advisor Link */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleApplyPlan}
              className="flex-1 py-3 px-5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {justApplied ? 'Applied to EcoScore & Advisor!' : 'Apply Plan to My EcoScore'}
            </motion.button>

            <Link
              to="/ai-advisor"
              className="py-3 px-4 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] font-semibold text-sm transition flex items-center justify-center gap-1.5"
            >
              <span>Ask EcoAdvisor</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {(justApplied || appliedAt) && (
            <div className="p-3 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA] text-xs text-[#2E5A36] font-medium flex items-center justify-between gap-2">
              <span>
                ✅ Plan synced! Projected EcoScore <strong>{simulation.projectedScore}/100</strong>{' '}
                &amp; <strong>₹{simulation.yearlySavingsInr.toLocaleString('en-IN')}/yr</strong>{' '}
                target saved for Dashboard &amp; EcoAdvisor.
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  )
}

export default WhatIfSimulator
