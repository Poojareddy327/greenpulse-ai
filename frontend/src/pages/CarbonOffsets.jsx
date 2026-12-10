import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  TreePine,
  Wind,
  Sun,
  Droplets,
  CheckCircle,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Award,
  Sparkles,
  Download,
  X,
  Leaf,
  ShieldCheck,
  Info,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { saveOffsetPledgeToServer } from '../utils/api'

const OFFSET_STORAGE_KEY = 'gpa_offset_pledges'
const INR_PER_USD = 84
const POINTS_PER_TON = 2000 // 500 EcoPoints = 0.25 ton CO2 (Free!)

const PROJECT_CATEGORIES = [
  { id: 'all', label: 'All Projects' },
  { id: 'trees', label: 'Trees & Lakes' },
  { id: 'energy', label: 'Solar & LED' },
  { id: 'waste', label: 'Biogas & Compost' },
]

const INDIAN_PROJECTS = [
  {
    id: 1,
    category: 'trees',
    icon: TreePine,
    name: 'Haritha Haram Tree Plantation',
    location: 'Hyderabad & Telangana Districts',
    type: 'Local Tree Planting',
    priceInrPerTon: 950,
    howItWorks:
      'Plants native Neem, Banyan, and fruit saplings along campuses, roadsides, and farmer fields.',
    impactMetric: '1 ton CO₂ = ~40 trees planted & cared for',
    verified: 'Verified Community Plantation',
    coBenefit: '+More shade, cooler streets & groundwater recharge',
    officialUrl: 'https://forests.telangana.gov.in/',
    officialLabel: 'Telangana Forest Dept (Haritha Haram)',
    image: '🌳',
  },
  {
    id: 2,
    category: 'energy',
    icon: Sun,
    name: 'School & Village Rooftop Solar',
    location: 'Telangana & Andhra Pradesh',
    type: 'Clean Solar Power',
    priceInrPerTon: 1100,
    howItWorks:
      'Installs rooftop solar panels on rural schools and community halls to cut coal & diesel use.',
    impactMetric: '1 ton CO₂ = ~1,200 units (kWh) clean solar power',
    verified: 'Clean Solar Standard',
    coBenefit: '+Free daytime electricity for classrooms & fans',
    officialUrl: 'https://pmsuryaghar.gov.in/',
    officialLabel: 'PM Surya Ghar (MNRE)',
    image: '☀️',
  },
  {
    id: 3,
    category: 'waste',
    icon: Droplets,
    name: 'Village Biogas & Waste Composting',
    location: 'Nalgonda & Guntur Villages',
    type: 'Clean Cooking & Compost',
    priceInrPerTon: 1050,
    howItWorks:
      'Turns wet kitchen & farm waste into clean biogas cooking fuel and organic manure instead of burning.',
    impactMetric: '1 ton CO₂ = ~600 kg waste turned into clean gas',
    verified: 'Rural Clean Cooking',
    coBenefit: '+Saves LPG cylinders & stops smoke pollution',
    officialUrl: 'https://gobardhan.sbm.gov.in/',
    officialLabel: 'GOBARdhan Portal (SBM-G)',
    image: '♻️',
  },
  {
    id: 4,
    category: 'energy',
    icon: Wind,
    name: 'LED Streetlights & Lake Greenery',
    location: 'Hyderabad & Municipal Towns',
    type: 'Energy Saving & Urban Lakes',
    priceInrPerTon: 1200,
    howItWorks:
      'Replaces old yellow streetlights with smart LEDs and plants wetland trees around local lakes.',
    impactMetric: '1 ton CO₂ = ~1,400 kWh electricity saved by LEDs',
    verified: 'Municipal Energy Efficiency',
    coBenefit: '+Lower town power bills & cleaner lake water',
    officialUrl: 'https://eeslindia.org/',
    officialLabel: 'EESL Street Lighting Programme',
    image: '💡',
  },
]

const OFFSET_BUNDLES = [
  {
    id: 'pkg-1',
    name: 'Starter Neutral Pack',
    subtitle: 'Great for 4–6 months of student travel',
    tons: 1,
    bundleInr: 950,
    popular: false,
    savingsInr: 0,
    project: INDIAN_PROJECTS[0],
  },
  {
    id: 'pkg-3',
    name: '1-Year Personal Neutral',
    subtitle: 'Covers average Indian urban footprint',
    tons: 3,
    bundleInr: 2650,
    popular: true,
    savingsInr: 200,
    project: INDIAN_PROJECTS[0],
  },
  {
    id: 'pkg-5',
    name: 'Family / Squad Impact',
    subtitle: 'Offset household AC, electricity & travel',
    tons: 5,
    bundleInr: 4250,
    popular: false,
    savingsInr: 500,
    project: INDIAN_PROJECTS[1],
  },
]

