import { useState, useRef, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, X, Send, Sparkles, Maximize2, Loader2 } from 'lucide-react'

const STORAGE_MESSAGES_KEY = 'gpa_advisor_messages'
const STORAGE_LANG_KEY = 'gpa_advisor_lang'

const QUICK_PROMPTS = [
  { label: '⚡ Cut AC Bill', text: 'How can I reduce my monthly AC electricity bill?' },
  { label: '🚗 Save Petrol', text: 'I commute daily by bike/car, how do I cut fuel costs?' },
  { label: '🪴 100-Day Plant', text: 'How does the 100-day EcoSnap live plant reward work?' },
]

const FloatingEcoAdvisor = () => {
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) || 'en'
    } catch {
      return 'en'
    }
  })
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
      // fallback below
    }
    return [
      {
        id: 1,
        type: 'ai',
        lang: 'en',
        time: 'Just now',
        content:
          'Hey! 👋 Need a quick eco tip while browsing? Ask me about bills, fuel, solar, or streaks in English, తెలుగు, or Telugish!',
      },
    ]
  })

  const scrollRef = useRef(null)

  // Sync messages when modal opens or updates across pages
  useEffect(() => {
    if (isOpen) {
      try {
        const saved = localStorage.getItem(STORAGE_MESSAGES_KEY)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed)
          }
        }
        const savedLang = localStorage.getItem(STORAGE_LANG_KEY)
        if (savedLang) {
          setLanguage(savedLang)
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [isOpen])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isOpen, isSending])

  // Do not show floating widget when user is already on the full AI Advisor page
  if (location.pathname === '/ai-advisor') {
    return null
  }

  const persistMessages = nextMessages => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(nextMessages.slice(-40)))
    } catch {
      // ignore storage errors
    }
  }

  const handleLanguageChange = nextLang => {
    setLanguage(nextLang)
    try {
      localStorage.setItem(STORAGE_LANG_KEY, nextLang)
    } catch {
      // ignore storage errors
    }
  }

  const handleSend = async overrideText => {
    const queryText = (overrideText ?? input).trim()
    if (!queryText || isSending) {
      return
    }

    const userMsg = {
      id: Date.now(),
      type: 'user',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: queryText,
    }

    const updatedWithUser = [...messages, userMsg]
    setMessages(updatedWithUser)
    persistMessages(updatedWithUser)
    setInput('')
    setIsSending(true)

    try {
      const endpoint = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api/ai-advisor`
        : '/api/ai-advisor'

      const historyPayload = updatedWithUser.slice(-6).map(m => ({
        role: m.type === 'user' ? 'user' : 'assistant',
        content: m.content,
      }))

      const calcRaw = localStorage.getItem('gpa_calculator_summary')
      const calc = calcRaw ? JSON.parse(calcRaw) : {}
      const streakRaw = localStorage.getItem('gpa_streak_count')
      const squad = localStorage.getItem('gpa_squad_name')
      const planRaw = localStorage.getItem('gpa_whatif_plan')
      const plan = planRaw ? JSON.parse(planRaw) : null

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          language,
          history: historyPayload,
          userContext: {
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
          },
        }),
      })

      let replyContent =
        'Try setting your AC to 24°C with a ceiling fan to save ₹600–₹900/month, and log a daily EcoSnap on the Challenges page!'
      if (resp.ok) {
        const data = await resp.json()
        if (data.message) {
          replyContent = data.message
        }
      }

      const aiMsg = {
        id: Date.now() + 1,
        type: 'ai',
        lang: language,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: replyContent,
      }
      const nextMsgs = [...updatedWithUser, aiMsg]
      setMessages(nextMsgs)
      persistMessages(nextMsgs)
    } catch {
      const fallbackMsg = {
        id: Date.now() + 1,
        type: 'ai',
        lang: language,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content:
          'I can only assist with GreenPulse AI sustainability, utility bill savings, carbon footprints, and EcoSnap streaks. Please check that the backend is running and ask an eco question!',
      }
      const nextMsgs = [...updatedWithUser, fallbackMsg]
      setMessages(nextMsgs)
      persistMessages(nextMsgs)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            className="mb-3 w-[340px] sm:w-[380px] h-[470px] rounded-2xl bg-[#F6EDE0] border border-[#C3A888] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-[#DFCBB3] border-b border-[#C5AC8D] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#2D6A4F] text-[#FAF4EC]">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#2C1B10] leading-tight">
                    Ask EcoAdvisor
                  </div>
                  <div className="text-[10px] font-semibold text-[#2D6A4F]">
                    Live Companion • Any Page
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Link
                  to="/ai-advisor"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-[#F6EDE0] hover:bg-[#EFE2D1] text-[#5F4533] hover:text-[#2C1B10] border border-[#CDB69A] transition"
                  title="Open Full Voice AI Advisor"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-[#F6EDE0] hover:bg-[#EFE2D1] text-[#5F4533] hover:text-[#2C1B10] border border-[#CDB69A] transition cursor-pointer"
                  aria-label="Close EcoAdvisor"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Language Switcher Strip */}
            <div className="px-3 py-2 bg-[#EFE2D1] border-b border-[#CDB69A] flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F4533]">
                Language:
              </span>
              <div className="flex items-center gap-1">
                {[
                  { id: 'en', label: 'English' },
                  { id: 'te', label: 'తెలుగు' },
                  { id: 'telugish', label: 'Telugish' },
                ].map(l => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleLanguageChange(l.id)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      language === l.id
                        ? 'bg-[#2D6A4F] text-[#FAF4EC]'
                        : 'bg-[#F6EDE0] text-[#5F4533] hover:text-[#2C1B10] border border-[#CDB69A]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 p-3 overflow-y-auto space-y-3">
              {messages.slice(-10).map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                      msg.type === 'user'
                        ? 'bg-[#8B4F24] text-[#FAF4EC]'
                        : 'bg-[#EFE2D1] border border-[#CDB69A] text-[#2C1B10]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex items-center gap-2 text-xs text-[#5F4533]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2D6A4F]" />
                  <span>EcoAdvisor is thinking...</span>
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="px-3 py-1.5 border-t border-[#E3D1BA] flex gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map(q => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => handleSend(q.text)}
                  className="shrink-0 px-2.5 py-1 rounded-full bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-[10px] font-semibold text-[#2C1B10] cursor-pointer transition"
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-2.5 bg-[#DFCBB3] border-t border-[#C5AC8D] flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                placeholder={`Ask in ${language === 'te' ? 'తెలుగు' : language === 'telugish' ? 'Telugish' : 'English'}...`}
                className="flex-1 px-3 py-2 rounded-xl bg-[#F6EDE0] border border-[#CDB69A] text-xs text-[#2C1B10] placeholder-[#5F4533] focus:outline-none focus:border-[#2D6A4F]"
              />
              <button
                type="button"
                disabled={!input.trim() || isSending}
                onClick={() => handleSend()}
                className="p-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] disabled:opacity-50 cursor-pointer transition"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(prev => !prev)}
        className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] font-bold text-xs sm:text-sm shadow-xl border border-[#AFC8AA]/40 cursor-pointer"
        aria-label="Toggle EcoAdvisor Chat"
      >
        <Bot className="w-5 h-5" />
        <span>{isOpen ? 'Close Chat' : 'Ask EcoAdvisor'}</span>
        {!isOpen && <Sparkles className="w-3.5 h-3.5 text-[#F6EDE0]" />}
      </motion.button>
    </div>
  )
}

export default FloatingEcoAdvisor
