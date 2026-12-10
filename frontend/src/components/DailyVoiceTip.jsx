import { useEffect, useRef, useState } from 'react'
import { Volume2, Square, RefreshCw, Loader2 } from 'lucide-react'
import { getApiBase } from '../utils/api'

const DAILY_ECO_TIPS = [
  {
    id: 'ac-24',
    en: 'Set your AC to 24 degrees with a ceiling fan today to save roughly 6 percent electricity every hour.',
    te: 'ఈరోజు ఏసీని 24 డిగ్రీల వద్ద ఫ్యాన్‌తో కలిపి వాడితే గంటకు సుమారు 6 శాతం కరెంట్ ఆదా అవుతుంది.',
    tg: 'Eeroju AC ni 24 degrees lo petti ceiling fan use cheste hourly around 6 percent current save avutundi.',
  },
  {
    id: 'standby-plug',
    en: 'Switch off TV, Wi-Fi router, and microwave wall plugs at night to stop silent standby power drain.',
    te: 'రాత్రిపూట టీవీ, వై-ఫై రౌటర్, మైక్రోవేవ్ స్విచ్‌లు ఆపేస్తే వృథా కరెంట్ బిల్లు తగ్గుతుంది.',
    tg: 'Night padukune mundu TV, WiFi router, microwave plug off cheste standby bill easy ga thaggutundi.',
  },
  {
    id: 'water-aerators',
    en: 'Check leaking kitchen taps or add a ₹150 foam aerator to cut daily water waste in half.',
    te: 'వంటగది ట్యాప్ లీకేజీ ఆపి ₹150 ఎరేటర్ వాడితే రోజువారీ నీటి వృథా సగానికి తగ్గుతుంది.',
    tg: 'Kitchen tap leak check chesi 150 rupees aerator pedithe daily water waste half ki taggutundi.',
  },
  {
    id: 'metro-commute',
    en: 'Swap two short petrol bike rides this week for Metro or walking to save ₹300 and 5 kg CO₂.',
    te: 'ఈ వారం రెండు చిన్న బైక్ ప్రయాణాలకు బదులు మెట్రో లేదా నడక ఎంచుకుంటే ₹300 మరియు 5 కిలోల కార్బన్ ఆదా అవుతుంది.',
    tg: 'Ee week two short petrol bike rides badulu Metro or walk cheste 300 rupees mariyu 5 kg CO2 save chestaru.',
  },
]

const LANG_OPTIONS = [
  { id: 'en', label: 'EN' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'tg', label: 'Telugish' },
]

const getDefaultTipIndex = () => new Date().getDate() % DAILY_ECO_TIPS.length

const DailyVoiceTip = ({ compact = false }) => {
  const [tipIndex, setTipIndex] = useState(getDefaultTipIndex)
  const [lang, setLang] = useState('en')
  const [isLoading, setIsLoading] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [statusNote, setStatusNote] = useState('')
  const audioRef = useRef(null)
  const abortRef = useRef(null)

  const currentTip = DAILY_ECO_TIPS[tipIndex]
  const activeText = currentTip[lang] || currentTip.en

  const stopPlayback = () => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setIsLoading(false)
    setIsPlaying(false)
  }

  useEffect(() => () => stopPlayback(), [])

  const speakWithBrowserFallback = text => {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      setIsPlaying(false)
      setStatusNote('Voice preview text ready')
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN'
    utterance.onend = () => {
      setIsPlaying(false)
    }
    utterance.onerror = () => {
      setIsPlaying(false)
    }
    setIsPlaying(true)
    setStatusNote('Browser voice active')
    window.speechSynthesis.speak(utterance)
  }

  const handleTogglePlay = async () => {
    if (isPlaying || isLoading) {
      stopPlayback()
      setStatusNote('')
      return
    }

    setStatusNote('')
    setIsLoading(true)
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const resp = await fetch(`${getApiBase()}/api/voice/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: activeText,
          language: lang === 'te' ? 'te' : 'en',
        }),
        signal: controller.signal,
      })

      if (!resp.ok) {
        throw new Error(`Voice HTTP ${resp.status}`)
      }
      const data = await resp.json()
      if (!data?.audioFile || typeof Audio === 'undefined') {
        throw new Error('Audio stream unavailable')
      }

      const audio = new Audio(data.audioFile)
      audioRef.current = audio
      audio.onended = () => {
        audioRef.current = null
        setIsPlaying(false)
      }
      audio.onerror = () => {
        audioRef.current = null
        speakWithBrowserFallback(activeText)
      }

      setIsLoading(false)
      setIsPlaying(true)
      setStatusNote('Murf AI Voice')
      await audio.play()
    } catch (err) {
      if (err?.name === 'AbortError') {
        setIsLoading(false)
        setIsPlaying(false)
        return
      }
      setIsLoading(false)
      speakWithBrowserFallback(activeText)
    }
  }

  const handleCycleTip = () => {
    stopPlayback()
    setStatusNote('')
    setTipIndex(prev => (prev + 1) % DAILY_ECO_TIPS.length)
  }

  const handleLangChange = nextLang => {
    if (nextLang === lang) {
      return
    }
    stopPlayback()
    setStatusNote('')
    setLang(nextLang)
  }

  return (
    <div
      className={`rounded-2xl border border-[#CDB69A] bg-[#FAF4EC] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
      }`}
      aria-label="Today's Voice Eco-Tip"
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying || isLoading ? 'Stop voice eco tip' : "Play today's voice eco tip"}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            isPlaying
              ? 'bg-[#B45309] text-[#FAF4EC]'
              : 'bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC]'
          }`}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isPlaying ? (
            <Square className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
          <span>{isLoading ? 'Loading...' : isPlaying ? 'Stop' : "Today's Voice Tip"}</span>
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-[13px] text-[#2C1B10] font-medium leading-snug">
            {activeText}
          </p>
          {statusNote && (
            <span className="text-[10px] font-semibold text-[#2E5A36]">{statusNote}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
        <div className="inline-flex rounded-lg bg-[#EFE2D1] p-0.5 border border-[#D7C4AE]">
          {LANG_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleLangChange(opt.id)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                lang === opt.id
                  ? 'bg-[#FAF4EC] text-[#2D6A4F] shadow-xs'
                  : 'text-[#5F4533] hover:text-[#2C1B10]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCycleTip}
          title="Next eco tip"
          aria-label="Next daily eco tip"
          className="p-1.5 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#5F4533] border border-[#D7C4AE] transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

export default DailyVoiceTip
