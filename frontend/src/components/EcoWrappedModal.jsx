import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Download,
  Share2,
  Image as ImageIcon,
  Check,
  Flame,
  Sparkles,
  Leaf,
  Users,
} from 'lucide-react'

const EcoWrappedModal = ({
  isOpen,
  onClose,
  userName = 'Eco Champion',
  score = 82,
  rating = 'Good',
  carbon = 210,
  water = 4200,
  streakDays = 14,
  ecoPoints = 1850,
  squadName = 'Campus GreenSquad',
  monthlySavingsInr = 650,
}) => {
  const [displayName, setDisplayName] = useState(userName || 'Eco Champion')
  const [imageCopied, setImageCopied] = useState(false)
  const [shareStatus, setShareStatus] = useState('')
  const [isPreparingImage, setIsPreparingImage] = useState(false)

  const treesEquivalent = Math.max(1, Math.round((carbon || 180) / 21))
  const exploreLink = 'https://greenpulse-platform.vercel.app'
  const exploreCaption = `Explore GreenPulse AI to cut electricity bills, save CO₂ & earn a live 100-day plant: ${exploreLink}`
  const fileSlug = (displayName || 'eco-champion').toLowerCase().replace(/\s+/g, '-') || 'card'
  const fileName = `greenpulse-eco-wrapped-${fileSlug}.png`

  const buildCardCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return null
    }

    // Warm Coffee Latte Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350)
    bgGrad.addColorStop(0, '#EADBC8')
    bgGrad.addColorStop(1, '#DFCBB3')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, 1080, 1350)

    // Subtle decorative circles
    ctx.fillStyle = 'rgba(45, 106, 79, 0.08)'
    ctx.beginPath()
    ctx.arc(920, 180, 260, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(139, 79, 36, 0.08)'
    ctx.beginPath()
    ctx.arc(140, 1180, 240, 0, Math.PI * 2)
    ctx.fill()

    // Outer Card Frame
    ctx.fillStyle = '#F6EDE0'
    ctx.strokeStyle = '#CDB69A'
    ctx.lineWidth = 4
    roundRect(ctx, 72, 72, 936, 1206, 44)
    ctx.fill()
    ctx.stroke()

    // Header Badge
    ctx.fillStyle = '#2D6A4F'
    roundRect(ctx, 130, 135, 390, 58, 29)
    ctx.fill()
    ctx.fillStyle = '#FAF4EC'
    ctx.font = 'bold 24px Inter, sans-serif'
    ctx.fillText('GREENPULSE ECO-WRAPPED', 165, 173)

    // Name & Squad
    ctx.fillStyle = '#2C1B10'
    ctx.font = 'bold 58px Inter, sans-serif'
    ctx.fillText(displayName.slice(0, 22), 130, 280)

    ctx.fillStyle = '#5F4533'
    ctx.font = '600 28px Inter, sans-serif'
    ctx.fillText(`${squadName} • Sustainability Snapshot`, 130, 330)

    // Score Highlight Box
    ctx.fillStyle = '#2D6A4F'
    roundRect(ctx, 130, 385, 820, 230, 32)
    ctx.fill()

    ctx.fillStyle = '#DCEAD9'
    ctx.font = '600 26px Inter, sans-serif'
    ctx.fillText('PERSONAL ECOSCORE', 180, 445)

    ctx.fillStyle = '#FAF4EC'
    ctx.font = 'bold 96px Inter, sans-serif'
    ctx.fillText(`${score}/100`, 180, 555)

    ctx.fillStyle = '#DCEAD9'
    ctx.font = 'bold 34px Inter, sans-serif'
    ctx.fillText(`Rating: ${rating}`, 600, 540)

    // 4 Metric Tiles
    const tiles = [
      { label: 'MONTHLY CARBON', val: `${carbon} kg CO₂`, bg: '#EFE2D1', fg: '#2C1B10' },
      { label: 'ECOSNAP STREAK', val: `${streakDays} Days 🔥`, bg: '#F3E2C7', fg: '#92400E' },
      {
        label: 'EST. BILL SAVINGS',
        val: `₹${monthlySavingsInr}+/mo`,
        bg: '#DCEAD9',
        fg: '#1B4332',
      },
      {
        label: 'MONTHLY WATER',
        val: `${Number(water).toLocaleString()} L`,
        bg: '#EFE2D1',
        fg: '#2C1B10',
      },
    ]

    tiles.forEach((tile, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = 130 + col * 425
      const y = 655 + row * 210
      ctx.fillStyle = tile.bg
      ctx.strokeStyle = '#CDB69A'
      ctx.lineWidth = 2
      roundRect(ctx, x, y, 395, 180, 28)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#5F4533'
      ctx.font = 'bold 22px Inter, sans-serif'
      ctx.fillText(tile.label, x + 32, y + 58)

      ctx.fillStyle = tile.fg
      ctx.font = 'bold 44px Inter, sans-serif'
      ctx.fillText(tile.val, x + 32, y + 128)
    })

    // Footer Explore & Save Strip
    ctx.fillStyle = '#8B4F24'
    roundRect(ctx, 130, 1082, 820, 146, 24)
    ctx.fill()

    ctx.fillStyle = '#FAF4EC'
    ctx.font = 'bold 26px Inter, sans-serif'
    ctx.fillText(
      `🪴 ${ecoPoints.toLocaleString()} EcoPoints • ~${treesEquivalent} Trees/yr Offset Target`,
      166,
      1130
    )
    ctx.font = '500 21px Inter, sans-serif'
    ctx.fillStyle = '#F6EDE0'
    ctx.fillText('Cut your power bills, track CO₂ & earn a 100-day live plant:', 166, 1170)
    ctx.font = 'bold 23px Inter, sans-serif'
    ctx.fillStyle = '#DCEAD9'
    ctx.fillText(`Explore & Save → ${exploreLink}`, 166, 1206)

    return canvas
  }

  const getCardPngBlob = () =>
    new Promise(resolve => {
      const canvas = buildCardCanvas()
      if (!canvas) {
        resolve(null)
        return
      }
      canvas.toBlob(blob => resolve(blob), 'image/png')
    })

  const triggerPngDownload = blob => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = fileName
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleDownloadCard = async () => {
    const blob = await getCardPngBlob()
    if (!blob) {
      return
    }
    triggerPngDownload(blob)
    setShareStatus('Downloaded high-res PNG card image!')
  }

  const handleCopyImage = async () => {
    setShareStatus('')
    const blob = await getCardPngBlob()
    if (!blob) {
      return
    }
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })])
        setImageCopied(true)
        setShareStatus('PNG image copied! Paste (Ctrl+V) directly into any WhatsApp chat.')
        setTimeout(() => setImageCopied(false), 2500)
        return
      }
    } catch {
      // Fall back to download if clipboard image write is blocked
    }
    triggerPngDownload(blob)
    setShareStatus('Saved PNG card image so you can attach it anywhere.')
  }

  const handleWhatsAppImageShare = async () => {
    setIsPreparingImage(true)
    setShareStatus('')
    try {
      const blob = await getCardPngBlob()
      if (!blob) {
        return
      }

      const imageFile = new File([blob], fileName, { type: 'image/png' })

      // Mobile / Native Share Sheet with actual PNG file + clickable GreenPulse explore link
      if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
        try {
          await navigator.share({
            files: [imageFile],
            title: 'My GreenPulse Eco-Wrapped Card',
            text: exploreCaption,
          })
          setShareStatus('Shared PNG card image with GreenPulse link!')
          return
        } catch (err) {
          if (err?.name === 'AbortError') {
            return
          }
        }
      }

      // Desktop fallback: copy actual PNG image to clipboard + download PNG + open WhatsApp Web
      let copiedToClipboard = false
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })])
          copiedToClipboard = true
        }
      } catch {
        copiedToClipboard = false
      }

      triggerPngDownload(blob)
      window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer')
      setShareStatus(
        copiedToClipboard
          ? 'Card PNG image copied & downloaded! Press Ctrl+V in WhatsApp Web to send the image.'
          : 'Card PNG image downloaded! Drag or attach the PNG file in WhatsApp Web.'
      )
    } finally {
      setIsPreparingImage(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            className="glass-card max-w-lg w-full p-6 rounded-3xl border border-[#C3A888] bg-[#F6EDE0] relative shadow-2xl max-h-[92vh] overflow-y-auto space-y-5"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#5F4533] hover:text-[#2C1B10] transition cursor-pointer"
              aria-label="Close Eco-Wrapped modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#DCEAD9] text-[#1B4332] border border-[#AFC8AA]">
                <Sparkles className="w-3.5 h-3.5 text-[#2D6A4F]" /> Shareable PNG Impact Card
              </span>
              <h3 className="text-xl font-bold text-[#2C1B10] mt-2">
                Download &amp; Share Your Card Image
              </h3>
            </div>

            {/* Editable Name */}
            <div>
              <label className="block text-xs font-semibold text-[#5F4533] mb-1">
                Name on Card:
              </label>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                maxLength={28}
                className="w-full px-3.5 py-2 rounded-xl bg-[#EFE2D1] border border-[#CDB69A] text-sm font-semibold text-[#2C1B10] focus:outline-none focus:border-[#2D6A4F]"
                placeholder="Your Name"
              />
            </div>

            {/* Live Card Visual Preview */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#EADBC8] to-[#DFCBB3] border border-[#CDB69A] space-y-4 shadow-inner">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#2D6A4F] text-[#FAF4EC] text-[10px] font-bold tracking-wider uppercase">
                  GreenPulse Eco-Wrapped
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5F4533]">
                  <Users className="w-3.5 h-3.5 text-[#8B4F24]" />
                  {squadName}
                </span>
              </div>

              <div>
                <div className="text-xl font-extrabold text-[#2C1B10]">{displayName}</div>
                <div className="text-xs text-[#5F4533]">Personal Sustainability Snapshot</div>
              </div>

              <div className="rounded-xl p-4 bg-[#2D6A4F] text-[#FAF4EC] flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#DCEAD9] font-semibold">
                    EcoScore
                  </div>
                  <div className="text-3xl font-black">{score} / 100</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold px-3 py-1 rounded-full bg-white/15">
                    {rating}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
                  <div className="text-[10px] text-[#5F4533] font-semibold">MONTHLY CARBON</div>
                  <div className="text-sm font-bold text-[#2C1B10] mt-0.5">{carbon} kg CO₂</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F3E2C7] border border-[#D7B98E]">
                  <div className="text-[10px] text-[#5F4533] font-semibold">ECOSNAP STREAK</div>
                  <div className="text-sm font-bold text-[#92400E] mt-0.5 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> {streakDays} Days
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA]">
                  <div className="text-[10px] text-[#1B4332] font-semibold">EST. BILL SAVINGS</div>
                  <div className="text-sm font-bold text-[#1B4332] mt-0.5">
                    ₹{monthlySavingsInr}+/mo
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F6EDE0] border border-[#CDB69A]">
                  <div className="text-[10px] text-[#5F4533] font-semibold">ECOPOINTS</div>
                  <div className="text-sm font-bold text-[#8B4F24] mt-0.5 flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5 text-[#2D6A4F]" /> {ecoPoints.toLocaleString()} pts
                  </div>
                </div>
              </div>

              {/* Footer Explore & Save CTA Strip */}
              <div className="rounded-xl p-3.5 bg-[#8B4F24] text-[#FAF4EC] space-y-1">
                <div className="text-xs font-bold">
                  🪴 {ecoPoints.toLocaleString()} EcoPoints • ~{treesEquivalent} Trees/yr Offset
                  Target
                </div>
                <div className="text-[11px] text-[#F6EDE0]">
                  Cut power bills, track CO₂ &amp; earn a 100-day live plant:
                </div>
                <div className="text-[11px] font-bold text-[#DCEAD9] break-all">
                  Explore &amp; Save → {exploreLink}
                </div>
              </div>
            </div>

            {shareStatus && (
              <div className="p-3 rounded-xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#1B4332] text-xs font-semibold">
                ✅ {shareStatus}
              </div>
            )}

            {/* Share Image Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="py-2.5 px-4 rounded-xl bg-[#8B4F24] hover:bg-[#6F3D19] text-[#FAF4EC] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Download className="w-4 h-4" />
                Download PNG
              </button>
              <button
                type="button"
                onClick={handleWhatsAppImageShare}
                disabled={isPreparingImage}
                className="py-2.5 px-4 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                {isPreparingImage ? 'Preparing PNG...' : 'Share Image'}
              </button>
              <button
                type="button"
                onClick={handleCopyImage}
                className="py-2.5 px-4 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-[#2C1B10] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                {imageCopied ? (
                  <>
                    <Check className="w-4 h-4 text-[#2D6A4F]" />
                    Image Copied!
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4 text-[#2D6A4F]" />
                    Copy PNG
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export default EcoWrappedModal
