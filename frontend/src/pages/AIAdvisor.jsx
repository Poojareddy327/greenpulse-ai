import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Send,
  Sparkles,
  Mic,
  MicOff,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  MessageSquare,
  Volume2,
  VolumeX,
  Loader2,
  AlertCircle,
  Square,
  Activity,
  ShieldCheck,
  BookOpen,
} from 'lucide-react'

const INITIAL_MESSAGES = [
  {
    id: 1,
    type: 'ai',
    lang: 'en',
    time: 'Just now',
    content: `Hey! 👋 I'm your **GreenPulse EcoAdvisor**.\n\nYou can chat with me normally—like texting a friend! No stiff lectures or boring corporate reports. Ask me anything about cutting power bills, saving petrol, solar payback, food waste, or winning the 100-day real plant reward.\n\n*What's on your mind today?* 😊`,
    suggestions: [
      'How can I cut my AC power bill?',
      'I drive 20 km daily, how to save petrol?',
      'How does the 100-day plant reward work?',
      'Is rooftop solar worth the investment?',
    ],
  },
]

const STORAGE_MESSAGES_KEY = 'gpa_advisor_messages'
const STORAGE_LANG_KEY = 'gpa_advisor_lang'

const TOPIC_MODES = [
  {
    id: 'bill_cutter',
    label: '⚡ Bill Cutter',
    prompt: 'How can I reduce my monthly AC and home electricity bill?',
  },
  {
    id: 'commute_saver',
    label: '🚗 Commute Saver',
    prompt: 'I commute 20 km daily—how do I cut petrol cost and CO₂?',
  },
  {
    id: 'solar_roi',
    label: '☀️ Solar ROI',
    prompt: 'Is rooftop solar worth installing for an Indian home right now?',
  },
  {
    id: 'zero_waste',
    label: '🥗 Zero Waste',
    prompt: 'What are practical ways to stop food waste and single-use plastics?',
  },
]

const readUserEcoContext = () => {
  try {
    const calcRaw = localStorage.getItem('gpa_calculator_summary')
    const calc = calcRaw ? JSON.parse(calcRaw) : {}
    const streakRaw = localStorage.getItem('gpa_streak_count')
    const squad = localStorage.getItem('gpa_squad_name')
    const planRaw = localStorage.getItem('gpa_whatif_plan')
    const plan = planRaw ? JSON.parse(planRaw) : null
    return {
      ...calc,
      streakDays: streakRaw !== null ? JSON.parse(streakRaw) : 14,
      squadName: squad || 'Campus GreenSquad',
      whatIfPlan: plan
        ? {
            yearlySavingsInr: plan.yearlySavingsInr,
            yearlyCo2CutKg: plan.yearlyCo2CutKg,
            activeActions: plan.activeActions,
          }
        : null,
    }
  } catch {
    return null
  }
}

