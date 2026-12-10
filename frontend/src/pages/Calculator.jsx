import { useState, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Car,
  Zap,
  Droplets,
  Utensils,
  ArrowRight,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ChevronRight,
  Sliders,
  Upload,
  FileText,
  Share2,
  AlertCircle,
  Gauge,
  Calculator as CalcIcon,
} from 'lucide-react'
import EcoWrappedModal from '../components/EcoWrappedModal'
import { getApiBase, getAuthHeaders } from '../utils/api'

const Calculator = () => {
  const personas = {
    student: {
      label: 'Student',
      icon: '🎓',
      carMiles: 15,
      publicTransport: 8,
      flights: 0,
      electricity: 120,
      heating: 15,
      showerMinutes: 6,
      laundry: 1,
      diet: 'vegetarian',
      recycling: 'always',
    },
    city: {
      label: 'Urban Pro',
      icon: '💼',
      carMiles: 65,
      publicTransport: 3,
      flights: 6,
      electricity: 280,
      heating: 35,
      showerMinutes: 9,
      laundry: 2,
      diet: 'mixed',
      recycling: 'often',
    },
    family: {
      label: 'Family Home',
      icon: '🏡',
      carMiles: 140,
      publicTransport: 0,
      flights: 14,
      electricity: 480,
      heating: 60,
      showerMinutes: 14,
      laundry: 5,
      diet: 'meat-heavy',
      recycling: 'sometimes',
    },
  }

  const [unitSystem, setUnitSystem] = useState('miles')
  const [formData, setFormData] = useState({
    carMiles: 50,
    publicTransport: 4,
    flights: 4,
    electricity: 250,
    heating: 30,
    showerMinutes: 8,
    laundry: 2,
    diet: 'mixed',
    recycling: 'often',
  })

  const [activePersona, setActivePersona] = useState('city')
  const [isSyncingApi, setIsSyncingApi] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [isScanningBill, setIsScanningBill] = useState(false)
  const [billResult, setBillResult] = useState(null)
  const [billError, setBillError] = useState(null)
  const [previousBill, setPreviousBill] = useState(() => {
    try {
      const raw = localStorage.getItem('gpa_bill_history')
      const parsed = raw ? JSON.parse(raw) : null
      return parsed?.previous || null
    } catch {
      return null
    }
  })
  const [wrappedOpen, setWrappedOpen] = useState(false)
  const [calculatedSnapshot, setCalculatedSnapshot] = useState(null)
  const [needsRecalculate, setNeedsRecalculate] = useState(false)
  const billInputRef = useRef(null)

  const savedStreak = (() => {
    try {
      const s = localStorage.getItem('gpa_streak_count')
      return s !== null ? JSON.parse(s) : 14
    } catch {
      return 14
    }
  })()

  const savedPoints = (() => {
    try {
      const p = localStorage.getItem('gpa_eco_points')
      return p !== null ? JSON.parse(p) : 1850
    } catch {
      return 1850
    }
  })()

  const savedSquad = (() => {
    try {
      return localStorage.getItem('gpa_squad_name') || 'Campus GreenSquad'
    } catch {
      return 'Campus GreenSquad'
    }
  })()

  const analyzeElectricityBill = async imageDataUrl => {
    setIsScanningBill(true)
    setBillError(null)
    setBillResult(null)
    try {
      const endpoint = `${getApiBase()}/api/bill/scan`

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ image: imageDataUrl }),
      })

      if (!resp.ok) {
        throw new Error(`Bill scan error (${resp.status})`)
      }

      const data = await resp.json()
      if (!data.isBill) {
        setBillError(
          data.summary ||
            data.error ||
            'Could not detect an electricity bill in this photo. Please upload a clear bill image.'
        )
        return
      }

      setBillResult(data)

      try {
        const rawHist = localStorage.getItem('gpa_bill_history')
        const hist = rawHist ? JSON.parse(rawHist) : {}
        const currentEntry = {
          billAmountInr: Number(data.billAmountInr) || 0,
          unitsKwh: Number(data.unitsKwh) || 0,
          provider: data.provider || 'Electricity Board',
        }
        let prevEntry = hist.previous || null
        if (
          hist.current &&
          (hist.current.billAmountInr > 0 || hist.current.unitsKwh > 0) &&
          (hist.current.billAmountInr !== currentEntry.billAmountInr ||
            hist.current.unitsKwh !== currentEntry.unitsKwh)
        ) {
          prevEntry = hist.current
        }
        localStorage.setItem(
          'gpa_bill_history',
          JSON.stringify({ current: currentEntry, previous: prevEntry })
        )
        setPreviousBill(prevEntry)

        const rawCalc = localStorage.getItem('gpa_calculator_summary')
        const existingCalc = rawCalc ? JSON.parse(rawCalc) : {}
        localStorage.setItem(
          'gpa_calculator_summary',
          JSON.stringify({
            ...existingCalc,
            electricity: currentEntry.unitsKwh || existingCalc.electricity || 250,
            billAmountInr: currentEntry.billAmountInr || existingCalc.billAmountInr || null,
            previousBillAmountInr: prevEntry?.billAmountInr || null,
            previousElectricity: prevEntry?.unitsKwh || null,
          })
        )
      } catch {
        // ignore storage errors
      }

      if (data.unitsKwh > 0) {
        const clampedUnits = Math.min(700, Math.max(50, Math.round(data.unitsKwh)))
        setActivePersona(null)
        setFormData(prev => ({ ...prev, electricity: clampedUnits }))
        if (calculatedSnapshot) {
          setNeedsRecalculate(true)
        }
      }
    } catch (err) {
      console.warn('Bill scan failed:', err)
      setBillError('Could not reach the Bill Scanner service. Ensure the backend is running.')
    } finally {
      setIsScanningBill(false)
    }
  }

  const handleBillFileSelect = e => {
    const file = e.target.files?.[0]
    if (!file) {
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        analyzeElectricityBill(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSampleBillTest = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 420
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, 640, 420)
    ctx.strokeStyle = '#1E293B'
    ctx.lineWidth = 3
    ctx.strokeRect(18, 18, 604, 384)

    ctx.fillStyle = '#0F172A'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('TSSPDCL ELECTRICITY BILL', 42, 68)
    ctx.font = '16px sans-serif'
    ctx.fillText('Consumer: GreenPulse Household • Billing Month: Nov 2026', 42, 102)

    ctx.beginPath()
    ctx.moveTo(42, 124)
    ctx.lineTo(598, 124)
    ctx.stroke()

    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('Previous Reading: 4120 kWh', 42, 170)
    ctx.fillText('Current Reading:  4440 kWh', 42, 206)
    ctx.fillStyle = '#B91C1C'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('Units Consumed: 320 kWh', 42, 258)
    ctx.fillStyle = '#0F172A'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('Total Amount Payable: Rs. 2,480', 42, 316)
    ctx.font = '15px sans-serif'
    ctx.fillText('Domestic LT-I Tariff • Includes AC & Home Appliances', 42, 362)

    analyzeElectricityBill(canvas.toDataURL('image/png'))
  }

  const computeImpact = useMemo(() => {
    const effectiveMiles = unitSystem === 'km' ? formData.carMiles * 0.621371 : formData.carMiles

    const carbonTransport = (effectiveMiles || 0) * 0.4 * 4
    const carbonTransit = (formData.publicTransport || 0) * 0.08 * 4
    const carbonFlights = ((formData.flights || 0) * 90) / 12
    const carbonElectricity = (formData.electricity || 0) * 0.5
    const carbonHeating = (formData.heating || 0) * 5.3

    const dietFactors = { vegan: 1.5, vegetarian: 1.7, mixed: 2.5, 'meat-heavy': 3.3 }
    const carbonDiet = (dietFactors[formData.diet] || 2.5) * 30

    const totalCarbon =
      carbonTransport +
      carbonFlights +
      carbonElectricity +
      carbonHeating +
      carbonDiet -
      carbonTransit

    const waterShower = (formData.showerMinutes || 0) * 9 * 30
    const waterLaundry = (formData.laundry || 0) * 40 * 4
    const waterDiet = (dietFactors[formData.diet] || 2.5) * 1000
    const totalWater = waterShower + waterLaundry + waterDiet

    const carbonPenalty = Math.min(totalCarbon / 12, 50)
    const waterPenalty = Math.min(totalWater / 1200, 30)
    const recyclingBonus =
      { always: 12, often: 8, sometimes: 4, rarely: 0 }[formData.recycling] || 0
    const score = Math.min(
      100,
      Math.max(15, Math.round(100 - carbonPenalty - waterPenalty + recyclingBonus))
    )

    const nationalAverage = 420
    const diffPercent = Math.round(((nationalAverage - totalCarbon) / nationalAverage) * 100)

    const actionCandidates = []
    if (formData.carMiles > 10) {
      const cutUnits = Math.max(5, Math.round(formData.carMiles * 0.35))
      const savedTransportKg = Math.max(8, Math.round(carbonTransport * 0.35))
      const boostPts = Math.max(1, Math.min(12, Math.round(savedTransportKg / 12)))
      const transitHint =
        formData.publicTransport < 4
          ? ` and bump public transit from ${formData.publicTransport} to ${formData.publicTransport + 3} trips/wk`
          : ''
      actionCandidates.push({
        category: 'Transport',
        title: `Cut private driving from ${formData.carMiles} to ${Math.max(0, formData.carMiles - cutUnits)} ${unitSystem}/wk${transitHint}`,
        detail: `Your driving causes ${Math.round(carbonTransport)} kg CO₂/mo — this swap cuts ~${savedTransportKg} kg CO₂/mo.`,
        pts: boostPts,
      })
    }
    if (formData.electricity > 80) {
      const targetKwh = Math.max(40, Math.round(formData.electricity * 0.78))
      const savedElecKg = Math.max(6, Math.round(carbonElectricity * 0.22))
      const savedInr = Math.round((formData.electricity - targetKwh) * 7.5)
      const boostPts = Math.max(1, Math.min(10, Math.round(savedElecKg / 12)))
      actionCandidates.push({
        category: 'Electricity',
        title: `Lower electricity from ${formData.electricity} to ~${targetKwh} kWh/mo (AC 24–25°C, LEDs, unplug idle)`,
        detail: `Cuts ~${savedElecKg} kg CO₂/mo and saves ~₹${savedInr}/mo on power bills.`,
        pts: boostPts,
      })
    }
    if (formData.heating > 20) {
      const targetHeat = Math.round(formData.heating * 0.75)
      const savedHeatKg = Math.max(6, Math.round(carbonHeating * 0.25))
      const boostPts = Math.max(1, Math.min(8, Math.round(savedHeatKg / 12)))
      actionCandidates.push({
        category: 'Heating / LPG',
        title: `Reduce heating/cooking fuel from ${formData.heating} to ~${targetHeat} units/mo`,
        detail: `Using lids, pressure cookers & efficient settings cuts ~${savedHeatKg} kg CO₂/mo.`,
        pts: boostPts,
      })
    }
    if (formData.recycling !== 'always') {
      const gainPts = 12 - recyclingBonus
      actionCandidates.push({
        category: 'Recycling',
        title: `Upgrade recycling habit from "${formData.recycling}" (+${recyclingBonus}) to "always" (+12)`,
        detail: `Separate dry/wet waste daily & carry a steel bottle/cloth bag for +${gainPts} bonus pts.`,
        pts: Math.max(2, gainPts),
      })
    }
    if (formData.showerMinutes > 5 || formData.laundry > 1) {
      const targetMins = Math.max(4, formData.showerMinutes - 3)
      const targetLaundry = Math.max(1, formData.laundry - 1)
      const savedWaterL = Math.max(300, Math.round(waterShower * 0.3 + waterLaundry * 0.25))
      const boostPts = Math.max(1, Math.min(6, Math.round(savedWaterL / 1200)))
      actionCandidates.push({
        category: 'Water',
        title: `Trim showers from ${formData.showerMinutes} to ${targetMins} min/day & laundry from ${formData.laundry} to ${targetLaundry} loads/wk`,
        detail: `Saves ~${savedWaterL.toLocaleString()} L water/month (from ${Math.round(waterShower + waterLaundry).toLocaleString()} L current routine).`,
        pts: boostPts,
      })
    }
    if (formData.diet !== 'vegan') {
      const nextDietKg =
        formData.diet === 'meat-heavy' ? 2.1 * 30 : formData.diet === 'mixed' ? 1.8 * 30 : 1.5 * 30
      const savedDietKg = Math.max(6, Math.round(carbonDiet - nextDietKg))
      const dietStep =
        formData.diet === 'meat-heavy'
          ? 'Switch 3–4 weekly meals from meat-heavy to plant/veg dishes'
          : formData.diet === 'mixed'
            ? 'Replace 2 meat meals/wk in your mixed diet with lentil or veg bowls'
            : 'Try 2 dairy-free plant-only days/wk beyond your vegetarian diet'
      actionCandidates.push({
        category: 'Diet',
        title: dietStep,
        detail: `Current "${formData.diet}" diet emits ${Math.round(carbonDiet)} kg CO₂/mo — saves ~${savedDietKg} kg CO₂.`,
        pts: Math.max(1, Math.min(7, Math.round(savedDietKg / 12))),
      })
    }
    if (formData.flights > 0) {
      const savedFlightKg = Math.max(5, Math.round(carbonFlights * 0.4))
      actionCandidates.push({
        category: 'Flights',
        title: `Replace ${Math.max(1, Math.round(formData.flights * 0.4))} of your ${formData.flights} flight hrs/yr with rail or video calls`,
        detail: `Avoids ~${savedFlightKg} kg CO₂/mo averaged over the year.`,
        pts: Math.max(1, Math.min(8, Math.round(savedFlightKg / 12))),
      })
    }

    if (actionCandidates.length === 0) {
      actionCandidates.push({
        category: 'EcoMaster',
        title: 'Keep maintaining your low-impact inputs & log daily EcoSnaps in Challenges',
        detail: `At ${Math.round(totalCarbon)} kg CO₂/mo you are already in peak sustainability territory.`,
        pts: 1,
      })
    }

    const scoreBoostActions = actionCandidates.sort((a, b) => b.pts - a.pts).slice(0, 4)
    const potentialScore = Math.min(
      100,
      score + scoreBoostActions.reduce((sum, item) => sum + item.pts, 0)
    )
    const recommendations = scoreBoostActions.map(item => `${item.title} (${item.detail})`)

    const transportKg = Math.max(10, Math.round(carbonTransport + carbonFlights))
    const energyKg = Math.max(10, Math.round(carbonElectricity + carbonHeating))
    const dietKg = Math.max(10, Math.round(carbonDiet))
    const shareTotal = Math.max(1, transportKg + energyKg + dietKg)
    const transportPct = Math.round((transportKg / shareTotal) * 100)
    const powerPct = Math.round((energyKg / shareTotal) * 100)

    return {
      carbon: Math.max(20, Math.round(totalCarbon)),
      water: Math.round(totalWater),
      electricity: formData.electricity,
      score,
      treesNeeded: Math.ceil(totalCarbon / 22),
      diffPercent,
      isGreener: diffPercent >= 0,
      rating:
        score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 45 ? 'Fair' : 'Needs Work',
      ratingColor:
        score >= 80
          ? 'text-[#2D6A4F]'
          : score >= 65
            ? 'text-[#40916C]'
            : score >= 45
              ? 'text-[#B45309]'
              : 'text-[#991B1B]',
      shares: [
        { label: 'Transport', kg: transportKg, pct: transportPct, color: 'bg-[#8B4F24]' },
        { label: 'Power', kg: energyKg, pct: powerPct, color: 'bg-[#2D6A4F]' },
        {
          label: 'Diet',
          kg: dietKg,
          pct: Math.max(1, 100 - transportPct - powerPct),
          color: 'bg-[#C27D52]',
        },
      ],
      recommendations,
      scoreBoostActions,
      potentialScore,
    }
  }, [formData, unitSystem])

  const markDirty = () => {
    setSavedSuccess(false)
    if (calculatedSnapshot) {
      setNeedsRecalculate(true)
    }
  }

  const applyPersona = key => {
    setActivePersona(key)
    setFormData(personas[key])
    markDirty()
  }

  const handleSliderChange = (name, val) => {
    setActivePersona(null)
    setFormData(prev => ({ ...prev, [name]: parseFloat(val) || 0 }))
    markDirty()
  }

  const handleDietSelect = dietId => {
    setActivePersona(null)
    setFormData(prev => ({ ...prev, diet: dietId }))
    markDirty()
  }

  const handleRecyclingSelect = recyclingId => {
    setActivePersona(null)
    setFormData(prev => ({ ...prev, recycling: recyclingId }))
    markDirty()
  }

  const handleCalculateFootprint = async () => {
    setIsSyncingApi(true)
    const snapshot = computeImpact
    setCalculatedSnapshot(snapshot)
    setNeedsRecalculate(false)

    try {
      localStorage.setItem(
        'gpa_calculator_summary',
        JSON.stringify({
          score: snapshot.score,
          carbon: snapshot.carbon,
          water: snapshot.water,
          electricity: snapshot.electricity,
          billAmountInr: billResult?.billAmountInr || null,
          previousBillAmountInr: previousBill?.billAmountInr || null,
          previousElectricity: previousBill?.unitsKwh || null,
        })
      )
    } catch {
      // ignore storage errors
    }

    try {
      await fetch(`${getApiBase()}/api/calculate-impact`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          carMiles: parseFloat(formData.carMiles) || 0,
          publicTransport: parseFloat(formData.publicTransport) || 0,
          flights: parseFloat(formData.flights) || 0,
          electricity: parseFloat(formData.electricity) || 0,
          heating: parseFloat(formData.heating) || 0,
          showerMinutes: parseFloat(formData.showerMinutes) || 0,
          laundry: parseFloat(formData.laundry) || 0,
          diet: formData.diet,
          recycling: formData.recycling,
          billAmountInr: billResult?.billAmountInr || 0,
          details: {
            score: snapshot.score,
            carbon: snapshot.carbon,
            water: snapshot.water,
            billImageUrl: billResult?.billImageUrl || null,
          },
        }),
      }).catch(() => {
        // Offline fallback handled cleanly via local summary
      })

      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    } finally {
      setIsSyncingApi(false)
    }
  }

  const displayResult = calculatedSnapshot
  const gaugeCircumference = 2 * Math.PI * 58
  const gaugeOffset = displayResult
    ? gaugeCircumference - (gaugeCircumference * displayResult.score) / 100
    : gaugeCircumference

  return (
    <div className="min-h-screen bg-[#EADBC8] py-6 sm:py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* ============================================================ */}
        {/* COMPACT EDITORIAL HEADER + PRESETS & UNIT SWITCHER            */}
        {/* ============================================================ */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-3 border-b border-[#D7C4AE]">
          <div>
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#2D6A4F] mb-1">
              CARBON &amp; UTILITY LEDGER
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1B10] tracking-tight">
              Calculate Your <span className="text-[#2D6A4F]">Carbon Footprint</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5F4533] mt-0.5">
              Set your habits inside the left box, then click Calculate to reveal your footprint
              report.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-[#5F4533] inline-flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Preset:
            </span>
            {Object.entries(personas).map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPersona(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 border ${
                  activePersona === key
                    ? 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F] shadow-xs'
                    : 'bg-[#FAF4EC] text-[#2C1B10] border-[#D7C4AE] hover:bg-[#EFE2D1]'
                }`}
              >
                <span>{p.icon}</span>
                <span>{p.label}</span>
              </button>
            ))}

            <div className="inline-flex items-center bg-[#DFCBB3] rounded-xl p-1 border border-[#C5AC8D] text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setUnitSystem('miles')
                  markDirty()
                }}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  unitSystem === 'miles'
                    ? 'bg-[#FAF4EC] text-[#2D6A4F] shadow-xs'
                    : 'text-[#5F4533]'
                }`}
              >
                Miles
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnitSystem('km')
                  markDirty()
                }}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  unitSystem === 'km' ? 'bg-[#FAF4EC] text-[#2D6A4F] shadow-xs' : 'text-[#5F4533]'
                }`}
              >
                KM
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* 2-COLUMN WORKSPACE: ONE COMPACT LEFT BOX + RIGHT RESULT PANEL */}
        {/* ============================================================ */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: SEPARATE DISTINCT BOXES WITH VERTICAL SLIDERS */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Transportation Box */}
            <section className="bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-[#2C1B10] border-b border-[#E6D6C3] pb-3">
                <span className="p-1.5 rounded-lg bg-[#EFE2D1] text-[#8B4F24]">
                  <Car className="w-4 h-4" />
                </span>
                <h2 className="text-base font-bold">1. Transportation &amp; Mobility</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">Car Travel per Week</span>
                    <span className="font-bold text-[#2C1B10] tabular-nums bg-[#EFE2D1] px-2.5 py-0.5 rounded-md border border-[#DFCBB3]">
                      {formData.carMiles} {unitSystem} / week
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={unitSystem === 'km' ? '500' : '300'}
                    step="5"
                    value={formData.carMiles}
                    onChange={e => handleSliderChange('carMiles', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#2D6A4F]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>0 (No Car)</span>
                    <span>50 (Normal Commute)</span>
                    <span>150+ (Highway)</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">Public Transit (Bus / Metro)</span>
                    <span className="font-bold text-[#2D6A4F] tabular-nums bg-[#DCEAD9] px-2.5 py-0.5 rounded-md">
                      {formData.publicTransport} hrs / week
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="1"
                    value={formData.publicTransport}
                    onChange={e => handleSliderChange('publicTransport', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#2D6A4F]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>0 hrs</span>
                    <span>5 hrs (Daily Commute)</span>
                    <span>15+ hrs</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">
                      Airplane Flight Hours per Year
                    </span>
                    <span className="font-bold text-[#8B4F24] tabular-nums bg-[#EFE2D1] px-2.5 py-0.5 rounded-md">
                      {formData.flights} flight hrs / yr
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    step="1"
                    value={formData.flights}
                    onChange={e => handleSliderChange('flights', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#8B4F24]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>0 (No Flights)</span>
                    <span>4 hrs (~1 Domestic)</span>
                    <span>15+ hrs (International)</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Home Energy & Smart Bill Scanner Box */}
            <section className="bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D6C3] pb-3">
                <div className="flex items-center gap-2.5 text-[#2C1B10]">
                  <span className="p-1.5 rounded-lg bg-[#DCEAD9] text-[#2D6A4F]">
                    <Zap className="w-4 h-4" />
                  </span>
                  <h2 className="text-base font-bold">2. Home Energy &amp; Bill Scanner</h2>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={billInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBillFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => billInputRef.current?.click()}
                    disabled={isScanningBill}
                    className="px-3 py-1.5 rounded-lg bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                  >
                    {isScanningBill ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isScanningBill ? 'Reading...' : 'Scan Bill'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSampleBillTest}
                    disabled={isScanningBill}
                    className="px-3 py-1.5 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#D7C4AE] text-[#2C1B10] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#8B4F24]" />
                    <span>Sample Bill</span>
                  </button>
                </div>
              </div>

              {billError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                  <span>{billError}</span>
                </div>
              )}

              {billResult && (
                <div className="p-3.5 rounded-xl bg-[#DCEAD9]/80 border border-[#AFC8AA] space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1B4332] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                      {billResult.provider}: {billResult.unitsKwh} kWh Auto-Filled
                      {billResult.billAmountInr > 0 && ` (₹${billResult.billAmountInr})`}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#2D6A4F] text-[#FAF4EC] font-bold text-[10px]">
                      Save ~₹{billResult.estimatedMonthlySavingsInr || 600}/mo
                    </span>
                  </div>
                  {billResult.savingsPlan?.slice(0, 2).map((step, sIdx) => (
                    <div key={sIdx} className="flex items-start gap-1.5 text-[11px] text-[#1B4332]">
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#2D6A4F]" />
                      <span>{step}</span>
                    </div>
                  ))}
                  {(() => {
                    const currInr = Number(billResult.billAmountInr) || 0
                    const currUnits = Number(billResult.unitsKwh) || 0
                    const prevInr = Number(previousBill?.billAmountInr) || 0
                    const prevUnits = Number(previousBill?.unitsKwh) || 0
                    const diffInr = prevInr > 0 && currInr > 0 ? prevInr - currInr : null
                    const diffUnits = prevUnits > 0 && currUnits > 0 ? prevUnits - currUnits : null
                    return (
                      <div className="pt-1.5 mt-1 border-t border-[#AFC8AA]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <label className="inline-flex items-center gap-1.5 text-[#1B4332] font-medium">
                          <span>Last month ₹:</span>
                          <input
                            type="number"
                            min="0"
                            placeholder="e.g. 2900"
                            value={previousBill?.billAmountInr || ''}
                            onChange={e => {
                              const val = Math.max(0, Number(e.target.value) || 0)
                              const updatedPrev = val > 0 ? { ...previousBill, billAmountInr: val } : null
                              setPreviousBill(updatedPrev)
                              try {
                                const rawHist = localStorage.getItem('gpa_bill_history')
                                const hist = rawHist ? JSON.parse(rawHist) : {}
                                localStorage.setItem(
                                  'gpa_bill_history',
                                  JSON.stringify({ ...hist, previous: updatedPrev })
                                )
                                const rawCalc = localStorage.getItem('gpa_calculator_summary')
                                if (rawCalc) {
                                  const calc = JSON.parse(rawCalc)
                                  localStorage.setItem(
                                    'gpa_calculator_summary',
                                    JSON.stringify({
                                      ...calc,
                                      previousBillAmountInr: val > 0 ? val : null,
                                    })
                                  )
                                }
                              } catch {
                                // ignore storage errors
                              }
                            }}
                            className="w-20 px-2 py-0.5 rounded-md bg-[#FAF4EC] border border-[#AFC8AA] text-[#2C1B10] font-semibold focus:outline-none focus:border-[#2D6A4F]"
                          />
                        </label>
                        {diffInr !== null && (
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              diffInr >= 0
                                ? 'bg-[#2D6A4F] text-[#FAF4EC]'
                                : 'bg-[#EFE2D1] text-[#8B4F24] border border-[#CDB69A]'
                            }`}
                          >
                            {diffInr >= 0
                              ? `Saved ₹${diffInr.toLocaleString('en-IN')}${diffUnits > 0 ? ` (${diffUnits} kWh)` : ''} vs last month`
                              : `+₹${Math.abs(diffInr).toLocaleString('en-IN')} vs last month`}
                          </span>
                        )}
                      </div>
                    )
                  })()}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">Monthly Electricity (kWh)</span>
                    <span className="font-bold text-[#2D6A4F] tabular-nums bg-[#DCEAD9] px-2.5 py-0.5 rounded-md">
                      {formData.electricity} kWh / mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="700"
                    step="10"
                    value={formData.electricity}
                    onChange={e => handleSliderChange('electricity', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#2D6A4F]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>100 kWh (Studio)</span>
                    <span>250 kWh (2-BHK)</span>
                    <span>500+ kWh (House w/ AC)</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">
                      Gas / Water Heating Intensity
                    </span>
                    <span className="font-bold text-[#8B4F24] tabular-nums bg-[#EFE2D1] px-2.5 py-0.5 rounded-md">
                      {formData.heating} therms / mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="90"
                    step="5"
                    value={formData.heating}
                    onChange={e => handleSliderChange('heating', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#8B4F24]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>Low / Warm Climate</span>
                    <span>Moderate Heating</span>
                    <span>Heavy Winter</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Water Footprint Box */}
            <section className="bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-[#2C1B10] border-b border-[#E6D6C3] pb-3">
                <span className="p-1.5 rounded-lg bg-[#EFE2D1] text-[#2D6A4F]">
                  <Droplets className="w-4 h-4" />
                </span>
                <h2 className="text-base font-bold">3. Water Footprint</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">Daily Shower Duration</span>
                    <span className="font-bold text-[#2D6A4F] tabular-nums bg-[#EFE2D1] px-2.5 py-0.5 rounded-md">
                      {formData.showerMinutes} minutes / day
                    </span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="25"
                    step="1"
                    value={formData.showerMinutes}
                    onChange={e => handleSliderChange('showerMinutes', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#2D6A4F]"
                  />
                  <div className="flex justify-between text-[11px] text-[#5F4533] mt-1">
                    <span>4 min (Quick Wash)</span>
                    <span>8 min (Average)</span>
                    <span>18+ min (Long Flow)</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-medium text-[#2C1B10]">Laundry Machine Loads / Week</span>
                    <span className="font-bold text-[#2D6A4F] tabular-nums bg-[#EFE2D1] px-2.5 py-0.5 rounded-md">
                      {formData.laundry} loads / wk
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    value={formData.laundry}
                    onChange={e => handleSliderChange('laundry', e.target.value)}
                    className="w-full h-1.5 bg-[#DFCBB3] rounded-lg appearance-none cursor-pointer accent-[#2D6A4F]"
                  />
                </div>
              </div>
            </section>

            {/* 4. Diet & Recycling Habits Box */}
            <section className="bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-[#2C1B10] border-b border-[#E6D6C3] pb-3">
                <span className="p-1.5 rounded-lg bg-[#EFE2D1] text-[#8B4F24]">
                  <Utensils className="w-4 h-4" />
                </span>
                <h2 className="text-base font-bold">4. Diet &amp; Recycling Habits</h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'vegan', label: 'Vegan', icon: '🌱', tip: '-55%' },
                  { id: 'vegetarian', label: 'Vegetarian', icon: '🥗', tip: '-40%' },
                  { id: 'mixed', label: 'Mixed', icon: '🍽️', tip: 'Base' },
                  { id: 'meat-heavy', label: 'Meat Heavy', icon: '🥩', tip: '+35%' },
                ].map(d => {
                  const isSelected = formData.diet === d.id
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleDietSelect(d.id)}
                      className={`px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#DCEAD9] border-[#2D6A4F] text-[#1B4332] ring-1 ring-[#2D6A4F]'
                          : 'bg-[#EFE2D1]/70 border-[#DFCBB3] text-[#2C1B10] hover:bg-[#EFE2D1]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span>{d.icon}</span>
                        <span className="text-[10px] font-bold text-[#2D6A4F]">{d.tip}</span>
                      </div>
                      <div className="text-xs font-bold truncate mt-1">{d.label}</div>
                    </button>
                  )
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'always', label: 'Recycle: Always' },
                  { id: 'often', label: 'Recycle: Often' },
                  { id: 'sometimes', label: 'Sometimes' },
                  { id: 'rarely', label: 'Rarely' },
                ].map(r => {
                  const isSelected = formData.recycling === r.id
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRecyclingSelect(r.id)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer truncate ${
                        isSelected
                          ? 'bg-[#2D6A4F] border-[#2D6A4F] text-[#FAF4EC]'
                          : 'bg-[#EFE2D1]/70 border-[#DFCBB3] text-[#2C1B10] hover:bg-[#EFE2D1]'
                      }`}
                    >
                      {r.label}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Primary Calculate Trigger Below Input Boxes */}
            <button
              type="button"
              onClick={handleCalculateFootprint}
              disabled={isSyncingApi}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSyncingApi ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : savedSuccess ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              <span>
                {needsRecalculate
                  ? 'Recalculate Impact & Save'
                  : calculatedSnapshot
                    ? 'Recalculate Impact & Save'
                    : 'Calculate Impact & Save'}
              </span>
            </button>
          </div>

          {/* RIGHT: RESULT PANEL (REVEALED AFTER CLICKING CALCULATE) */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            {!displayResult ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#2D6A4F] flex items-center justify-center mx-auto">
                  <CalcIcon className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-sm mx-auto">
                  <h3 className="text-lg font-extrabold text-[#2C1B10]">
                    Your Footprint Report Appears Here
                  </h3>
                  <p className="text-xs text-[#5F4533] leading-relaxed">
                    Adjust your transport, electricity, water, or diet options on the left box, then
                    click <strong>Calculate Impact &amp; Save</strong> to see your EcoScore, CO₂
                    breakdown, and personalized reductions.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#EFE2D1] border border-[#DFCBB3] text-left text-xs space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#5F4533]">
                    Current Selected Inputs
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5F4533]">Car Travel:</span>
                    <span className="font-bold text-[#2C1B10]">
                      {formData.carMiles} {unitSystem}/wk
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5F4533]">Electricity:</span>
                    <span className="font-bold text-[#2D6A4F]">{formData.electricity} kWh/mo</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5F4533]">Diet &amp; Recycling:</span>
                    <span className="font-bold text-[#2C1B10] capitalize">
                      {formData.diet} • {formData.recycling}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#E6D6C3] pb-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                    <Gauge className="w-4 h-4" />
                    <span>EcoScore &amp; Impact Result</span>
                  </div>
                  <span className={`text-xs font-bold ${displayResult.ratingColor}`}>
                    {displayResult.rating}
                  </span>
                </div>

                {needsRecalculate && (
                  <div className="p-2.5 rounded-xl bg-[#F3E2C7] border border-[#D7B98E] text-[#7C441E] text-xs font-semibold flex items-center justify-between gap-2">
                    <span>Inputs changed — click Recalculate on left to update result.</span>
                  </div>
                )}

                {savedSuccess && !needsRecalculate && (
                  <div className="p-2.5 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#1B4332] text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                    <span>Synced to Dashboard &amp; EcoAdvisor!</span>
                  </div>
                )}

                {/* Dial + Numbers */}
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative flex items-center justify-center shrink-0">
                    <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
                      <circle
                        cx="70"
                        cy="70"
                        r="58"
                        fill="none"
                        stroke="#EFE2D1"
                        strokeWidth="12"
                      />
                      <motion.circle
                        cx="70"
                        cy="70"
                        r="58"
                        fill="none"
                        stroke="#2D6A4F"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={gaugeCircumference}
                        initial={{ strokeDashoffset: gaugeCircumference }}
                        animate={{ strokeDashoffset: gaugeOffset }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                      />
                    </svg>
                    <div className="absolute text-center">
                      <div className="text-4xl font-black text-[#2C1B10] leading-none tabular-nums">
                        {displayResult.score}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#5F4533] mt-1">
                        / 100 pts
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1.5 border-b border-[#EFE2D1]">
                      <span className="text-[#5F4533]">Monthly Carbon</span>
                      <span className="font-bold text-[#2C1B10] tabular-nums">
                        {displayResult.carbon} kg CO₂
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-[#EFE2D1]">
                      <span className="text-[#5F4533]">Water Footprint</span>
                      <span className="font-bold text-[#2C1B10] tabular-nums">
                        {displayResult.water.toLocaleString()} L
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-[#EFE2D1]">
                      <span className="text-[#5F4533]">Electricity Used</span>
                      <span className="font-bold text-[#2C1B10] tabular-nums">
                        {displayResult.electricity} kWh
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[#5F4533]">Offset Trees Needed</span>
                      <span className="font-bold text-[#2D6A4F] tabular-nums">
                        🌳 {displayResult.treesNeeded} trees/mo
                      </span>
                    </div>
                  </div>
                </div>

                {/* Emissions Mix */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#5F4533]">
                    <span>Emissions Mix</span>
                    <span>Avg Baseline: 420 kg CO₂</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-[#EFE2D1]">
                    {displayResult.shares.map(item => (
                      <div
                        key={item.label}
                        style={{ width: `${item.pct}%` }}
                        className={`${item.color} h-full transition-all duration-300`}
                        title={`${item.label}: ${item.kg} kg (${item.pct}%)`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5F4533]">
                    {displayResult.shares.map(item => (
                      <span key={item.label} className="inline-flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${item.color}`} />
                        <span>
                          {item.label} <strong className="text-[#2C1B10]">{item.pct}%</strong>
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Benchmark Strip */}
                <div className="p-3 rounded-xl bg-[#EFE2D1] border border-[#DFCBB3] text-xs font-semibold flex items-center justify-between gap-2">
                  <span className="text-[#2C1B10]">
                    {displayResult.isGreener
                      ? `✅ ${displayResult.diffPercent}% cleaner than national avg`
                      : `⚠️ ${Math.abs(displayResult.diffPercent)}% above national avg`}
                  </span>
                  <span className="text-[#2D6A4F] tabular-nums">{displayResult.carbon} kg</span>
                </div>

                {/* Clear Action Plan to Boost EcoScore */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F4533] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#2D6A4F]" />
                      <span>Next Activities to Boost Score</span>
                    </div>
                    {displayResult.potentialScore > displayResult.score && (
                      <span className="px-2 py-0.5 rounded-full bg-[#DCEAD9] border border-[#AFC8AA] text-[10px] font-bold text-[#2D6A4F] tabular-nums">
                        Reach up to {displayResult.potentialScore}/100 pts
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {(displayResult.scoreBoostActions || []).map((action, idx) => (
                      <div
                        key={action.category + idx}
                        className="p-2.5 rounded-xl bg-[#EFE2D1]/70 border border-[#DFCBB3] flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-[#2D6A4F] text-[#FAF4EC] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2D6A4F]">
                                {action.category}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#2C1B10] leading-snug">
                              {action.title}
                            </div>
                            <div className="text-[11px] text-[#5F4533] leading-snug mt-0.5">
                              {action.detail}
                            </div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#DCEAD9] text-[#2D6A4F] text-[10px] font-extrabold shrink-0 whitespace-nowrap tabular-nums">
                          +{action.pts} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Share Action */}
                <button
                  type="button"
                  onClick={() => setWrappedOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#D7C4AE] text-[#2C1B10] font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>Share Eco-Wrapped Card (PNG / WhatsApp)</span>
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <EcoWrappedModal
        isOpen={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        score={(displayResult || computeImpact).score}
        rating={(displayResult || computeImpact).rating}
        carbon={(displayResult || computeImpact).carbon}
        water={(displayResult || computeImpact).water}
        streakDays={savedStreak}
        ecoPoints={savedPoints}
        squadName={savedSquad}
        monthlySavingsInr={billResult?.estimatedMonthlySavingsInr || 650}
      />
    </div>
  )
}

export default Calculator
