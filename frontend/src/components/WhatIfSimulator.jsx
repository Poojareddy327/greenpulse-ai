import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  Zap,
  Bike,
  PlugZap,
  Sun,
  TreePine,
  IndianRupee,
  RotateCcw,
  Sliders,
  Fuel,
  Leaf,
  Lightbulb,
  Target,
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
import { formatCo2ComparisonLine, solveWhatIfSavingsTarget } from '../utils/impactTranslator'

const TARGET_SAVINGS_OPTIONS = [500, 1000, 2000, 3000]

const WHATIF_STORAGE_KEY = 'gpa_whatif_plan'
const CALC_STORAGE_KEY = 'gpa_calculator_summary'

const DEFAULT_CONFIG = {
  ac24: true,
  commuteDays: 2,
  standbyLeds: true,
  solarKw: 0,
  zeroWaste: false,
}

const PRESETS = [
  {
    id: 'starter',
    label: '⚡ Quick Start',
    config: { ac24: true, commuteDays: 2, standbyLeds: true, solarKw: 0, zeroWaste: false },
    activeClass: 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F]',
    idleClass: 'bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border-[#CDB69A]',
  },
  {
    id: 'urban',
    label: '🚇 Urban Saver',
    config: { ac24: true, commuteDays: 4, standbyLeds: true, solarKw: 1, zeroWaste: true },
    activeClass: 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F]',
    idleClass: 'bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border-[#CDB69A]',
  },
  {
    id: 'netzero',
    label: '☀️ Net-Zero Pro',
    config: { ac24: true, commuteDays: 5, standbyLeds: true, solarKw: 3, zeroWaste: true },
    activeClass: 'bg-[#1B4332] text-[#FAF4EC] border-[#1B4332]',
    idleClass: 'bg-[#DCEAD9] hover:bg-[#CBE0C7] text-[#2E5A36] border-[#AFC8AA]',
  },
]

const readSavedBaseline = () => {
  try {
    const raw = localStorage.getItem(CALC_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        rawScore: Number(parsed.rawScore ?? parsed.score) || 68,
        rawCarbon: Number(parsed.rawCarbon ?? parsed.carbon) || 240,
        electricity: Number(parsed.electricity) || 300,
        billAmountInr: Number(parsed.billAmountInr) || 2400,
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    rawScore: 68,
    rawCarbon: 240,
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
        ac24: Boolean(parsed.ac24),
        commuteDays: Math.min(5, Math.max(0, Number(parsed.commuteDays) || 0)),
        standbyLeds: Boolean(parsed.standbyLeds),
        solarKw: Math.min(3, Math.max(0, Number(parsed.solarKw) || 0)),
        zeroWaste: Boolean(parsed.zeroWaste),
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CONFIG
}

const isSameConfig = (a, b) =>
  a.ac24 === b.ac24 &&
  a.commuteDays === b.commuteDays &&
  a.standbyLeds === b.standbyLeds &&
  a.solarKw === b.solarKw &&
  Boolean(a.zeroWaste) === Boolean(b.zeroWaste)

const WhatIfSimulator = ({ showHeader = true }) => {
  const [baseline, setBaseline] = useState(readSavedBaseline)
  const [config, setConfig] = useState(() => readSavedConfig())
  const [horizonYears, setHorizonYears] = useState(1)
  const [activeTarget, setActiveTarget] = useState(null)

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

    const wasteMoneyYr = config.zeroWaste ? 5400 : 0
    const wasteCo2Yr = config.zeroWaste ? 420 : 0
    const wasteScore = config.zeroWaste ? 5 : 0

    const electricityMoneyYr = acMoneyYr + standbyMoneyYr + solarMoneyYr
    const fuelMoneyYr = commuteMoneyYr
    const yearlySavingsInr = electricityMoneyYr + fuelMoneyYr + wasteMoneyYr
    const monthlySavingsInr = Math.round(yearlySavingsInr / 12)
    const monthlyElectricityCutInr = Math.round(electricityMoneyYr / 12)
    const monthlyFuelCutInr = Math.round(fuelMoneyYr / 12)

    const currentMonthlyBillInr = baseline.billAmountInr
    const projectedMonthlyBillInr = Math.max(0, currentMonthlyBillInr - monthlyElectricityCutInr)

    const yearlyCo2CutKg = acCo2Yr + commuteCo2Yr + standbyCo2Yr + solarCo2Yr + wasteCo2Yr
    const monthlyCo2CutKg = Math.round(yearlyCo2CutKg / 12)
    const treesEquivalent = Math.round(yearlyCo2CutKg / 21.7)

    const scoreBoost = acScore + commuteScore + standbyScore + solarScore + wasteScore
    const baseScore = baseline.rawScore
    const projectedScore = Math.min(100, baseScore + scoreBoost)

    const currentAnnualCo2 = Math.max(600, baseline.rawCarbon * 12)
    const plannedAnnualCo2 = Math.max(0, currentAnnualCo2 - yearlyCo2CutKg)
    const netSurplusKg = Math.max(0, yearlyCo2CutKg - currentAnnualCo2)
    const reductionPct = Math.min(
      100,
      Math.round((yearlyCo2CutKg / Math.max(1, currentAnnualCo2)) * 100)
    )

    const breakdownItems = [
      { active: config.ac24, label: 'AC at 24°C + Fan', moneyYr: acMoneyYr, co2Yr: acCo2Yr },
      {
        active: config.commuteDays > 0,
        label: `${config.commuteDays}d/wk Metro/Cycle`,
        moneyYr: commuteMoneyYr,
        co2Yr: commuteCo2Yr,
      },
      {
        active: config.standbyLeds,
        label: 'Standby Off + LEDs',
        moneyYr: standbyMoneyYr,
        co2Yr: standbyCo2Yr,
      },
      {
        active: config.solarKw > 0,
        label: `${config.solarKw} kW Rooftop Solar`,
        moneyYr: solarMoneyYr,
        co2Yr: solarCo2Yr,
      },
      {
        active: config.zeroWaste,
        label: 'Zero-Waste & Reusable Habits',
        moneyYr: wasteMoneyYr,
        co2Yr: wasteCo2Yr,
      },
    ].filter(item => item.active)

    const activeActions = breakdownItems.map(item => item.label)
    const topWin =
      breakdownItems.length > 0
        ? [...breakdownItems].sort((a, b) => b.moneyYr - a.moneyYr)[0]
        : null

    const safeMoneyTotal = Math.max(1, yearlySavingsInr)
    const powerSharePct = yearlySavingsInr > 0 ? Math.round((electricityMoneyYr / safeMoneyTotal) * 100) : 0
    const fuelSharePct = yearlySavingsInr > 0 ? Math.round((fuelMoneyYr / safeMoneyTotal) * 100) : 0
    const wasteSharePct = yearlySavingsInr > 0 ? Math.max(0, 100 - powerSharePct - fuelSharePct) : 0

    return {
      yearlySavingsInr,
      monthlySavingsInr,
      monthlyElectricityCutInr,
      monthlyFuelCutInr,
      currentMonthlyBillInr,
      projectedMonthlyBillInr,
      yearlyCo2CutKg,
      monthlyCo2CutKg,
      treesEquivalent,
      scoreBoost,
      baseScore,
      projectedScore,
      currentAnnualCo2,
      plannedAnnualCo2,
      netSurplusKg,
      reductionPct,
      activeActions,
      topWin,
      powerSharePct,
      fuelSharePct,
      wasteSharePct,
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

  const handleApplyPreset = presetConfig => {
    setActiveTarget(null)
    setConfig(presetConfig)
  }

  const handleApplyTarget = targetInr => {
    setActiveTarget(targetInr)
    setConfig(solveWhatIfSavingsTarget(targetInr))
  }

  const updateHabit = updater => {
    setActiveTarget(null)
    setConfig(updater)
  }

  return (
    <section
      className="space-y-4"
      aria-label="What-If Savings and Carbon Simulator"
    >
      {/* Top Toolbar: Presets + Horizon Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {showHeader ? (
          <h2 className="text-xl font-bold text-[#2C1B10]">What-If Money &amp; Carbon Simulator</h2>
        ) : (
          <div className="text-xs font-semibold text-[#5F4533] inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#2D6A4F]" />
            <span>Preset:</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map(preset => {
            const active = isSameConfig(config, preset.config)
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.config)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active ? preset.activeClass : preset.idleClass
                }`}
              >
                {preset.label}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() =>
              handleApplyPreset({
                ac24: false,
                commuteDays: 0,
                standbyLeds: false,
                solarKw: 0,
                zeroWaste: false,
              })
            }
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#FAF4EC] hover:bg-[#EFE2D1] text-[#5F4533] border border-[#D7C4AE] transition cursor-pointer inline-flex items-center gap-1"
            title="Reset toggles"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <div className="inline-flex items-center rounded-xl bg-[#DFCBB3] p-1 border border-[#C5AC8D]">
            {[1, 3, 5].map(yr => (
              <button
                key={yr}
                type="button"
                onClick={() => setHorizonYears(yr)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  horizonYears === yr
                    ? 'bg-[#FAF4EC] text-[#2D6A4F] shadow-xs'
                    : 'text-[#5F4533] hover:text-[#2C1B10]'
                }`}
              >
                {yr} Yr{yr > 1 ? 's' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Reverse Target Savings Bar */}
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-[#EFE2D1]/70 border border-[#D7C4AE]">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5F4533]">
          <Target className="w-3.5 h-3.5 text-[#2D6A4F]" />
          Monthly Save Goal:
        </span>
        {TARGET_SAVINGS_OPTIONS.map(goal => {
          const isGoalActive = activeTarget === goal
          return (
            <button
              key={goal}
              type="button"
              onClick={() => handleApplyTarget(goal)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                isGoalActive
                  ? 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F] shadow-xs'
                  : 'bg-[#FAF4EC] text-[#2C1B10] border-[#D7C4AE] hover:border-[#2D6A4F]'
              }`}
            >
              Save ₹{goal.toLocaleString('en-IN')}/mo
            </button>
          )
        })}
        {activeTarget && (
          <span className="text-[11px] font-medium text-[#2E5A36] ml-auto">
            Easiest habit mix selected
          </span>
        )}
      </div>

      {/* 2-Column Workspace: Compact Controls Left + Sticky Result Panel Right */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: 5 Compact Habit Controls */}
        <div className="lg:col-span-6 space-y-2.5">
          {/* 1. AC 24°C + Fan Toggle */}
          <button
            type="button"
            onClick={() => {
              updateHabit(prev => ({ ...prev, ac24: !prev.ac24 }))
            }}
            className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
              config.ac24
                ? 'bg-[#DCEAD9]/80 border-[#2D6A4F] shadow-sm'
                : 'bg-[#FAF4EC] border-[#D7C4AE] hover:border-[#9E8264]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  config.ac24 ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'bg-[#DFCBB3] text-[#5F4533]'
                }`}
              >
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#2C1B10]">❄️ AC at 24°C + Fan</div>
                <p className="text-xs text-[#2E5A36] font-semibold">Save ~₹800/mo · 65 kg CO₂</p>
              </div>
            </div>
            <div
              className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                config.ac24 ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-[#FAF4EC] shadow transition-transform ${
                  config.ac24 ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* 2. Commute Metro/Cycle Days Slider */}
          <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#D7C4AE]">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#DFCBB3] text-[#2D6A4F]">
                  <Bike className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#2C1B10]">🚲 Metro / Cycling</div>
                  <div className="text-xs text-[#5F4533]">
                    ₹{(config.commuteDays * 3600).toLocaleString('en-IN')}/yr ·{' '}
                    {config.commuteDays * 240} kg CO₂
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#2D6A4F] text-[#FAF4EC] text-xs font-bold">
                {config.commuteDays}d/wk
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              step="1"
              value={config.commuteDays}
              onChange={e => {
                updateHabit(prev => ({ ...prev, commuteDays: Number(e.target.value) }))
              }}
              aria-label="Metro or cycling days per week"
              className="w-full accent-[#2D6A4F] cursor-pointer"
            />
          </div>

          {/* 3. Kill Standby Power + LEDs Toggle */}
          <button
            type="button"
            onClick={() => {
              updateHabit(prev => ({ ...prev, standbyLeds: !prev.standbyLeds }))
            }}
            className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
              config.standbyLeds
                ? 'bg-[#DCEAD9]/80 border-[#2D6A4F] shadow-sm'
                : 'bg-[#FAF4EC] border-[#D7C4AE] hover:border-[#9E8264]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  config.standbyLeds ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'bg-[#DFCBB3] text-[#5F4533]'
                }`}
              >
                <PlugZap className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#2C1B10]">🔌 Standby Off + LEDs</div>
                <p className="text-xs text-[#2E5A36] font-semibold">Save ₹350/mo · 27 kg CO₂</p>
              </div>
            </div>
            <div
              className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                config.standbyLeds ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-[#FAF4EC] shadow transition-transform ${
                  config.standbyLeds ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* 4. Rooftop Solar Slider */}
          <div className="p-3 rounded-xl bg-[#FAF4EC] border border-[#D7C4AE]">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#DFCBB3] text-[#B45309]">
                  <Sun className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#2C1B10]">☀️ Rooftop Solar</div>
                  <div className="text-xs text-[#5F4533]">
                    ₹{(config.solarKw * 10800).toLocaleString('en-IN')}/yr ·{' '}
                    {config.solarKw * 1080} kg CO₂
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#B45309] text-[#FAF4EC] text-xs font-bold">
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
                updateHabit(prev => ({ ...prev, solarKw: Number(e.target.value) }))
              }}
              aria-label="Rooftop solar capacity in kW"
              className="w-full accent-[#2D6A4F] cursor-pointer"
            />
          </div>

          {/* 5. Zero-Waste Meals & Reusable Bottle Toggle */}
          <button
            type="button"
            onClick={() => {
              updateHabit(prev => ({ ...prev, zeroWaste: !prev.zeroWaste }))
            }}
            className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
              config.zeroWaste
                ? 'bg-[#DCEAD9]/80 border-[#2D6A4F] shadow-sm'
                : 'bg-[#FAF4EC] border-[#D7C4AE] hover:border-[#9E8264]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  config.zeroWaste ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'bg-[#DFCBB3] text-[#5F4533]'
                }`}
              >
                <Leaf className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#2C1B10]">
                  🌱 Zero-Waste &amp; Reusable Bottle
                </div>
                <p className="text-xs text-[#2E5A36] font-semibold">Save ₹450/mo · 35 kg CO₂</p>
              </div>
            </div>
            <div
              className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                config.zeroWaste ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-[#FAF4EC] shadow transition-transform ${
                  config.zeroWaste ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>
        </div>

        {/* RIGHT: Sticky Impact Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6 lg:sticky lg:top-20 bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 shadow-sm space-y-3.5"
        >
          {/* 3 Hero Output Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3.5 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA]">
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#2E5A36] uppercase">
                <IndianRupee className="w-3 h-3" />
                {horizonYears === 1 ? 'Yearly Save' : `${horizonYears}-Yr Save`}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#2C1B10] mt-0.5">
                ₹{(simulation.yearlySavingsInr * horizonYears).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#2E5A36] font-semibold">
                ₹{simulation.monthlySavingsInr.toLocaleString('en-IN')}/mo
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EFE2D1] border border-[#CDB69A]">
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#5F4533] uppercase">
                <Sparkles className="w-3 h-3 text-[#2D6A4F]" />
                {horizonYears === 1 ? 'CO₂ Cut' : `${horizonYears}-Yr CO₂`}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#2C1B10] mt-0.5">
                {(simulation.yearlyCo2CutKg * horizonYears).toLocaleString('en-IN')} kg
              </div>
              <div className="text-[11px] text-[#5F4533] font-semibold">
                {simulation.monthlyCo2CutKg} kg/mo
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#2D6A4F] uppercase">
                <TreePine className="w-3 h-3" />
                Trees Eq.
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#2D6A4F] mt-0.5">
                🌳 {simulation.treesEquivalent * horizonYears}
              </div>
              <div className="text-[11px] text-[#5F4533] font-semibold">
                over {horizonYears} {horizonYears === 1 ? 'year' : 'years'}
              </div>
            </div>
          </div>

          {/* Electricity Bill vs Fuel Savings Split Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-[#F6EDE0] border border-[#CDB69A] flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#5F4533]">
                  Monthly Power Bill
                </div>
                <div className="text-sm font-bold text-[#2C1B10]">
                  ₹{simulation.currentMonthlyBillInr.toLocaleString('en-IN')} →{' '}
                  <span className="text-[#2D6A4F]">
                    ₹{simulation.projectedMonthlyBillInr.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#DCEAD9] text-[#2E5A36] text-xs font-bold shrink-0">
                -₹{simulation.monthlyElectricityCutInr.toLocaleString('en-IN')}/mo
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#F6EDE0] border border-[#CDB69A] flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#5F4533] flex items-center gap-1">
                  <Fuel className="w-3 h-3 text-[#8B4F24]" />
                  <span>Fuel Money Saved</span>
                </div>
                <div className="text-sm font-bold text-[#2C1B10]">
                  ₹{simulation.monthlyFuelCutInr.toLocaleString('en-IN')} / mo
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-[#EFE2D1] text-[#8B4F24] border border-[#CDB69A] text-xs font-bold shrink-0">
                {config.commuteDays}d/wk
              </span>
            </div>
          </div>

          {/* EcoScore Preview + Comparison BarChart */}
          <div className="p-3.5 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] font-bold text-[#5F4533] uppercase">EcoScore:</span>
                <span className="text-xs font-semibold text-[#5F4533]">
                  {simulation.baseScore}/100 →
                </span>
                <span className="text-xl font-extrabold text-[#2D6A4F]">
                  {simulation.projectedScore}/100
                </span>
                {simulation.scoreBoost > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#DCEAD9] text-[#2E5A36] text-[11px] font-bold">
                    +{simulation.scoreBoost} pts
                  </span>
                )}
              </div>

              <div className="text-xs font-bold text-[#2D6A4F]">
                {simulation.netSurplusKg > 0
                  ? `Net-Zero + ${simulation.netSurplusKg.toLocaleString('en-IN')} kg export`
                  : `${simulation.reductionPct}% CO₂ cut`}
              </div>
            </div>

            <div className="h-32 w-full">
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
                  <Bar dataKey="co2" radius={[0, 8, 8, 0]} barSize={24}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Savings Mix Proportion Bar */}
          {simulation.yearlySavingsInr > 0 && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F6EDE0] border border-[#CDB69A] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F4533]">
                <span>Savings Mix</span>
                <div className="flex items-center gap-2.5">
                  <span className="text-[#2D6A4F]">⚡ Power {simulation.powerSharePct}%</span>
                  <span className="text-[#8B4F24]">🚲 Commute {simulation.fuelSharePct}%</span>
                  <span className="text-[#B45309]">🌱 Waste {simulation.wasteSharePct}%</span>
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-[#DFCBB3] overflow-hidden flex">
                {simulation.powerSharePct > 0 && (
                  <div
                    className="h-full bg-[#2D6A4F]"
                    style={{ width: `${simulation.powerSharePct}%` }}
                  />
                )}
                {simulation.fuelSharePct > 0 && (
                  <div
                    className="h-full bg-[#8B4F24]"
                    style={{ width: `${simulation.fuelSharePct}%` }}
                  />
                )}
                {simulation.wasteSharePct > 0 && (
                  <div
                    className="h-full bg-[#B45309]"
                    style={{ width: `${simulation.wasteSharePct}%` }}
                  />
                )}
              </div>
            </div>
          )}

          {/* Smart Local Impact Equivalent + Biggest Win */}
          <div className="px-3.5 py-2 rounded-xl bg-[#DCEAD9]/70 border border-[#AFC8AA] text-xs font-medium text-[#1B4332]">
            🛵 {formatCo2ComparisonLine(simulation.yearlyCo2CutKg * horizonYears, 'saved')}
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-[#EFE2D1] border border-[#CDB69A] text-xs text-[#2C1B10] flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[#B45309] shrink-0" />
            {simulation.topWin ? (
              <span>
                <strong>Biggest Win:</strong> {simulation.topWin.label} saves{' '}
                <strong className="text-[#2E5A36]">
                  ₹{simulation.topWin.moneyYr.toLocaleString('en-IN')}/yr
                </strong>{' '}
                and <strong>{simulation.topWin.co2Yr.toLocaleString('en-IN')} kg CO₂/yr</strong>.
              </span>
            ) : (
              <span>Toggle any eco-habit on the left to preview monthly savings and CO₂ cuts.</span>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default WhatIfSimulator