const CarbonOffsets = () => {
  const { user } = useAuth()
  const [currency, setCurrency] = useState('INR')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [cart, setCart] = useState([])
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [pledgeMode, setPledgeMode] = useState('ecopoints-redeem')
  const [redeemError, setRedeemError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeCertificate, setActiveCertificate] = useState(null)

  const [ecoPoints, setEcoPoints] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_eco_points')
      return saved !== null ? Number(JSON.parse(saved)) || 0 : 0
    } catch {
      return 0
    }
  })

  const [pledgeHistory, setPledgeHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(OFFSET_STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const userFootprint = useMemo(() => {
    try {
      const raw = localStorage.getItem('gpa_calculator_summary')
      const calc = raw ? JSON.parse(raw) : null
      const monthlyKg = Number(calc?.carbon) || 180
      const annualTons = Number(((monthlyKg * 12) / 1000).toFixed(2))
      const oneMonthTons = Math.max(0.1, Number((monthlyKg / 1000).toFixed(2)))
      return {
        hasCalculated: Boolean(calc?.carbon),
        monthlyKg,
        annualTons,
        oneMonthTons,
      }
    } catch {
      return { hasCalculated: false, monthlyKg: 180, annualTons: 2.16, oneMonthTons: 0.18 }
    }
  }, [])

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'all') {
      return INDIAN_PROJECTS
    }
    return INDIAN_PROJECTS.filter(p => p.category === selectedCategory)
  }, [selectedCategory])

  const formatMoney = inrAmount => {
    const val = Number(inrAmount) || 0
    if (currency === 'USD') {
      return `$${(val / INR_PER_USD).toFixed(2)}`
    }
    return `₹${Math.round(val).toLocaleString('en-IN')}`
  }

  const addProjectToCart = (project, tons, overrideTotalInr = null, customLabel = null) => {
    const cleanTons = Math.max(0.1, Number(Number(tons).toFixed(2)))
    const unitPriceInr = overrideTotalInr ? overrideTotalInr / cleanTons : project.priceInrPerTon
    const totalInr = Math.round(overrideTotalInr ?? project.priceInrPerTon * cleanTons)
    const cartKey = customLabel || `proj-${project.id}`

    setCart(prev => {
      const existing = prev.find(item => item.cartKey === cartKey)
      if (existing) {
        const nextTons = Number((existing.tons + cleanTons).toFixed(2))
        return prev.map(item =>
          item.cartKey === cartKey
            ? { ...item, tons: nextTons, totalInr: Math.round(nextTons * unitPriceInr) }
            : item
        )
      }
      return [
        ...prev,
        {
          cartKey,
          projectId: project.id,
          name: customLabel ? `${project.name} — ${customLabel}` : project.name,
          image: project.image,
          tons: cleanTons,
          unitPriceInr,
          totalInr,
        },
      ]
    })
  }

  const updateCartItemTons = (cartKey, deltaTons) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.cartKey !== cartKey) {
            return item
          }
          const nextTons = Number((item.tons + deltaTons).toFixed(2))
          if (nextTons <= 0) {
            return null
          }
          return { ...item, tons: nextTons, totalInr: Math.round(nextTons * item.unitPriceInr) }
        })
        .filter(Boolean)
    )
  }

  const removeFromCart = cartKey => {
    setCart(prev => prev.filter(item => item.cartKey !== cartKey))
  }

  const totalCartTons = Number(cart.reduce((sum, item) => sum + item.tons, 0).toFixed(2))
  const totalCartInr = Math.round(cart.reduce((sum, item) => sum + item.totalInr, 0))
  const cartPointsCost = Math.max(50, Math.round(totalCartTons * POINTS_PER_TON))
  const canRedeemWithPoints = ecoPoints >= cartPointsCost

  const totalPledgedTons = Number(
    pledgeHistory.reduce((sum, item) => sum + (Number(item.tonsOffset) || 0), 0).toFixed(2)
  )
  const remainingAnnualTons = Number(
    Math.max(0, userFootprint.annualTons - totalPledgedTons).toFixed(2)
  )
  const neutralityPct = Math.min(
    100,
    Math.round((totalPledgedTons / Math.max(0.1, userFootprint.annualTons)) * 100)
  )
  const afterCartRemaining = Number(Math.max(0, remainingAnnualTons - totalCartTons).toFixed(2))

  const handleConfirmPledge = async () => {
    if (cart.length === 0) {
      return
    }
    setRedeemError('')
    const isRedeem = pledgeMode === 'ecopoints-redeem'
    if (isRedeem && ecoPoints < cartPointsCost) {
      setRedeemError(
        `You need ${cartPointsCost - ecoPoints} more EcoPoints for this basket. Earn +50 pts per EcoSnap in Challenges, or choose Partner Preview.`
      )
      return
    }

    setIsSubmitting(true)
    const projectNames = cart.map(item => `${item.name} (${item.tons}t)`).join(', ')
    const localCode = `GP-OFF-${String(Date.now()).slice(-6)}`
    const effectiveAmountInr = isRedeem ? 0 : totalCartInr
    let finalRecord = {
      id: Date.now(),
      certificateCode: localCode,
      projectNames,
      tonsOffset: totalCartTons,
      amountInr: effectiveAmountInr,
      mode: pledgeMode,
      pointsSpent: isRedeem ? cartPointsCost : 0,
      createdAt: new Date().toISOString(),
    }

    try {
      const serverResp = await saveOffsetPledgeToServer({
        projectNames,
        tonsOffset: totalCartTons,
        amountInr: effectiveAmountInr,
        mode: pledgeMode,
        pointsSpent: isRedeem ? cartPointsCost : 0,
      })
      if (serverResp?.pledge) {
        finalRecord = serverResp.pledge
      }
      if (isRedeem) {
        const nextPoints =
          serverResp?.remainingEcoPoints !== null && serverResp?.remainingEcoPoints !== undefined
            ? serverResp.remainingEcoPoints
            : Math.max(0, ecoPoints - cartPointsCost)
        setEcoPoints(nextPoints)
        try {
          localStorage.setItem('gpa_eco_points', JSON.stringify(nextPoints))
        } catch {
          // ignore storage errors
        }
      }
    } finally {
      const nextHistory = [finalRecord, ...pledgeHistory]
      setPledgeHistory(nextHistory)
      try {
        localStorage.setItem(OFFSET_STORAGE_KEY, JSON.stringify(nextHistory))
      } catch {
        // ignore storage errors
      }
      setCart([])
      setCheckoutOpen(false)
      setActiveCertificate(finalRecord)
      setIsSubmitting(false)
    }
  }

  const downloadCertificatePng = cert => {
    if (!cert) {
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1000
    canvas.height = 620
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#FAF4EC'
    ctx.fillRect(0, 0, 1000, 620)
    ctx.strokeStyle = '#2D6A4F'
    ctx.lineWidth = 10
    ctx.strokeRect(24, 24, 952, 572)

    ctx.fillStyle = '#2D6A4F'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('GREENPULSE AI • VERIFIED CARBON OFFSET CERTIFICATE', 70, 95)

    ctx.fillStyle = '#5F4533'
    ctx.font = '18px sans-serif'
    ctx.fillText(`Certificate ID: ${cert.certificateCode}`, 70, 138)
    ctx.fillText(`Date: ${new Date(cert.createdAt).toLocaleDateString()}`, 700, 138)

    ctx.fillStyle = '#2C1B10'
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText(`Issued to: ${user?.name || 'GreenPulse Member'}`, 70, 215)

    ctx.fillStyle = '#DCEAD9'
    ctx.fillRect(70, 255, 860, 150)
    ctx.fillStyle = '#1B4332'
    ctx.font = 'bold 46px sans-serif'
    ctx.fillText(`${cert.tonsOffset} Tons CO₂ Neutralized`, 105, 325)
    ctx.font = '20px sans-serif'
    const valueLabel =
      cert.mode === 'ecopoints-redeem' || cert.amountInr === 0
        ? `Redeemed Free with ${cert.pointsSpent || Math.round(cert.tonsOffset * POINTS_PER_TON)} EcoPoints`
        : `Partner Sponsor Model: ₹${Math.round(cert.amountInr).toLocaleString('en-IN')}`
    ctx.fillText(
      `Equivalent to ~${Math.round(cert.tonsOffset * 40)} trees nurtured • ${valueLabel}`,
      105,
      370
    )

    ctx.fillStyle = '#2C1B10'
    ctx.font = '18px sans-serif'
    ctx.fillText('Supported Climate Project(s):', 70, 455)
    ctx.fillStyle = '#5F4533'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText(cert.projectNames.slice(0, 78), 70, 488)

    ctx.fillStyle = '#2D6A4F'
    ctx.font = 'italic 16px sans-serif'
    ctx.fillText(
      'Logged in GreenPulse AI Sustainability Ledger • https://greenpulse-platform.vercel.app',
      70,
      555
    )

    const link = document.createElement('a')
    link.download = `${cert.certificateCode}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="min-h-screen py-8 px-4 bg-[#EADBC8]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header + Currency Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#DCEAD9] text-[#2D6A4F] border border-[#AFC8AA] text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Indian Climate Projects</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2C1B10]">
            <span className="text-[#2D6A4F]">Carbon Offset</span> Marketplace
          </h1>
          <p className="text-sm text-[#5F4533] max-w-xl mx-auto">
            Balance unavoidable travel &amp; power CO₂ via local Indian projects—or redeem your
            EcoPoints for free.
          </p>

          <div className="inline-flex items-center rounded-xl bg-[#FAF4EC] border border-[#CDB69A] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setCurrency('INR')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                currency === 'INR' ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'text-[#5F4533]'
              }`}
            >
              ₹ INR (India)
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                currency === 'USD' ? 'bg-[#2D6A4F] text-[#FAF4EC]' : 'text-[#5F4533]'
              }`}
            >
              $ USD (Global)
            </button>
          </div>
        </motion.div>

        {/* Crisp 3-Step Strip */}
        <div className="grid sm:grid-cols-3 gap-3 text-xs text-[#2C1B10]">
          <div className="p-3.5 rounded-xl bg-[#F6EDE0] border border-[#DFCBB3] flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>
              <strong>1. Busy Schedule?</strong> Balance 1.5–3.5t yearly CO₂ here anytime.
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6EDE0] border border-[#DFCBB3] flex items-center gap-2.5">
            <Leaf className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>
              <strong>2. EcoPoints or Sponsor:</strong> Redeem EcoPoints free (₹0) or pick a project.
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6EDE0] border border-[#DFCBB3] flex items-center gap-2.5">
            <Award className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>
              <strong>3. Instant Certificate:</strong> Hit 100% Net Zero &amp; download PNG.
            </span>
          </div>
        </div>

        {/* Live Footprint Sync & Carbon Neutrality Progress Card */}
        <div className="glass-card p-6 rounded-2xl border border-[#C3A888] bg-[#FAF4EC] grid md:grid-cols-3 gap-6 items-center">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
              Your Calculated Footprint
            </div>
            <div className="text-2xl font-extrabold text-[#2C1B10]">
              {userFootprint.annualTons} tons CO₂ / year
            </div>
            <div className="text-xs text-[#5F4533]">
              ({userFootprint.monthlyKg} kg/month{' '}
              {userFootprint.hasCalculated ? 'from Calculator' : 'default estimate'}) ·{' '}
              <Link to="/calculator" className="text-[#2D6A4F] font-semibold underline">
                Recalculate →
              </Link>
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCEAD9] text-[#2D6A4F] font-bold border border-[#AFC8AA]">
                🪙 {ecoPoints.toLocaleString()} EcoPoints Free Balance
              </span>
              <Link to="/challenges" className="text-[11px] font-semibold text-[#2D6A4F] underline">
                Earn +50/snap →
              </Link>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#2C1B10]">
              <span>Annual Neutrality Goal</span>
              <span className="text-[#2D6A4F]">
                {totalPledgedTons} / {userFootprint.annualTons} tons ({neutralityPct}%)
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#EFE2D1] overflow-hidden border border-[#DFCBB3]">
              <div
                className="h-full bg-[#2D6A4F] transition-all duration-500"
                style={{ width: `${neutralityPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#5F4533]">
              {remainingAnnualTons === 0
                ? '🎉 You have offset 100% of your calculated annual footprint!'
                : `Remaining to reach Net Zero this year: ${remainingAnnualTons} tons CO₂`}
            </p>
          </div>

          <div className="flex flex-wrap md:justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                addProjectToCart(
                  INDIAN_PROJECTS[0],
                  userFootprint.oneMonthTons,
                  null,
                  '1 Month Match'
                )
              }
              className="px-3.5 py-2.5 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-xs font-bold text-[#2C1B10] cursor-pointer transition"
            >
              + 1 Month ({userFootprint.oneMonthTons}t)
            </button>
            <button
              type="button"
              onClick={() =>
                addProjectToCart(
                  INDIAN_PROJECTS[0],
                  remainingAnnualTons > 0 ? remainingAnnualTons : userFootprint.annualTons,
                  null,
                  remainingAnnualTons > 0 ? 'Remaining Year Gap' : '1-Year Match'
                )
              }
              className="btn-primary text-xs py-2.5 px-4 cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>
                {remainingAnnualTons > 0
                  ? `Offset Remaining (${remainingAnnualTons}t)`
                  : `Match Full Year (${userFootprint.annualTons}t)`}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Cart / Checkout Bar */}
        {cart.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5 rounded-2xl border-2 border-[#2D6A4F] bg-[#FAF4EC] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DFCBB3] pb-3">
              <div className="flex items-start sm:items-center gap-2.5">
                <ShoppingCart className="w-5 h-5 text-[#2D6A4F] shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <div className="font-bold text-[#2C1B10] text-sm">
                    Selected Offset Basket: {totalCartTons} tons CO₂ (~
                    {Math.round(totalCartTons * 40)} trees / clean energy eq.)
                  </div>
                  <div className="text-xs text-[#5F4533]">
                    Free Redeem:{' '}
                    <strong className="text-[#2D6A4F]">
                      {cartPointsCost.toLocaleString()} EcoPoints (₹0)
                    </strong>{' '}
                    · Or Future Sponsor:{' '}
                    <strong className="text-[#2C1B10]">{formatMoney(totalCartInr)}</strong> · Left
                    after: <strong className="text-[#2C1B10]">{afterCartRemaining}t</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRedeemError('')
                  setPledgeMode(canRedeemWithPoints ? 'ecopoints-redeem' : 'partner-registry-demo')
                  setCheckoutOpen(true)
                }}
                className="btn-primary text-sm py-2.5 px-5 cursor-pointer shrink-0"
              >
                Redeem / Confirm Offset →
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {cart.map(item => (
                <div
                  key={item.cartKey}
                  className="p-3 rounded-xl bg-[#EFE2D1] border border-[#DFCBB3] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#2C1B10] truncate">
                      {item.image} {item.name}
                    </div>
                    <div className="text-[#5F4533]">
                      {item.tons} tons · <strong>{formatMoney(item.totalInr)}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartItemTons(item.cartKey, -0.25)}
                      className="p-1 rounded bg-[#FAF4EC] hover:bg-[#DFCBB3] cursor-pointer"
                      aria-label="Decrease tons"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCartItemTons(item.cartKey, 0.25)}
                      className="p-1 rounded bg-[#FAF4EC] hover:bg-[#DFCBB3] cursor-pointer"
                      aria-label="Increase tons"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      className="p-1 rounded text-red-700 hover:bg-red-100 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Quick Packages */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-center text-[#2C1B10]">
            Quick Carbon Offset Bundles
          </h2>
          <div className="grid md:grid-cols-3 gap-5 items-stretch">
            {OFFSET_BUNDLES.map((pkg, index) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`glass-card p-5 text-center bg-[#FAF4EC] flex flex-col justify-between ${
                  pkg.popular ? 'border-2 border-[#2D6A4F] shadow-md' : 'border border-[#CDB69A]'
                }`}
              >
                <div>
                  <div className="h-6 flex items-center justify-center mb-2">
                    {pkg.popular ? (
                      <span className="bg-[#2D6A4F] text-[#FAF4EC] px-3 py-0.5 rounded-full text-[11px] font-bold">
                        Most Popular
                      </span>
                    ) : (
                      <span className="bg-[#EFE2D1] text-[#5F4533] border border-[#CDB69A] px-3 py-0.5 rounded-full text-[11px] font-semibold">
                        {pkg.tons === 1 ? 'Starter Pack' : 'Best Value'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#5F4533] mb-1">
                    {pkg.name}
                  </div>
                  <div className="text-4xl font-black text-[#2D6A4F] mb-1">{pkg.tons}t</div>
                  <div className="text-xs text-[#5F4533] mb-2">{pkg.subtitle}</div>
                  <div className="text-[11px] font-semibold text-[#2C1B10] mb-3">
                    {pkg.project.name}
                  </div>
                </div>

                <div>
                  <div className="text-2xl font-extrabold text-[#2C1B10] mb-0.5">
                    {formatMoney(pkg.bundleInr)}
                  </div>
                  <div className="text-xs font-semibold text-[#2E5A36] mb-4">
                    {pkg.savingsInr > 0
                      ? `Saves ${formatMoney(pkg.savingsInr)}`
                      : 'Standard verified rate'}
                  </div>
                  <button
                    type="button"
                    onClick={() => addProjectToCart(pkg.project, pkg.tons, pkg.bundleInr, pkg.name)}
                    className={`w-full py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      pkg.popular
                        ? 'bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] shadow-sm'
                        : 'btn-primary py-2.5'
                    }`}
                  >
                    Select Bundle
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Verified Climate Projects with Category Filter */}
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#2C1B10]">
                Verified Indian Climate Projects
              </h2>
              <p className="text-xs text-[#5F4533]">
                Pick fractional credits (+0.25t, +0.5t, or +1t) across projects you want to support.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                    selectedCategory === cat.id
                      ? 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F]'
                      : 'bg-[#FAF4EC] text-[#5F4533] border-[#CDB69A] hover:bg-[#EFE2D1]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {filteredProjects.map((project, index) => {
              const Icon = project.icon
              return (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  className="glass-card p-6 bg-[#FAF4EC] border border-[#CDB69A] flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#EFE2D1] border border-[#DFCBB3] flex items-center justify-center text-3xl shrink-0">
                        {project.image}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                          <h3 className="text-lg font-bold text-[#2C1B10] truncate">
                            {project.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#5F4533]">{project.location}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <CheckCircle className="w-3.5 h-3.5 text-[#2E5A36]" />
                          <span className="text-xs font-semibold text-[#2E5A36]">
                            {project.verified}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[#5F4533] leading-relaxed">
                      <strong className="text-[#2C1B10]">How it works:</strong> {project.howItWorks}
                    </p>

                    <div className="bg-[#EFE2D1] rounded-xl p-3 space-y-1 text-xs">
                      <div className="font-bold text-[#2D6A4F]">{project.impactMetric}</div>
                      <div className="text-[#5F4533]">{project.coBenefit}</div>
                    </div>

                    {project.officialUrl && (
                      <a
                        href={project.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D6A4F] hover:text-[#1B4332] hover:underline transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Official Website: {project.officialLabel}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DFCBB3]">
                    <div>
                      <span className="text-2xl font-extrabold text-[#2D6A4F]">
                        {formatMoney(project.priceInrPerTon)}
                      </span>
                      <span className="text-xs text-[#5F4533]"> / ton CO₂</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[0.25, 0.5, 1].map(amount => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => addProjectToCart(project, amount)}
                          className="px-3 py-1.5 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-xs font-bold text-[#2C1B10] cursor-pointer transition"
                        >
                          +{amount}t
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Past Verified Offset Pledges & Certificates */}
        <div className="glass-card p-6 rounded-2xl border border-[#CDB69A] bg-[#FAF4EC] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-[#2C1B10] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#2D6A4F]" />
              <span>Your Carbon Offset Ledger ({pledgeHistory.length})</span>
            </h3>
            <span className="text-xs text-[#5F4533]">
              Saved to your profile · Instant certificate export
            </span>
          </div>

          {pledgeHistory.length === 0 ? (
            <div className="py-6 text-center text-sm text-[#5F4533]">
              No offset pledges recorded yet. Select a project or bundle above and confirm to
              generate your first Verified Offset Certificate!
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {pledgeHistory.map(pledge => (
                <div
                  key={pledge.id || pledge.certificateCode}
                  className="p-4 rounded-xl bg-[#EFE2D1] border border-[#DFCBB3] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1 text-xs">
                    <div className="font-bold text-[#2D6A4F]">{pledge.certificateCode}</div>
                    <div className="font-semibold text-[#2C1B10] truncate">
                      {pledge.projectNames}
                    </div>
                    <div className="text-[#5F4533]">
                      <strong>{pledge.tonsOffset} tons CO₂</strong> ·{' '}
                      {pledge.mode === 'ecopoints-redeem' || pledge.amountInr === 0
                        ? 'Redeemed via EcoPoints (₹0 Free)'
                        : `Partner Model (${formatMoney(pledge.amountInr)})`}{' '}
                      · {new Date(pledge.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadCertificatePng(pledge)}
                    className="px-3 py-2 rounded-lg bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Cert PNG</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirm Checkout Pledge Modal */}
      <AnimatePresence>
        {checkoutOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-md w-full p-6 rounded-2xl bg-[#FAF4EC] border border-[#CDB69A] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#DFCBB3] pb-3">
                <h3 className="text-lg font-bold text-[#2C1B10] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#2D6A4F]" />
                  Confirm Carbon Offset Pledge
                </h3>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#EFE2D1] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#EFE2D1] border border-[#DFCBB3] text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#5F4533]">Total Carbon Offset:</span>
                  <strong className="text-[#2D6A4F]">{totalCartTons} tons CO₂</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5F4533]">Equivalent Impact:</span>
                  <strong>~{Math.round(totalCartTons * 40)} trees / clean energy</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5F4533]">Your EcoPoints Balance:</span>
                  <strong className={canRedeemWithPoints ? 'text-[#2D6A4F]' : 'text-amber-700'}>
                    {ecoPoints.toLocaleString()} pts (Needs {cartPointsCost.toLocaleString()} pts)
                  </strong>
                </div>
              </div>

              {redeemError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-800 text-xs font-medium">
                  {redeemError}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <label className="block font-bold text-[#5F4533]">Choose How to Balance</label>
                <button
                  type="button"
                  onClick={() => {
                    setRedeemError('')
                    setPledgeMode('ecopoints-redeem')
                  }}
                  className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                    pledgeMode === 'ecopoints-redeem'
                      ? 'bg-[#DCEAD9] border-[#2D6A4F] text-[#1B4332]'
                      : 'bg-[#EFE2D1] border-[#DFCBB3] text-[#2C1B10]'
                  }`}
                >
                  <div className="font-bold flex items-center justify-between">
                    <span>🪙 Redeem Earned EcoPoints (100% Free!)</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2D6A4F] text-[#FAF4EC] text-[10px]">
                      ₹0 Paid
                    </span>
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    {canRedeemWithPoints
                      ? `Spend ${cartPointsCost.toLocaleString()} EcoPoints from your Challenges streak to neutralize ${totalCartTons}t CO₂.`
                      : `Need ${cartPointsCost - ecoPoints} more EcoPoints (log daily EcoSnaps in Challenges for +50 pts each).`}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRedeemError('')
                    setPledgeMode('partner-registry-demo')
                  }}
                  className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                    pledgeMode === 'partner-registry-demo'
                      ? 'bg-[#DCEAD9] border-[#2D6A4F] text-[#1B4332]'
                      : 'bg-[#EFE2D1] border-[#DFCBB3] text-[#2C1B10]'
                  }`}
                >
                  <div className="font-bold flex items-center justify-between">
                    <span>🏢 Sponsor Local NGO (Busy Schedule / CSR)</span>
                    <span className="text-[10px] font-bold text-[#5F4533]">
                      {formatMoney(totalCartInr)} (Demo)
                    </span>
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    For busy professionals or companies funding local tree/solar NGOs instead of
                    daily streaks (₹0 charged in prototype).
                  </div>
                </button>
              </div>

              {pledgeMode === 'ecopoints-redeem' && !canRedeemWithPoints && (
                <Link
                  to="/challenges"
                  className="block text-center text-xs font-bold text-[#2D6A4F] underline"
                >
                  Go to Challenges &amp; Earn More EcoPoints →
                </Link>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmPledge}
                className="btn-primary w-full py-3 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? 'Saving Offset Certificate...' : 'Confirm & Generate Certificate'}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Instant Certificate Modal */}
      <AnimatePresence>
        {activeCertificate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-md w-full p-6 rounded-2xl bg-[#FAF4EC] border-2 border-[#2D6A4F] text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#DCEAD9] text-[#2D6A4F] flex items-center justify-center mx-auto">
                <Leaf className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#2C1B10]">Carbon Offset Recorded! 🎉</h3>
              <p className="text-xs text-[#5F4533]">
                Certificate{' '}
                <strong className="text-[#2D6A4F]">{activeCertificate.certificateCode}</strong> is
                saved to your ledger for <strong>{activeCertificate.tonsOffset} tons CO₂</strong>.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => downloadCertificatePng(activeCertificate)}
                  className="btn-primary flex-1 py-2.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Certificate PNG
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCertificate(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-xs font-bold text-[#2C1B10] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default CarbonOffsets