const AIAdvisor = () => {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) || 'en'
    } catch {
      return 'en'
    }
  })
  const [topicMode, setTopicMode] = useState(null)
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MESSAGES_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      }
    } catch {
      // fall back to initial greeting
    }
    return INITIAL_MESSAGES
  })
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [playingMessageId, setPlayingMessageId] = useState(null)
  const [loadingAudioId, setLoadingAudioId] = useState(null)

  // Voice Recording state
  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [voiceError, setVoiceError] = useState(null)

  const chatContainerRef = useRef(null)
  const inputRef = useRef(null)
  const audioRef = useRef(null)
  const audioUnlockedRef = useRef(false)
  const speechAbortRef = useRef(null)
  const speechRequestSeqRef = useRef(0)
  const speechTimeoutRef = useRef(null)
  const languageRef = useRef(language)
  const autoSpeakRef = useRef(autoSpeak)
  const handleSendRef = useRef(null)

  useEffect(() => {
    languageRef.current = language
  }, [language])

  useEffect(() => {
    autoSpeakRef.current = autoSpeak
  }, [autoSpeak])

  // MediaRecorder refs
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const animationFrameRef = useRef(null)

  // Auto-scroll inside chat container ONLY
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  // Persist chat history & language selection in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages.slice(-40)))
    } catch {
      // ignore storage errors
    }
  }, [messages])

  const handleLanguageChange = nextLang => {
    if (nextLang === language) {
      return
    }
    stopAudio()
    cancelRecording()
    setVoiceError(null)
    setLanguage(nextLang)
    try {
      localStorage.setItem(STORAGE_LANG_KEY, nextLang)
    } catch {
      // ignore storage errors
    }
  }

  // Cleanup audio and recording on unmount
  useEffect(() => {
    return () => {
      stopAudio()
      cancelRecording()
    }
  }, [])

  // Detect if text contains Telugu Unicode characters
  const isTeluguText = text => /[\u0C00-\u0C7F]/.test(text)

  // Stop currently playing Murf audio & abort any pending TTS fetch
  const stopAudio = () => {
    speechRequestSeqRef.current += 1
    if (speechAbortRef.current) {
      speechAbortRef.current.abort()
      speechAbortRef.current = null
    }
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current)
      speechTimeoutRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setPlayingMessageId(null)
    setLoadingAudioId(null)
  }

  // Synchronously prime a persistent HTMLAudioElement inside user gesture
  // so auto-speak succeeds even 10+ seconds later after AI + Murf respond
  const unlockAudioElement = () => {
    if (typeof Audio === 'undefined') {
      return null
    }
    if (!audioRef.current) {
      audioRef.current = new Audio()
    }
    if (!audioUnlockedRef.current) {
      try {
        const el = audioRef.current
        el.muted = true
        el.src =
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
        const p = el.play()
        if (p && typeof p.then === 'function') {
          p.then(() => {
            el.pause()
            el.currentTime = 0
            el.muted = false
            audioUnlockedRef.current = true
          }).catch(() => {
            el.muted = false
          })
        } else {
          el.muted = false
          audioUnlockedRef.current = true
        }
      } catch {
        audioRef.current.muted = false
      }
    }
    return audioRef.current
  }

  const speakWithBrowserFallback = (messageId, text, speechLang, seq) => {
    if (seq !== speechRequestSeqRef.current) {
      return false
    }
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setLoadingAudioId(null)
      setPlayingMessageId(null)
      return false
    }

    const cleaned = text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/[#_`]/g, '')
      .slice(0, 400)

    const utterance = new SpeechSynthesisUtterance(cleaned)
    utterance.lang = speechLang === 'te' ? 'te-IN' : 'en-IN'
    utterance.rate = 1.0
    utterance.onend = () => {
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
        speechTimeoutRef.current = null
      }
      setPlayingMessageId(null)
      setLoadingAudioId(null)
    }
    utterance.onerror = () => {
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
        speechTimeoutRef.current = null
      }
      setPlayingMessageId(null)
      setLoadingAudioId(null)
    }

    // Safety guard so playing state never sticks if browser drops onend
    speechTimeoutRef.current = setTimeout(() => {
      setPlayingMessageId(null)
      setLoadingAudioId(null)
    }, 20000)

    setPlayingMessageId(messageId)
    setLoadingAudioId(null)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    return true
  }

  // Play natural speech via Murf AI API (with unlocked audio element & native fallback)
  const playMurfSpeech = async (messageId, text, lang = language) => {
    if (playingMessageId === messageId) {
      stopAudio()
      return
    }

    stopAudio()
    const currentSeq = speechRequestSeqRef.current
    const controller = new AbortController()
    speechAbortRef.current = controller
    const audioEl = unlockAudioElement()
    setLoadingAudioId(messageId)

    const speechLang = isTeluguText(text) || lang === 'te' ? 'te' : 'en'

    try {
      const endpoint = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api/voice/speak`
        : '/api/voice/speak'

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          language: speechLang,
        }),
      })

      if (currentSeq !== speechRequestSeqRef.current) {
        return
      }

      if (!response.ok) {
        throw new Error('Speech synthesis failed')
      }

      const data = await response.json()
      if (currentSeq !== speechRequestSeqRef.current) {
        return
      }

      if (data.audioFile) {
        const audio = audioEl || new Audio()
        audioRef.current = audio
        audio.muted = false
        audio.src = data.audioFile
        setPlayingMessageId(messageId)
        setLoadingAudioId(null)

        audio.onended = () => {
          setPlayingMessageId(null)
        }
        audio.onerror = () => {
          setPlayingMessageId(null)
        }

        await audio.play()
        return
      }
      throw new Error('No audio file returned')
    } catch (err) {
      if (err?.name === 'AbortError' || currentSeq !== speechRequestSeqRef.current) {
        return
      }
      console.warn('Murf playback unavailable, using browser speech fallback:', err)
      if (!speakWithBrowserFallback(messageId, text, speechLang, currentSeq)) {
        setLoadingAudioId(null)
        setPlayingMessageId(null)
      }
    }
  }

  // ============================================================
  // Foolproof HTML5 MediaRecorder + Gemini Multimodal STT
  // Works across ALL browsers (Chrome, Edge, Brave, Firefox, Safari)
  // ============================================================
  const isValidTranscript = text => {
    const clean = (text || '').trim()
    if (!clean) {
      return false
    }
    if (/^[0\s:.,-]+$/.test(clean) || /^\d{1,2}:\d{2}(:\d{2})?(\.\d+)?$/.test(clean)) {
      return false
    }
    if (/^[[(].*(silence|inaudible|noise|blank|empty|music).*[\])]$/i.test(clean)) {
      return false
    }
    if (!/[A-Za-z\u0C05-\u0C6F]/.test(clean)) {
      return false
    }
    return clean.replace(/[^A-Za-z0-9\u0C05-\u0C6F]/g, '').length >= 2
  }

  const startRecording = async () => {
    stopAudio()
    setVoiceError(null)

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceError('Microphone recording is not supported in this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      streamRef.current = stream

      // Set up real-time audio volume visualizer with Web Audio API
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)()
        audioContextRef.current = audioCtx
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 64
        analyserRef.current = analyser
        const source = audioCtx.createMediaStreamSource(stream)
        source.connect(analyser)

        const dataArray = new Uint8Array(analyser.frequencyBinCount)
        const checkVolume = () => {
          if (!streamRef.current) {
            return
          }
          analyser.getByteFrequencyData(dataArray)
          let sum = 0
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i]
          }
          const avg = sum / dataArray.length
          const level = Math.min(100, Math.round((avg / 128) * 100))
          setAudioLevel(level)
          animationFrameRef.current = requestAnimationFrame(checkVolume)
        }
        checkVolume()
      } catch (e) {
        console.warn('AudioContext volume meter unavailable:', e)
      }

      // Check supported MIME type
      let mimeType = 'audio/webm'
      if (typeof MediaRecorder !== 'undefined') {
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          if (MediaRecorder.isTypeSupported('audio/mp4')) {
            mimeType = 'audio/mp4'
          } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
            mimeType = 'audio/ogg'
          } else {
            mimeType = ''
          }
        }
      }

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        // Clean up stream & audio context
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop())
          streamRef.current = null
        }
        if (audioContextRef.current) {
          try {
            audioContextRef.current.close()
          } catch {
            // ignore audio context close error
          }
          audioContextRef.current = null
        }
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
          animationFrameRef.current = null
        }
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }

        setIsRecording(false)
        setRecordingSeconds(0)
        setAudioLevel(0)

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })

        if (audioBlob.size < 1000) {
          setVoiceError('No clear speech detected in mic. Please speak clearly and try again.')
          return
        }

        // Convert audio to base64 & send to Gemini STT
        setIsTranscribing(true)
        try {
          const reader = new FileReader()
          reader.readAsDataURL(audioBlob)
          reader.onloadend = async () => {
            try {
              const base64Audio = reader.result.split(',')[1]
              const endpoint = import.meta.env.VITE_API_URL
                ? `${import.meta.env.VITE_API_URL}/api/voice/transcribe`
                : '/api/voice/transcribe'

              const resp = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  audio: base64Audio,
                  mimeType: audioBlob.type || 'audio/webm',
                  language: languageRef.current,
                }),
              })

              setIsTranscribing(false)
              if (resp.ok) {
                const data = await resp.json()
                const cleanedTranscript = (data.transcript || '').trim()
                if (isValidTranscript(cleanedTranscript)) {
                  if (handleSendRef.current) {
                    handleSendRef.current(cleanedTranscript)
                  }
                } else {
                  setVoiceError(
                    'No speech detected (silence only). Please speak clearly into your microphone.'
                  )
                }
              } else {
                setVoiceError('Voice processing failed. Please type your message.')
              }
            } catch (err) {
              setIsTranscribing(false)
              console.error('Transcription error:', err)
              setVoiceError('Transcription error: ' + err.message)
            }
          }
        } catch (err) {
          setIsTranscribing(false)
          console.error('File reading error:', err)
          setVoiceError('Could not process audio: ' + err.message)
        }
      }

      recorder.start(200)
      setIsRecording(true)
      setRecordingSeconds(0)

      timerRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 25) {
            stopRecording()
            return prev
          }
          return prev + 1
        })
      }, 1000)
    } catch (err) {
      console.error('Mic access error:', err)
      setIsRecording(false)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setVoiceError(
          'Microphone permission was denied! Click the lock icon in your browser URL bar and allow Microphone access.'
        )
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setVoiceError('No microphone found on your device. Please plug in or enable a microphone.')
      } else {
        setVoiceError(`Microphone error: ${err.message}`)
      }
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop()
      } catch (e) {
        console.error('Error stopping recorder:', e)
      }
    }
    // Unlock speaker element only AFTER mic stops so audio output doesn't glitch mic input
    unlockAudioElement()
  }

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.ondataavailable = null
        mediaRecorderRef.current.onstop = null
        mediaRecorderRef.current.stop()
      } catch {
        // ignore recorder stop error
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close()
      } catch {
        // ignore audio context close error
      }
      audioContextRef.current = null
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setIsRecording(false)
    setRecordingSeconds(0)
    setAudioLevel(0)
  }

  const toggleVoiceInput = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  // Format seconds into MM:SS
  const formatTime = seconds => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // ============================================================
  // In-Depth Conversational Response Generator (Fallback with Depth & GreenPulse Connection)
  // ============================================================
  const generateIntelligentResponse = rawInput => {
    const text = rawInput.toLowerCase().trim()
    const usesBro = text.includes('bro') || text.includes('dude')
    const broPrefix = usesBro ? 'Hey bro! ' : 'Hey there! '

    // 1. AC / Electricity Bills
    if (
      text.includes('ac') ||
      text.includes('electricity') ||
      text.includes('bill') ||
      text.includes('power')
    ) {
      return {
        content: `${broPrefix}Here is the whole story behind high power bills:\n\nSetting your AC to 18°C does NOT cool the room faster—it only forces the compressor into a continuous 100% duty cycle, burning massive units!\n\n**Here is what you should do:**\n1. **The 24°C + Ceiling Fan Rule:** Lock your AC at 24°C and run a ceiling fan on low speed. It feels identical to 20°C and saves **₹600–₹1,000 every single month**!\n2. **Kill Standby Vampire Power:** Turn off microwave, TV box, and charger wall switches when not in use. They leak 8–10% power 24/7.\n3. **GreenPulse Action:** Set your AC to 24°C tonight and log a quick EcoSnap on our **Challenges** page! Completing a 100-day streak gets a real live indoor plant delivered straight to your doorstep for free! 🪴`,
        suggestions: [
          'Is rooftop solar worth the investment?',
          'How can I save money on petrol?',
          'Check my Streak on Challenges page',
        ],
      }
    }

    // 2. Petrol / Commute
    if (
      text.includes('petrol') ||
      text.includes('diesel') ||
      text.includes('fuel') ||
      text.includes('commute') ||
      text.includes('bike') ||
      text.includes('car') ||
      text.includes('drive')
    ) {
      return {
        content: `${broPrefix}Here is the breakdown on fuel expenses:\n\nSudden rapid acceleration and aggressive braking in city traffic burns 20–25% extra fuel without getting you there any sooner. Also, quick cold trips under 2 km consume double the petrol because the engine never reaches its optimal temperature.\n\n**Practical Action Steps:**\n1. **Maintain the 45–55 km/h Sweet Spot:** Ride smoothly and change gears early rather than revving hard.\n2. **Check Tire Pressure Bi-Weekly:** Running 3–4 PSI below recommended pressure adds 5% fuel drag.\n3. **Transit 2 Days a Week:** Using public transit or carpooling just two days a week saves roughly **₹1,200 per month** in petrol!\n4. **Check Your Score:** Head over to our **Calculator** page and enter your daily kilometers to view your personalized carbon score!`,
        suggestions: [
          'Is an Electric Vehicle (EV) worth buying?',
          'Check carbon score on Calculator',
          'How to cut electricity bills',
        ],
      }
    }

    // 3. Rooftop Solar
    if (text.includes('solar') || text.includes('rooftop') || text.includes('panel')) {
      return {
        content: `Here is the real breakdown on rooftop solar:\n\nSolar isn't just an expense—it is one of the highest-yielding household investments available. A 3 kW rooftop solar setup eliminates 80–90% of your grid electricity bill permanently.\n\n**Costs and Returns:**\n• With the PM Surya Ghar national subsidy, total system cost pays for itself in savings in 3.5 to 4.5 years.\n• After payback, you get free clean power for the remaining 20+ years of panel life.\n• Net metering lets you feed excess midday energy back to the grid for zero bill cycles.\n• Listen to the 60-second audio summary on solar in our **Learning Hub** to get started!`,
        suggestions: [
          'How much does a 3 kW solar setup cost?',
          'Does solar work during power cuts?',
          'How to reduce AC electricity bills',
        ],
      }
    }

    // 4. Challenges / 100-Day Plant Streak
    if (
      text.includes('plant') ||
      text.includes('streak') ||
      text.includes('reward') ||
      text.includes('challenge') ||
      text.includes('100')
    ) {
      return {
        content: `Here is the story behind the GreenPulse **100-Day Live Plant Reward**! 🔥🪴\n\n• **What to do:** Complete one small eco-friendly habit every day (e.g. using a reusable bottle, setting AC to 24°C, planting a sapling, or taking public transit).\n• **Upload an EcoSnap:** Go to the **Challenges** page and upload a 5-second photo proof to maintain your daily flame streak.\n• **The 100-Day Grand Prize:** When you complete 100 consecutive streak days, GreenPulse delivers a **live potted indoor plant** (Snake plant or Jade plant) straight to your door for free! We also plant a permanent tree in your name with exact GPS coordinates! 🌲📦\n\nHead to the Challenges tab to log today's snap!`,
        suggestions: [
          'Go to Challenges page',
          'What are 3 easy daily habits?',
          'What happens if I miss a streak day?',
        ],
      }
    }

    // 5. Simple Greetings
    if (
      /^(hi|hello|hey|namaste|good morning|good evening|hii|yo|sup|how are you|ela unnav)/i.test(
        text
      )
    ) {
      return {
        content:
          language === 'telugish'
            ? `Hey bro! Bagunnanu! Nenu mee **GreenPulse EcoAdvisor** ni. Current bill tagginchadam, petrol save cheyadam, solar, leda 100-day plant streak gurinchi edaina adugu!`
            : language === 'te'
              ? `నమస్తే! నేను మీ **GreenPulse EcoAdvisor**. కరెంట్ బిల్ తగ్గించడం, పెట్రోల్ సేవ్ చేయడం, సోలార్, లేదా 100 రోజుల లైవ్ ప్లాంట్ స్ట్రీక్ గురించి ఏదైనా అడగండి!`
              : `${broPrefix}I'm your **GreenPulse EcoAdvisor**! Ask me anything about cutting electricity bills, saving petrol, rooftop solar, carbon footprints, or our 100-day live plant challenge.`,
        suggestions: [
          'How can I cut my AC power bill?',
          'How does the 100-day plant reward work?',
          'Is rooftop solar worth the investment?',
        ],
      }
    }

    // 6. General Eco / Water / Food / GreenPulse Platform keywords
    if (
      text.includes('water') ||
      text.includes('carbon') ||
      text.includes('footprint') ||
      text.includes('recycle') ||
      text.includes('plastic') ||
      text.includes('waste') ||
      text.includes('food') ||
      text.includes('fan') ||
      text.includes('geyser') ||
      text.includes('greenpulse') ||
      text.includes('squad') ||
      text.includes('calculator') ||
      text.includes('eco') ||
      text.includes('ev') ||
      text.includes('metro') ||
      text.includes('cycle')
    ) {
      return {
        content: `${broPrefix}Great sustainability question! Focusing on high-impact everyday habits saves both **money and CO₂** right away.\n\n1. **Cut Waste & Save Water:** Carry a steel water bottle to avoid disposable plastics and trim shower times to 5–7 minutes (saving ~1,200 liters monthly).\n2. **Track & Verify:** Check your exact footprint on the **Calculator** page, scan your electricity bill for instant rupee savings, and log daily EcoSnaps on **Challenges** toward the 100-day live plant reward!`,
        suggestions: [
          'How can I cut my AC power bill?',
          'Save money on fuel',
          '100-day plant reward',
        ],
      }
    }

    // Strict Domain Guardrail Refusal for Off-Topic Questions
    if (language === 'telugish') {
      return {
        content: `Arre bro, nenu **GreenPulse EcoAdvisor** ni! Nenu kevalam carbon footprint, current/petrol bills tagginchadam, solar, water saving, EcoSnap streaks, mariyu GreenPulse app gurinche help cheyagalanu.\n\nEe eco topics lo edaina adugu, full details tho chepta!`,
        suggestions: ['⚡ Cut AC Bill', '🪴 100-Day Plant Reward', '🧮 Footprint Tips'],
      }
    }

    if (language === 'te') {
      return {
        content: `క్షమించండి, నేను **GreenPulse EcoAdvisor** ను! నేను కేవలం కార్బన్ ఫుట్‌ప్రింట్, కరెంట్ మరియు పెట్రోల్ బిల్లులు తగ్గించడం, సోలార్, నీటి పొదుపు, మరియు GreenPulse యాప్ గురించి మాత్రమే సహాయం చేయగలను.\n\nదయచేసి పర్యావరణం లేదా ఎనర్జీ సేవింగ్ గురించి ఏదైనా అడగండి!`,
        suggestions: ['⚡ Cut AC Bill', '🪴 100-Day Plant Reward', '🧮 Footprint Tips'],
      }
    }

    return {
      content: `Hey! I'm the **GreenPulse EcoAdvisor**, focused strictly on sustainability, lowering electricity & fuel bills, carbon/water footprints, and GreenPulse AI features.\n\nI can't help with unrelated topics, so feel free to ask me anything about energy savings, eco-habits, or your 100-day EcoSnap streak!`,
      suggestions: ['⚡ Cut AC Bill', '🪴 100-Day Plant Reward', '🧮 Footprint Tips'],
    }
  }

  // Format message text
  const renderMessageContent = content => {
    if (!content) {
      return null
    }
    return content.split('\n').map((line, lIdx) => {
      const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g)
      const formattedParts = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="text-[#2C1B10] font-semibold">
              {part.slice(2, -2)}
            </strong>
          )
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return (
            <em key={pIdx} className="text-[#2E5A36] not-italic font-medium">
              {part.slice(1, -1)}
            </em>
          )
        }
        return part
      })

      if (line.trim() === '') {
        return <div key={lIdx} className="h-2" />
      }

      return (
        <div key={lIdx} className="min-h-[1.25rem]">
          {formattedParts}
        </div>
      )
    })
  }

  // Handle Send Message
  const handleSend = async messageText => {
    const textToSend = messageText || input
    if (!textToSend.trim() || isTyping) {
      return
    }

    stopAudio()
    unlockAudioElement()
    setVoiceError(null)

    const userMessage = {
      id: Date.now(),
      type: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: textToSend.trim(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsTyping(true)
    inputRef.current?.focus()

    // 1. Attempt to get dynamic Gemini response from backend
    try {
      const endpoint = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api/ai-advisor`
        : '/api/ai-advisor'

      const historyPayload = [...messages, userMessage].slice(-6).map(m => ({
        role: m.type === 'user' ? 'user' : 'assistant',
        content: m.content,
      }))

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          language,
          history: historyPayload,
          topicMode,
          userContext: readUserEcoContext(),
        }),
      })

      if (resp.ok) {
        const data = await resp.json()
        if (data.message) {
          const aiMessageId = Date.now() + 1
          const replyLang = isTeluguText(data.message) ? 'te' : language
          const aiMessage = {
            id: aiMessageId,
            type: 'ai',
            lang: replyLang,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            content: data.message,
            suggestions: [
              'How can I cut my AC bill?',
              'Save money on fuel',
              '100-day plant reward',
            ],
          }

          setMessages(prev => [...prev, aiMessage])
          setIsTyping(false)

          if (autoSpeakRef.current) {
            playMurfSpeech(aiMessageId, data.message, replyLang)
          }
          return
        }
      }
    } catch (err) {
      console.warn('Backend AI Advisor unreachable, using client generator:', err)
    }

    // Fallback to client generator if backend LLM not configured
    setTimeout(() => {
      const responseData = generateIntelligentResponse(textToSend)
      const aiMessageId = Date.now() + 1
      const aiMessage = {
        id: aiMessageId,
        type: 'ai',
        lang: language,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: responseData.content,
        suggestions: responseData.suggestions,
      }

      setMessages(prev => [...prev, aiMessage])
      setIsTyping(false)

      if (autoSpeakRef.current) {
        playMurfSpeech(aiMessageId, responseData.content, language)
      }
    }, 400)
  }

  handleSendRef.current = handleSend

  // Copy message text
  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Clear chat
  const handleClearChat = () => {
    stopAudio()
    cancelRecording()
    setVoiceError(null)
    const freshGreeting = [
      {
        id: Date.now(),
        type: 'ai',
        lang: language,
        time: 'Just now',
        content: `✨ Chat reset! Feel free to ask me anything in English, తెలుగు, or Telugish. What would you like to talk about?`,
        suggestions: [
          'How can I cut my AC bill?',
          'I drive 20 km daily, what can I do?',
          'How does the 100-day plant reward work?',
          'Is rooftop solar worth the investment?',
        ],
      },
    ]
    setMessages(freshGreeting)
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(freshGreeting))
    } catch {
      // ignore storage errors
    }
    inputRef.current?.focus()
  }

  const activeTopicObj = TOPIC_MODES.find(m => m.id === topicMode)
  const voiceStateTitle = isRecording
    ? 'Listening'
    : isTranscribing
      ? 'Transcribing'
      : isTyping
        ? 'Thinking'
        : playingMessageId
          ? 'Speaking'
          : 'Ready'

  const voiceStateSubtitle = isRecording
    ? `Recording ${formatTime(recordingSeconds)} — click Stop & Send when finished`
    : isTranscribing
      ? 'Converting your speech with Gemini AI...'
      : isTyping
        ? 'Preparing a practical eco breakdown...'
        : playingMessageId
          ? 'Murf voice playback is active'
          : 'Ready for your eco-question'

  return (
    <div className="min-h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)] lg:overflow-hidden bg-[#EADBC8] py-3 px-3 sm:px-5">
      <div className="h-full max-w-6xl mx-auto flex flex-col gap-3">
        {/* ============================================================ */}
        {/* MAIN 2-COLUMN SPLIT LAYOUT (FITS LAPTOP SCREEN WITHOUT SCROLL) */}
        {/* ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
          {/* LEFT SIDEBAR: LIVE VOICE SESSION & TOPIC FOCUS */}
          <aside className="lg:col-span-4 bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-sm min-h-0 overflow-y-auto">
            <div className="space-y-3">
              {/* Top Eyebrow + Shield Badge */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#5F4533]">
                  Live Voice Session
                </span>
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#DCEAD9] text-[#2D6A4F] border border-[#AFC8AA]"
                  title="Strict GreenPulse Sustainability Guardrail Active"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Bold Editorial Prompt Title */}
              <div>
                <h1 className="text-xl sm:text-[22px] font-extrabold text-[#2C1B10] leading-tight tracking-tight">
                  Ask one eco-question at a time.
                </h1>
                <p className="text-xs text-[#5F4533] leading-relaxed mt-1.5">
                  Answers in English, తెలుగు, or Telugish via Gemini &amp; Murf Voice.
                </p>
              </div>

              {/* Compact Language Selector */}
              <div className="inline-flex w-full rounded-xl bg-[#EFE2D1] p-1 border border-[#D7C4AE]">
                {[
                  { id: 'en', label: 'EN' },
                  { id: 'te', label: 'తెలుగు' },
                  { id: 'telugish', label: 'Telugish' },
                ].map(langOpt => (
                  <button
                    key={langOpt.id}
                    type="button"
                    onClick={() => handleLanguageChange(langOpt.id)}
                    className={`flex-1 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      language === langOpt.id
                        ? 'bg-[#2D6A4F] text-[#FAF4EC] shadow-sm'
                        : 'text-[#5F4533] hover:text-[#2C1B10]'
                    }`}
                  >
                    {langOpt.label}
                  </button>
                ))}
              </div>

              {/* VOICE STATE BOX */}
              <div className="bg-[#EFE2D1] border border-[#DFCBB3] rounded-xl p-3">
                <div className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#5F4533]">
                  Voice State
                </div>
                <div className="text-base font-extrabold text-[#2C1B10] mt-0.5 flex items-center gap-2">
                  <span>{voiceStateTitle}</span>
                  {(isRecording || playingMessageId) && (
                    <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-ping" />
                  )}
                </div>
                <div className="text-[11px] text-[#5F4533] mt-0.5">{voiceStateSubtitle}</div>
              </div>

              {/* TOPIC FOCUS BOX */}
              <div className="bg-[#DCEAD9]/65 border border-[#2D6A4F]/45 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
                    <BookOpen className="w-3.5 h-3.5 text-[#2D6A4F]" />
                    <span>{activeTopicObj ? activeTopicObj.label : 'Ask Anything Eco'}</span>
                  </div>
                  {activeTopicObj && (
                    <button
                      type="button"
                      onClick={() => setTopicMode(null)}
                      className="text-[11px] font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#375542] leading-snug">
                  {activeTopicObj
                    ? 'Focused session active. Switch pills below anytime.'
                    : 'Pick a focus or ask about bills, fuel, solar & streaks.'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_MODES.map(mode => {
                    const isSelected = topicMode === mode.id
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          const nextMode = isSelected ? null : mode.id
                          setTopicMode(nextMode)
                          if (!isSelected) {
                            setInput(mode.prompt)
                            inputRef.current?.focus()
                          }
                        }}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#2D6A4F] text-[#FAF4EC] border-[#2D6A4F]'
                            : 'bg-[#FAF4EC] text-[#2C1B10] border-[#AFC8AA] hover:bg-[#EFE2D1]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Strict Scope Disclaimer */}
            <p className="text-[10.5px] text-[#5F4533] leading-snug pt-2 border-t border-[#E6D6C3]">
              GreenPulse sustainability scope only. Off-topic queries are politely blocked.
            </p>
          </aside>

          {/* RIGHT MAIN PANEL: CONVERSATION AND INSIGHTS */}
          <section className="lg:col-span-8 bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl flex flex-col overflow-hidden shadow-sm h-[420px] lg:h-full min-h-0">
            {/* Conversation Header Bar */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#E3D1BA] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#2C1B10]">
                  Conversation and eco-insights
                </h2>
                <p className="text-[11px] text-[#5F4533]">
                  Answers appear here with Murf voice playback and saved history.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-[#5F4533] mr-1">
                  {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const nextAutoSpeak = !autoSpeak
                    setAutoSpeak(nextAutoSpeak)
                    if (!nextAutoSpeak) {
                      stopAudio()
                    } else {
                      unlockAudioElement()
                      const lastMsg = messages[messages.length - 1]
                      if (lastMsg && lastMsg.type === 'ai' && !isRecording && !isTyping) {
                        playMurfSpeech(lastMsg.id, lastMsg.content, lastMsg.lang || language)
                      }
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                    autoSpeak
                      ? 'bg-[#DCEAD9] text-[#1B4332] border-[#AFC8AA]'
                      : 'bg-[#EFE2D1] text-[#5F4533] border-[#D7C4AE]'
                  }`}
                  title={autoSpeak ? 'Murf Auto-Voice ON' : 'Murf Auto-Voice Muted'}
                >
                  {autoSpeak ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#2D6A4F]" />
                      <span>Speaker ON</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Speaker Muted</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClearChat}
                  className="p-1.5 px-2.5 rounded-lg bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#5F4533] hover:text-[#2C1B10] border border-[#D7C4AE] text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1"
                  title="Clear conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </div>
            </div>

            {/* Clean Editorial Scrollable Transcript */}
            <div
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5"
            >
              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {msg.type === 'user' ? (
                    <div className="max-w-[82%] sm:max-w-[72%] px-4 py-2.5 rounded-2xl bg-[#DCEAD9] border border-[#AFC8AA] text-[#1B4332] text-sm font-medium shadow-xs">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="w-full max-w-[94%] space-y-2.5">
                      <div className="text-sm text-[#2C1B10] leading-relaxed space-y-1">
                        {renderMessageContent(msg.content)}
                      </div>

                      {/* Subtle Inline Actions (Listen + Copy + Timestamp) */}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5F4533] pt-0.5">
                        <button
                          type="button"
                          onClick={() => playMurfSpeech(msg.id, msg.content, msg.lang || language)}
                          disabled={loadingAudioId === msg.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                            playingMessageId === msg.id
                              ? 'bg-[#DCEAD9] border-[#2D6A4F] text-[#1B4332] font-semibold'
                              : 'bg-[#EFE2D1] border-[#D7C4AE] hover:bg-[#DFCBB3] text-[#2C1B10]'
                          }`}
                        >
                          {loadingAudioId === msg.id ? (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin text-[#2D6A4F]" />
                              <span>Loading audio...</span>
                            </>
                          ) : playingMessageId === msg.id ? (
                            <>
                              <Volume2 className="w-3 h-3 text-[#2D6A4F] animate-pulse" />
                              <span>Speaking... (Stop)</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3 text-[#2D6A4F]" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#2D6A4F]" />
                              <span className="text-[#2D6A4F] font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <span className="opacity-65">{msg.time}</span>
                      </div>

                      {/* Clickable Follow-Up Pills */}
                      {msg.suggestions && msg.suggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.suggestions.map((sugg, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => handleSend(sugg)}
                              className="text-[11px] py-1 px-3 rounded-full bg-[#EFE2D1] hover:bg-[#DCEAD9] border border-[#D7C4AE] hover:border-[#2D6A4F] text-[#2C1B10] transition inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-[#2D6A4F]" />
                              <span>{sugg}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#5F4533]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2D6A4F]" />
                  <span>EcoAdvisor is preparing your answer...</span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ============================================================ */}
        {/* BOTTOM DOCKED VOICE & TEXT COMPOSER BAR (MATCHES SCREENSHOT)  */}
        {/* ============================================================ */}
        {voiceError && (
          <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{voiceError}</span>
            </div>
            <button
              type="button"
              onClick={() => setVoiceError(null)}
              className="font-bold px-1.5 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        <div className="bg-[#FAF4EC] border border-[#D7C4AE] rounded-2xl p-2.5 sm:p-3 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3 shrink-0">
          {/* Left Compact Equalizer + Status Label */}
          <div className="flex items-center gap-3 md:w-40 shrink-0 px-2">
            <div className="flex items-center gap-1 h-6">
              {[10, 16, 22, 14, 24, 18, 12, 16].map((baseH, idx) => {
                const isLive = isRecording || isTranscribing || Boolean(playingMessageId)
                const barHeight = isRecording
                  ? Math.max(6, baseH * 0.45 + audioLevel * 0.14)
                  : isLive
                    ? baseH * 0.75
                    : 5
                return (
                  <motion.span
                    key={idx}
                    animate={
                      isLive
                        ? {
                            height: [
                              `${Math.max(5, barHeight * 0.4)}px`,
                              `${barHeight}px`,
                              `${Math.max(5, barHeight * 0.5)}px`,
                            ],
                          }
                        : { height: '5px' }
                    }
                    transition={
                      isLive
                        ? {
                            repeat: Infinity,
                            duration: 0.45 + (idx % 3) * 0.12,
                            delay: idx * 0.05,
                          }
                        : { duration: 0.2 }
                    }
                    className={`w-1 rounded-full ${isLive ? 'bg-[#2D6A4F]' : 'bg-[#C5AC8D]'}`}
                  />
                )
              })}
            </div>
            <span className="text-xs font-semibold text-[#5F4533]">{voiceStateTitle}</span>
          </div>

          {/* Right Input Row + Action Row */}
          <div className="flex-1 space-y-2">
            {/* Input + Send Row */}
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                placeholder={
                  isRecording
                    ? 'Listening... speak clearly, then click Stop & Send'
                    : isTranscribing
                      ? 'Transcribing speech with Gemini AI...'
                      : 'Ask an eco, electricity bill, petrol, solar, or EcoSnap question...'
                }
                className="flex-1 bg-[#FFFFFF]/80 border border-[#D7C4AE] rounded-xl px-3.5 py-2 text-sm text-[#2C1B10] placeholder-[#8A6D56] focus:outline-none focus:border-[#2D6A4F] transition-colors"
              />
              <button
                type="button"
                disabled={!input.trim() || isTyping || isRecording}
                onClick={() => handleSend()}
                aria-label="Send Message"
                className={`p-2.5 px-3.5 rounded-xl border transition flex items-center justify-center shrink-0 ${
                  input.trim() && !isTyping && !isRecording
                    ? 'bg-[#2D6A4F] hover:bg-[#1B4332] border-[#2D6A4F] text-[#FAF4EC] cursor-pointer shadow-sm'
                    : 'bg-[#EFE2D1] border-[#D7C4AE] text-[#8A6D56] cursor-not-allowed'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Controls Row: Mic + Language Select Left | End/Stop Right */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {/* Mic + Waveform Grouped Control */}
                <div className="inline-flex items-center rounded-xl bg-[#EFE2D1] border border-[#D7C4AE] overflow-hidden">
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    disabled={isTranscribing}
                    className={`px-3 py-2 flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${
                      isRecording
                        ? 'bg-[#2D6A4F] text-[#FAF4EC]'
                        : isTranscribing
                          ? 'opacity-60 cursor-wait text-[#5F4533]'
                          : 'text-[#5F4533] hover:bg-[#DFCBB3]'
                    }`}
                    title={
                      isRecording
                        ? 'Mic ON — Listening... Click to Stop & Send'
                        : 'Mic Off — Click to Turn Mic ON & Speak'
                    }
                  >
                    {isTranscribing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#2D6A4F]" />
                        <span>Processing...</span>
                      </>
                    ) : isRecording ? (
                      <>
                        <Mic className="w-4 h-4 animate-pulse" />
                        <span>Mic ON</span>
                        <Activity className="w-3.5 h-3.5 animate-pulse" />
                      </>
                    ) : (
                      <>
                        <MicOff className="w-4 h-4" />
                        <span>Mic Off</span>
                      </>
                    )}
                  </button>

                  <select
                    value={language}
                    onChange={e => handleLanguageChange(e.target.value)}
                    aria-label="Select Voice Language"
                    className="bg-[#DFCBB3]/70 border-l border-[#D7C4AE] px-2.5 py-2 text-xs font-semibold text-[#2C1B10] focus:outline-none cursor-pointer"
                  >
                    <option value="en">EN</option>
                    <option value="te">తెలుగు</option>
                    <option value="telugish">Telugish</option>
                  </select>
                </div>

                {/* Quick Mode Focus Shortcut Icon */}
                <button
                  type="button"
                  onClick={() => inputRef.current?.focus()}
                  className="p-2 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#D7C4AE] text-[#2C1B10] transition cursor-pointer"
                  title="Type question"
                >
                  <MessageSquare className="w-4 h-4 text-[#2D6A4F]" />
                </button>
              </div>

              {/* Right Terracotta Action Pill (matches screenshot bottom-right button) */}
              <div className="flex items-center gap-2">
                {isRecording ? (
                  <>
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] text-xs font-bold uppercase tracking-wider shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      Stop &amp; Send
                    </button>
                    <button
                      type="button"
                      onClick={cancelRecording}
                      className="px-3.5 py-2 rounded-xl bg-[#9F3E30] hover:bg-[#843226] text-[#FAF4EC] text-xs font-bold uppercase tracking-wider shadow-sm transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : playingMessageId ? (
                  <button
                    type="button"
                    onClick={stopAudio}
                    className="px-4 py-2 rounded-xl bg-[#9F3E30] hover:bg-[#843226] text-[#FAF4EC] text-xs font-bold uppercase tracking-wider shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    Stop Voice
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    className="px-4 py-2 rounded-xl bg-[#9F3E30] hover:bg-[#843226] text-[#FAF4EC] text-xs font-bold uppercase tracking-wider shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    End Session
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIAdvisor
