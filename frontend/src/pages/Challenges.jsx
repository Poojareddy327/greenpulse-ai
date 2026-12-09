import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trophy,
  Target,
  CheckCircle,
  Clock,
  Award,
  Users,
  Flame,
  Camera,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  Gift,
  Leaf,
  TreePine,
  Package,
  Upload,
  X,
  ArrowRight,
  RefreshCw,
  Check,
  Lock,
  ChevronRight,
  Video,
  Image as ImageIcon,
  RefreshCcw,
  Share2,
  Copy,
  Plus,
  History,
  Trash2,
} from 'lucide-react'
import EcoWrappedModal from '../components/EcoWrappedModal'
import {
  deleteSnapPhotoFromServer,
  getApiBase,
  getAuthHeaders,
  syncProgressToServer,
} from '../utils/api'

const Challenges = () => {
  const [activeTab, setActiveTab] = useState('streaks')
  const [streakCount, setStreakCount] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_streak_count')
      return saved !== null ? JSON.parse(saved) : 14
    } catch {
      return 14
    }
  })
  const [isStreakCompletedToday, setIsStreakCompletedToday] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_streak_today')
      return saved !== null ? JSON.parse(saved) : false
    } catch {
      return false
    }
  })
  const [freezeCount, setFreezeCount] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_streak_freeze')
      return saved !== null ? JSON.parse(saved) : 1
    } catch {
      return 1
    }
  })
  const [ecoPoints, setEcoPoints] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_eco_points')
      return saved !== null ? JSON.parse(saved) : 1850
    } catch {
      return 1850
    }
  })

  // Snap Camera Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedDimension, setSelectedDimension] = useState('plastic')
  const [inputMode, setInputMode] = useState('camera') // 'camera' | 'upload' | 'presets'
  const [isCameraLive, setIsCameraLive] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [plantModalOpen, setPlantModalOpen] = useState(false)
  const [autoDetectEnabled, setAutoDetectEnabled] = useState(true)
  const [liveDetection, setLiveDetection] = useState(null)
  const [wrappedOpen, setWrappedOpen] = useState(false)
  const [previousModalOpen, setPreviousModalOpen] = useState(false)
  const [squadName, setSquadName] = useState(() => {
    try {
      return localStorage.getItem('gpa_squad_name') || 'Campus GreenSquad'
    } catch {
      return 'Campus GreenSquad'
    }
  })
  const [customSquadInput, setCustomSquadInput] = useState('')
  const [squadInviteCopied, setSquadInviteCopied] = useState(false)

  const videoRef = useRef(null)
  const fileInputRef = useRef(null)
  const liveScanBusyRef = useRef(false)

  // Dimensions of practical daily eco actions
  const dimensions = [
    {
      id: 'plastic',
      name: 'Zero Single-Use Plastic',
      icon: '🥤',
      example: 'Steel/copper bottle, cloth tote bag, or reusable cup',
      co2: '0.35 kg',
      sampleImg:
        'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80',
      sampleLabel: 'Stainless Steel Water Bottle on Desk',
    },
    {
      id: 'commute',
      name: 'Green Mobility / Commute',
      icon: '🚲',
      example: 'Bicycle handlebars, walking sneakers, or metro/bus ticket',
      co2: '1.20 kg',
      sampleImg:
        'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=600&q=80',
      sampleLabel: 'Bicycle Commute to Work',
    },
    {
      id: 'food',
      name: 'Zero Food Waste / Eco Meal',
      icon: '🍱',
      example: 'Clean plate after meal, plant-based bowl, or homemade lunchbox',
      co2: '0.85 kg',
      sampleImg:
        'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
      sampleLabel: 'Plant-Based Zero-Waste Lunch',
    },
    {
      id: 'energy',
      name: 'Power Saving & Nature Care',
      icon: '⚡',
      example: 'Working with daylight, AC at 24°C, or watering balcony plants',
      co2: '0.60 kg',
      sampleImg:
        'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=600&q=80',
      sampleLabel: 'Tending to Balcony Plants',
    },
  ]

  const captureIdeas = [
    {
      title: 'Steel / Copper Bottle',
      hint: 'Refill instead of plastic',
      icon: '🥤',
      dimId: 'plastic',
      img: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Cloth Tote / Jute Bag',
      hint: 'Carry for groceries',
      icon: '🛍️',
      dimId: 'plastic',
      img: 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Bicycle / Walk Trip',
      hint: 'Pedal or walk short hops',
      icon: '🚲',
      dimId: 'commute',
      img: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Metro / Bus Commute',
      hint: 'Show transit pass or ride',
      icon: '🚌',
      dimId: 'commute',
      img: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Home Tiffin / Eco Bowl',
      hint: 'Plant meal in steel box',
      icon: '🍱',
      dimId: 'food',
      img: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Zero Food Waste Plate',
      hint: 'Finish meal cleanly',
      icon: '🥗',
      dimId: 'food',
      img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Watering Home Plants',
      hint: 'Reuse RO/rinse water',
      icon: '🪴',
      dimId: 'energy',
      img: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Daylight Study / No AC',
      hint: 'Curtains open, fan on',
      icon: '☀️',
      dimId: 'energy',
      img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=240&q=80',
    },
  ]

  // Start Live Webcam Stream
  const startLiveCamera = async () => {
    setCameraError(null)
    setIsCameraLive(false)
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API is not supported in this browser. Please use file upload.')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(e => console.warn('Video play error:', e))
      }
      setIsCameraLive(true)
    } catch (err) {
      console.warn('Webcam access error:', err)
      setCameraError(
        'Camera access was not granted or no camera was found. You can upload an image or choose one of the demo snapshots below.'
      )
      setIsCameraLive(false)
    }
  }

  // Stop Webcam Stream
  const stopLiveCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject
      const tracks = stream.getTracks()
      tracks.forEach(track => track.stop())
      videoRef.current.srcObject = null
    }
    setIsCameraLive(false)
    setLiveDetection(null)
  }

  // Call Backend Gemini Vision Verification API
  const verifyImageWithVision = async (imageSource, dimensionHint = 'auto') => {
    const endpoint = `${getApiBase()}/api/ecosnap/verify`

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        image: imageSource,
        dimension: dimensionHint,
      }),
    })

    if (!resp.ok) {
      throw new Error(`Vision API error (${resp.status})`)
    }
    return resp.json()
  }

  // Capture Photo from Live Webcam
  const captureLivePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
      const preDetected = liveDetection?.verified ? liveDetection : null
      stopLiveCamera()
      setPhotoPreview(dataUrl)
      if (preDetected) {
        if (preDetected.category) {
          setSelectedDimension(preDetected.category)
        }
        const matchedDim = dimensions.find(d => d.id === preDetected.category)
        setScanResult({
          verified: true,
          matchScore: `${preDetected.confidence ?? 95}%`,
          detectedItem: preDetected.detectedItem,
          co2Saved: preDetected.co2Saved || matchedDim?.co2 || '0.50 kg',
          feedback: preDetected.feedback,
          timestamp: 'Live Camera Auto-Detected',
        })
      } else {
        runAiVerification(dataUrl, 'auto')
      }
    }
  }

  // Manage Camera on modal open / mode change
  useEffect(() => {
    if (modalOpen && inputMode === 'camera' && !photoPreview) {
      startLiveCamera()
    } else {
      stopLiveCamera()
    }
    return () => {
      stopLiveCamera()
    }
  }, [modalOpen, inputMode, photoPreview])

  // Live Camera Auto-Detect Loop (scans frame directly while aiming camera)
  useEffect(() => {
    if (
      !modalOpen ||
      inputMode !== 'camera' ||
      !isCameraLive ||
      photoPreview ||
      !autoDetectEnabled
    ) {
      return undefined
    }

    const runLiveFrameScan = async () => {
      if (liveScanBusyRef.current || !videoRef.current || videoRef.current.readyState < 2) {
        return
      }
      liveScanBusyRef.current = true
      setLiveDetection(prev => ({
        ...(prev || {}),
        scanning: true,
      }))
      try {
        const video = videoRef.current
        const canvas = document.createElement('canvas')
        canvas.width = 480
        canvas.height = 360
        const ctx = canvas.getContext('2d')
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const frameDataUrl = canvas.toDataURL('image/jpeg', 0.65)
        const result = await verifyImageWithVision(frameDataUrl, 'auto')
        if (result.verified && result.category) {
          setSelectedDimension(result.category)
        }
        setLiveDetection({
          scanning: false,
          verified: Boolean(result.verified),
          detectedItem: result.detectedItem,
          category: result.category,
          confidence: result.confidence,
          co2Saved: result.co2Saved,
          feedback: result.feedback,
        })
      } catch (err) {
        console.warn('Live frame scan failed:', err)
        setLiveDetection({
          scanning: false,
          verified: false,
          detectedItem: 'Live AI offline',
          feedback: 'Tap shutter button to verify snapshot.',
        })
      } finally {
        liveScanBusyRef.current = false
      }
    }

    const initialTimer = setTimeout(runLiveFrameScan, 900)
    const interval = setInterval(runLiveFrameScan, 3500)

    return () => {
      clearTimeout(initialTimer)
      clearInterval(interval)
    }
  }, [modalOpen, inputMode, isCameraLive, photoPreview, autoDetectEnabled])

  // Initial demo snaps
  const defaultSnaps = [
    {
      id: 1,
      day: 14,
      date: 'Today, 9:15 AM',
      dimension: 'Zero Single-Use Plastic',
      icon: '🥤',
      image:
        'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=500&q=80',
      caption: 'Filled up my 1L copper bottle before leaving home! 💧',
      co2Saved: '0.35 kg CO₂',
      status: 'Verified Real Proof',
    },
    {
      id: 2,
      day: 13,
      date: 'Yesterday, 8:40 AM',
      dimension: 'Green Mobility / Commute',
      icon: '🚲',
      image:
        'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=500&q=80',
      caption: 'Pedaled 4 km to university today instead of a cab 🚲',
      co2Saved: '1.20 kg CO₂',
      status: 'Verified Real Proof',
    },
    {
      id: 3,
      day: 12,
      date: '2 days ago, 1:20 PM',
      dimension: 'Zero Food Waste / Eco Meal',
      icon: '🍱',
      image:
        'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80',
      caption: 'Clean plate club! 100% finished without throwing anything away 🌱',
      co2Saved: '0.85 kg CO₂',
      status: 'Verified Real Proof',
    },
    {
      id: 4,
      day: 11,
      date: '3 days ago, 6:00 PM',
      dimension: 'Power Saving & Nature Care',
      icon: '⚡',
      image:
        'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=500&q=80',
      caption: 'Watered my terrace jade and snake plants with recycled water 🪴',
      co2Saved: '0.60 kg CO₂',
      status: 'Verified Real Proof',
    },
  ]

  // Past EcoSnap Gallery (persisted so latest snap always appears on first load)
  const [snapTimeline, setSnapTimeline] = useState(() => {
    try {
      const saved = localStorage.getItem('gpa_snap_timeline')
      return saved ? JSON.parse(saved) : defaultSnaps
    } catch {
      return defaultSnaps
    }
  })

  // Active Challenges
  const activeChallenges = [
    {
      id: 1,
      title: 'Plastic-Free Week',
      description: 'Avoid single-use plastics for 7 consecutive days',
      progress: 4,
      goal: 7,
      points: 250,
      participants: 1250,
      icon: '🌊',
      color: 'blue',
    },
    {
      id: 2,
      title: 'Zero Food Waste Sprint',
      description: 'Compost scraps and finish every meal without waste',
      progress: 5,
      goal: 10,
      points: 300,
      participants: 890,
      icon: '🍎',
      color: 'green',
    },
    {
      id: 3,
      title: 'Energy Saver Challenge',
      description: 'Reduce home electricity usage by 20% for 30 days',
      progress: 15,
      goal: 30,
      points: 400,
      participants: 2100,
      icon: '⚡',
      color: 'yellow',
    },
  ]

  // Completed Challenges
  const completedChallenges = [
    {
      id: 4,
      title: 'Water Conservation Hero',
      description: 'Saved over 500L of water with bucket baths & aerators',
      points: 200,
      completedDate: '2024-05-20',
      icon: '💧',
    },
    {
      id: 5,
      title: 'Public Transport Champion',
      description: 'Used metro and bus for 14 continuous days',
      points: 350,
      completedDate: '2024-05-15',
      icon: '🚌',
    },
  ]

  // Milestones Ladder
  const milestones = [
    {
      days: 7,
      title: 'Bronze Eco Spark',
      reward: 'Flame Master Badge & +250 Points',
      icon: '🥉',
      unlocked: true,
      current: false,
    },
    {
      days: 30,
      title: 'Silver Planet Guardian',
      reward: 'Digital Sustainability Certificate + 2 Freezes',
      icon: '🥈',
      unlocked: false,
      current: true,
    },
    {
      days: 60,
      title: 'Gold Nature Blazer',
      reward: 'Organic Bamboo Kit & Exclusive GreenPulse Merch',
      icon: '🥇',
      unlocked: false,
      current: false,
    },
    {
      days: 100,
      title: '100-DAY GRAND EARTH CHAMPION',
      reward:
        '🪴 Real Live Indoor Plant Delivered to Doorstep + 🌳 Tree Planted in Your Name (GPS Cert)',
      icon: '👑',
      unlocked: false,
      current: false,
      isGrand: true,
    },
  ]

  // Handle Photo selection from camera/file
  const handlePhotoSelect = e => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        stopLiveCamera()
        setPhotoPreview(reader.result)
        runAiVerification(reader.result, selectedDimension)
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle Quick Sample Photo Test
  const handleSelectSample = (sampleUrl, dimId) => {
    stopLiveCamera()
    setPhotoPreview(sampleUrl)
    runAiVerification(sampleUrl, dimId || selectedDimension)
  }

  // Real Gemini Vision AI Verification
  const runAiVerification = async (imageSource, dimHint) => {
    const targetImg = imageSource || photoPreview
    if (!targetImg) return

    setIsScanning(true)
    setScanResult(null)
    try {
      const result = await verifyImageWithVision(targetImg, dimHint || selectedDimension)
      if (result.verified && result.category) {
        setSelectedDimension(result.category)
      }
      const matchedDim = dimensions.find(d => d.id === (result.category || selectedDimension))
      setScanResult({
        verified: Boolean(result.verified),
        matchScore: `${result.confidence ?? 0}%`,
        detectedItem: result.detectedItem || matchedDim?.name || 'Sustainable Action',
        co2Saved: result.co2Saved || matchedDim?.co2 || '0.50 kg',
        feedback: result.feedback || '',
        timestamp: result.source ? `Gemini Vision (${result.source})` : 'AI Vision Check',
      })
    } catch (err) {
      console.warn('EcoSnap AI verification error:', err)
      setScanResult({
        verified: false,
        matchScore: '0%',
        detectedItem: 'Vision Service Offline',
        co2Saved: '0.00 kg',
        feedback: 'Could not reach the AI Vision server. Check backend connection and tap Retake.',
        timestamp: 'Offline',
      })
    } finally {
      setIsScanning(false)
    }
  }

  // Confirm and Post Snap
  const handlePostSnap = () => {
    if (!scanResult?.verified) {
      return
    }

    const newDay = streakCount + 1
    const newPoints = ecoPoints + 50
    setStreakCount(newDay)
    setIsStreakCompletedToday(true)
    setEcoPoints(newPoints)

    const currentDim = dimensions.find(d => d.id === selectedDimension) || dimensions[0]
    const snapId = Date.now()
    const newSnap = {
      id: snapId,
      day: newDay,
      date: 'Just now',
      dimension: currentDim?.name,
      icon: currentDim?.icon,
      image: currentDim?.sampleImg,
      capturedImage: photoPreview,
      caption: `Day ${newDay} EcoSnap completed! Verified real-life action 🌿`,
      co2Saved: `${currentDim?.co2} CO₂`,
      status: 'Verified Real Proof',
    }

    const updatedSnaps = [newSnap, ...snapTimeline]
    setSnapTimeline(updatedSnaps)

    try {
      localStorage.setItem('gpa_streak_count', JSON.stringify(newDay))
      localStorage.setItem('gpa_streak_today', JSON.stringify(true))
      localStorage.setItem('gpa_eco_points', JSON.stringify(newPoints))
      localStorage.setItem('gpa_snap_timeline', JSON.stringify(updatedSnaps))
    } catch (err) {
      console.warn('Failed to save snap to localStorage:', err)
    }

    syncProgressToServer({
      streakCount: newDay,
      streakToday: true,
      streakFreeze: freezeCount,
      ecoPoints: newPoints,
      squadName,
      newSnap: {
        day: newDay,
        dimension: currentDim?.name || 'Habit Proof',
        caption: newSnap.caption,
        co2Saved: newSnap.co2Saved,
        pointsEarned: 50,
        status: newSnap.status,
        image: photoPreview,
      },
    }).then(res => {
      if (res?.imageUrl || res?.snapId) {
        setSnapTimeline(prev => {
          const synced = prev.map(item =>
            item.id === snapId
              ? {
                  ...item,
                  dbId: res.snapId || item.dbId,
                  capturedImage: res.imageUrl || item.capturedImage,
                }
              : item
          )
          try {
            localStorage.setItem('gpa_snap_timeline', JSON.stringify(synced))
          } catch {
            // ignore storage errors
          }
          return synced
        })
      }
    })

    setModalOpen(false)
    setPhotoPreview(null)
    setScanResult(null)
    stopLiveCamera()
  }

  const handleDeleteCapturedPhoto = snap => {
    const serverId = snap?.dbId || (typeof snap?.id === 'number' && snap.id < 1e12 ? snap.id : null)
    setSnapTimeline(prev => {
      const updated = prev.map(item =>
        item.id === snap.id
          ? {
              ...item,
              capturedImage: null,
              image: getDimensionVisual(item.dimension).sampleImg,
            }
          : item
      )
      try {
        localStorage.setItem('gpa_snap_timeline', JSON.stringify(updated))
      } catch {
        // ignore storage errors
      }
      return updated
    })
    if (serverId) {
      deleteSnapPhotoFromServer(serverId)
    }
  }

  const getDimensionVisual = dimName => {
    const found = dimensions.find(d => d.name === dimName || d.id === dimName)
    return found || dimensions[0]
  }

  const getCapturedPhoto = snap => {
    if (snap?.capturedImage) {
      return snap.capturedImage
    }
    if (
      typeof snap?.image === 'string' &&
      (snap.image.startsWith('data:image') || snap.image.includes('supabase.co/storage'))
    ) {
      return snap.image
    }
    return null
  }

  const previousUserSnaps = snapTimeline.filter(snap => Boolean(getCapturedPhoto(snap)))

  const handleJoinSquad = name => {
    const clean = name.trim()
    if (!clean) {
      return
    }
    setSquadName(clean)
    setCustomSquadInput('')
    try {
      localStorage.setItem('gpa_squad_name', clean)
    } catch {
      // ignore storage failure
    }
    syncProgressToServer({
      streakCount,
      streakToday: isStreakCompletedToday,
      streakFreeze: freezeCount,
      ecoPoints,
      squadName: clean,
    })
  }

  const handleCopySquadInvite = async () => {
    const inviteMsg = `🔥 Join my "${squadName}" on GreenPulse AI! We're stacking daily EcoSnap streaks toward the 100-day live plant reward: https://greenpulse-platform.vercel.app/challenges`
    try {
      await navigator.clipboard.writeText(inviteMsg)
      setSquadInviteCopied(true)
      setTimeout(() => setSquadInviteCopied(false), 2000)
    } catch {
      setSquadInviteCopied(false)
    }
  }

  const squadLeaderboard = [
    {
      name: squadName,
      members: 18,
      streak: Math.max(14, streakCount),
      co2Saved: Math.round(142 + streakCount * 1.8),
      points: 4200 + ecoPoints,
      isYours: true,
    },
    {
      name: 'Hyderabad Cyclists',
      members: 24,
      streak: 29,
      co2Saved: 268,
      points: 6850,
      isYours: false,
    },
    {
      name: 'Green Hostellers B-Block',
      members: 15,
      streak: 19,
      co2Saved: 174,
      points: 5120,
      isYours: false,
    },
    {
      name: 'Eco Warriors Vijayawada',
      members: 21,
      streak: 16,
      co2Saved: 155,
      points: 4680,
      isYours: false,
    },
    {
      name: 'Zero-Waste Families',
      members: 12,
      streak: 12,
      co2Saved: 118,
      points: 3590,
      isYours: false,
    },
  ].sort((a, b) => b.points - a.points)

  return (
    <div className="min-h-screen py-10 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-3 mb-2">
            <div className="p-3 bg-gradient-analytics rounded-2xl shadow-glow-analytics">
              <Flame className="w-8 h-8 text-white animate-pulse" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#2C1B10] tracking-tight">
              EcoStreak <span className="text-accent">&</span> Challenges
            </h1>
          </div>
          <p className="text-textLight max-w-2xl mx-auto text-sm md:text-base">
            Snap daily proof of practical green habits with live camera, protect your streak, and
            receive a <span className="text-[#2E5A36] font-semibold">Real Live Plant</span> at 100
            days! 🪴🔥
          </p>
        </motion.div>

        {/* ============================================================ */}
        {/* SNAPCHAT-STYLE ECOSTREAK HERO CARD */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative glass-card p-6 md:p-8 neon-border overflow-hidden bg-gradient-to-br from-cardDark/90 via-cardDark/70 to-bgDark"
          style={{
            boxShadow: '0 0 40px rgba(180, 83, 9, 0.14), 0 0 60px rgba(45, 106, 79, 0.12)',
          }}
        >
          {/* Subtle Background Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-accent/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
            {/* Left: Streak Counter & Status */}
            <div className="lg:col-span-5 text-center lg:text-left space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-accent text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Snapchat-Style EcoStreak
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-4">
                <motion.div
                  animate={{ scale: [1, 1.12, 1], rotate: [0, -3, 3, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                  className="w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-gradient-to-tr from-amber-600 via-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/40 border border-orange-300/30"
                >
                  <span className="text-4xl md:text-5xl">🔥</span>
                </motion.div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl md:text-6xl font-black text-[#2C1B10] tracking-tighter drop-shadow-lg">
                      {streakCount}
                    </span>
                    <span className="text-xl md:text-2xl font-bold text-accent">DAYS</span>
                  </div>
                  <p className="text-xs md:text-sm text-textMuted flex items-center gap-1.5 mt-0.5">
                    {isStreakCompletedToday ? (
                      <span className="text-[#2E5A36] font-semibold flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> Today's Streak Secured!
                      </span>
                    ) : (
                      <span className="text-[#2D6A4F] font-semibold flex items-center gap-1">
                        <Clock className="w-4 h-4" /> Expires in 06h 42m (Action Pending)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Badges / Freezes */}
              <div className="flex items-center justify-center lg:justify-start gap-3 pt-2 text-xs">
                <div className="px-3 py-1.5 rounded-lg bg-[#EFE2D1] border border-[#CDB69A] flex items-center gap-2 text-textLight">
                  <ShieldCheck className="w-4 h-4 text-[#2E5A36]" />
                  <span>
                    Streak Freeze: <b>{freezeCount}</b> available
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-[#EFE2D1] border border-[#CDB69A] flex items-center gap-2 text-textLight">
                  <Award className="w-4 h-4 text-[#2D6A4F]" />
                  <span>
                    Total Eco Points: <b>{ecoPoints}</b>
                  </span>
                </div>
              </div>
            </div>

            {/* Middle: 100-Day Real Plant Progress Bar */}
            <div className="lg:col-span-4 bg-[#F6EDE0] rounded-2xl p-5 border border-[#CDB69A] space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-[#2C1B10] flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-[#2E5A36]" /> 100-Day Grand Prize:
                </span>
                <span className="text-[#2E5A36] font-bold">
                  {streakCount}/100 Days ({streakCount}%)
                </span>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full h-3.5 bg-bgDark rounded-full p-0.5 border border-[#CDB69A] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(streakCount, 100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-[#2D6A4F] via-[#40916C] to-[#8B4F24] rounded-full relative"
                >
                  <div className="absolute right-0 top-0 bottom-0 w-2 bg-white rounded-full animate-ping opacity-75" />
                </motion.div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-textMuted pt-1">
                <span>Day 1 🌱</span>
                <span>Day 30 📜</span>
                <span className="text-[#2E5A36] font-bold flex items-center gap-1">
                  Day 100 🪴 (Real Plant Shipped!)
                </span>
              </div>

              <button
                onClick={() => setPlantModalOpen(true)}
                className="w-full text-center text-xs text-primary hover:text-primary/80 transition underline pt-1 block cursor-pointer"
              >
                How does 100-Day Plant Delivery work? →
              </button>
            </div>

            {/* Right: Camera Action CTA */}
            <div className="lg:col-span-3 text-center lg:text-right flex flex-col justify-center gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setModalOpen(true)
                  setInputMode('camera')
                }}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 text-white font-bold text-base shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Camera className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                {isStreakCompletedToday ? 'Snap Another Action 📸' : "Snap Today's Eco Action 📸"}
              </motion.button>

              <button
                type="button"
                onClick={() => setWrappedOpen(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-[#2C1B10] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Share2 className="w-4 h-4 text-[#2D6A4F]" />
                <span>Share Eco-Wrapped Card</span>
              </button>

              <p className="text-[11px] text-textMuted text-center">
                Live Camera Snap or Upload • Real Proof Only
              </p>
            </div>
          </div>
        </motion.div>

        {/* ============================================================ */}
        {/* TABS NAVIGATION */}
        {/* ============================================================ */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <TabButton
            active={activeTab === 'streaks'}
            onClick={() => setActiveTab('streaks')}
            icon="📸"
          >
            My EcoSnap Journal ({snapTimeline.length})
          </TabButton>
          <TabButton
            active={activeTab === 'rewards'}
            onClick={() => setActiveTab('rewards')}
            icon="🪴"
          >
            100-Day Rewards Ladder
          </TabButton>
          <TabButton
            active={activeTab === 'squads'}
            onClick={() => setActiveTab('squads')}
            icon="🤝"
          >
            GreenSquads Leaderboard
          </TabButton>
          <TabButton
            active={activeTab === 'active'}
            onClick={() => setActiveTab('active')}
            icon="🎯"
          >
            Active Challenges ({activeChallenges.length})
          </TabButton>
          <TabButton
            active={activeTab === 'completed'}
            onClick={() => setActiveTab('completed')}
            icon="✅"
          >
            Completed ({completedChallenges.length})
          </TabButton>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: SNAPCHAT-STYLE ECOSNAP JOURNAL */}
        {/* ============================================================ */}
        {activeTab === 'streaks' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#EFE2D1] p-4 rounded-xl border border-[#DFCBB3]">
              <div>
                <h3 className="text-lg font-bold text-[#2C1B10] flex items-center gap-2">
                  <span>📸</span> Verified Daily EcoSnaps
                </h3>
                <p className="text-xs text-textMuted">
                  Every photo is analyzed by GreenPulse Vision AI for practical real-life proof
                  before counting towards your streak.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviousModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl border border-[#CDB69A] bg-[#FAF4EC] hover:bg-[#DFCBB3] text-xs font-bold text-[#2C1B10] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="View your previously uploaded EcoSnap camera photos"
                >
                  <History className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>Previous ({previousUserSnaps.length})</span>
                </button>
                <button
                  onClick={() => {
                    setModalOpen(true)
                    setInputMode('camera')
                  }}
                  className="btn-primary text-sm py-2 px-4 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Snap Today's Habit
                </button>
              </div>
            </div>

            {/* What You Can Capture Today - Quick Visual Guide */}
            <div className="bg-[#FAF4EC] p-4 rounded-xl border border-[#DFCBB3]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#2D6A4F] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  What Can You Capture Today? (Click any idea to snap)
                </h4>
                <span className="text-[11px] text-[#5F4533]">
                  Hold any of these in front of camera · No single-use plastic bottles
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {captureIdeas.map(idea => (
                  <button
                    key={idea.title}
                    type="button"
                    onClick={() => {
                      setSelectedDimension(idea.dimId)
                      setModalOpen(true)
                      setInputMode('camera')
                    }}
                    className="text-left p-2 rounded-xl bg-[#EFE2D1]/70 hover:bg-[#DFCBB3]/80 border border-[#CDB69A] transition-colors cursor-pointer flex items-center gap-2.5 group"
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-[#DFCBB3] border border-[#CDB69A]">
                      <img
                        src={idea.img}
                        alt={idea.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <span className="absolute bottom-0.5 right-0.5 text-[10px] bg-black/65 rounded px-1 leading-tight">
                        {idea.icon}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#2C1B10] truncate">{idea.title}</div>
                      <div className="text-[11px] text-[#5F4533] leading-snug truncate">
                        {idea.hint}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Grid of Snaps */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {snapTimeline.map(snap => {
                const visual = getDimensionVisual(snap.dimension)
                const displayImage = visual.sampleImg
                const displayIcon = snap.icon || visual.icon
                return (
                  <motion.div
                    key={snap.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -6, scale: 1.02 }}
                    className="glass-card rounded-2xl overflow-hidden border border-[#CDB69A] flex flex-col group relative"
                  >
                    {/* Clean Category Indicator Card (raw camera selfie stored cleanly in Previous modal) */}
                    <div className="relative h-64 overflow-hidden bg-bgDark">
                      <img
                        src={displayImage}
                        alt={snap.dimension}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Dark gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-bgDark via-transparent to-black/40" />

                      {/* Top Badge */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-bold text-accent flex items-center gap-1 border border-accent/30">
                          🔥 DAY {snap.day}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#DCEAD9]/90 backdrop-blur-md text-[10px] font-bold text-[#2D6A4F] flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> {snap.status}
                        </span>
                      </div>

                      {/* Bottom Category Sticker */}
                      <div className="absolute bottom-3 left-3 right-3 p-2.5 rounded-xl bg-black/70 backdrop-blur-md border border-[#CDB69A]">
                        <div className="flex items-center gap-2 text-xs font-semibold text-white">
                          <span>{displayIcon}</span>
                          <span className="truncate">{snap.dimension}</span>
                        </div>
                        <div className="text-[11px] text-[#B7E4C7] font-medium mt-0.5">
                          Saved: {snap.co2Saved}
                        </div>
                      </div>
                    </div>

                    {/* Caption & Metadata */}
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <p className="text-xs text-textLight/90 leading-relaxed italic mb-3">
                        "{snap.caption}"
                      </p>
                      <div className="text-[11px] text-textMuted flex items-center justify-between pt-2 border-t border-[#DFCBB3]">
                        <span>{snap.date}</span>
                        <span className="text-primary font-medium">+50 pts</span>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: 100-DAY REWARDS LADDER */}
        {/* ============================================================ */}
        {activeTab === 'rewards' && (
          <div className="space-y-8">
            {/* Grand Banner */}
            <div className="glass-card p-6 md:p-8 rounded-3xl border border-[#AFC8AA] bg-gradient-to-r from-[#DCEAD9] via-[#F6EDE0] to-[#EFE2D1] relative overflow-hidden">
              <div className="max-w-3xl space-y-4 relative z-10">
                <span className="px-3 py-1 rounded-full bg-[#DCEAD9] text-[#2D6A4F] font-semibold text-xs border border-[#AFC8AA]">
                  🪴 Tangible Real-World Reward
                </span>
                <h2 className="text-3xl md:text-4xl font-extrabold text-[#2C1B10]">
                  The 100-Day Earth Champion Prize
                </h2>
                <p className="text-textLight/90 text-sm md:text-base leading-relaxed">
                  Consistency changes the planet. When you reach 100 days of verified daily eco
                  habits, GreenPulse AI rewards you with a{' '}
                  <b>real physical plant shipped to your home address</b>, alongside a geo-tagged
                  tree planted in your name.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="flex items-center gap-2 text-xs bg-[#F6EDE0] px-3.5 py-2 rounded-xl border border-[#CDB69A] text-[#2C1B10] shadow-sm">
                    <Package className="w-4 h-4 text-[#2D6A4F]" />
                    <span>Free Doorstep Shipping Worldwide</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs bg-[#F6EDE0] px-3.5 py-2 rounded-xl border border-[#CDB69A] text-[#2C1B10] shadow-sm">
                    <TreePine className="w-4 h-4 text-[#2D6A4F]" />
                    <span>Geo-Tagged Tree with GPS Certificate</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Milestones Timeline */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {milestones.map(m => (
                <motion.div
                  key={m.days}
                  whileHover={{ scale: 1.03 }}
                  className={`glass-card p-6 rounded-2xl border transition-all flex flex-col justify-between ${
                    m.isGrand
                      ? 'border-emerald-300 bg-[#DCEAD9] shadow-lg'
                      : m.unlocked
                        ? 'border-primary/40 bg-[#EFE2D1]'
                        : 'border-[#CDB69A] opacity-90'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-3xl">{m.icon}</span>
                      {m.unlocked ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#DCEAD9]0/20 text-[#2E5A36] text-xs font-semibold border border-[#AFC8AA] flex items-center gap-1">
                          <Check className="w-3 h-3" /> Unlocked
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-[#EFE2D1] text-textMuted text-xs font-semibold flex items-center gap-1 border border-[#CDB69A]">
                          <Lock className="w-3 h-3" /> Day {m.days}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-[#2C1B10] mb-2">{m.title}</h3>
                    <p className="text-xs text-textLight/80 leading-relaxed mb-4">{m.reward}</p>
                  </div>

                  <div className="pt-4 border-t border-[#CDB69A] text-xs">
                    {streakCount >= m.days ? (
                      <span className="text-[#2E5A36] font-bold">Completed! 🎉</span>
                    ) : (
                      <span className="text-textMuted">
                        {m.days - streakCount} days left to unlock
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB: GREENSQUADS COMMUNITY LEADERBOARD */}
        {/* ============================================================ */}
        {activeTab === 'squads' && (
          <div className="space-y-6">
            <div className="glass-card p-6 rounded-2xl border border-[#CDB69A] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F] mb-1">
                  <Users className="w-4 h-4" /> Your Active Squad
                </div>
                <h2 className="text-2xl font-extrabold text-[#2C1B10]">{squadName}</h2>
                <p className="text-xs text-[#5F4533] mt-1">
                  Team up with classmates, roommates, or neighbors—your daily EcoSnaps boost your
                  squad&apos;s rank!
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                <input
                  type="text"
                  value={customSquadInput}
                  onChange={e => setCustomSquadInput(e.target.value)}
                  placeholder="Create or switch squad name..."
                  className="flex-1 lg:w-56 px-3.5 py-2 rounded-xl bg-[#EFE2D1] border border-[#CDB69A] text-xs text-[#2C1B10] placeholder-[#5F4533] focus:outline-none focus:border-[#2D6A4F]"
                />
                <button
                  type="button"
                  onClick={() => handleJoinSquad(customSquadInput)}
                  className="px-4 py-2 rounded-xl bg-[#8B4F24] hover:bg-[#6F3D19] text-[#FAF4EC] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Join / Create
                </button>
                <button
                  type="button"
                  onClick={handleCopySquadInvite}
                  className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-[#FAF4EC] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                >
                  {squadInviteCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Invite Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Invite Friends
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setWrappedOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] border border-[#CDB69A] text-[#2C1B10] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#2D6A4F]" /> Eco-Wrapped
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {squadLeaderboard.map((sq, idx) => (
                <motion.div
                  key={sq.name}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`glass-card p-4 sm:p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
                    sq.isYours
                      ? 'border-[#2D6A4F] bg-[#DCEAD9]/70 ring-1 ring-[#2D6A4F]/40'
                      : 'border-[#CDB69A]'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-base ${
                        idx === 0
                          ? 'bg-[#2D6A4F] text-[#FAF4EC]'
                          : idx === 1
                            ? 'bg-[#8B4F24] text-[#FAF4EC]'
                            : 'bg-[#EFE2D1] text-[#2C1B10] border border-[#CDB69A]'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-[#2C1B10] flex items-center gap-2">
                        <span>{sq.name}</span>
                        {sq.isYours && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2D6A4F] text-[#FAF4EC] font-bold">
                            YOUR SQUAD
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5F4533] mt-0.5">
                        {sq.members} members • 🔥 {sq.streak}-day combined streak
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-[#5F4533]">
                        CO₂ Saved
                      </div>
                      <div className="text-sm font-bold text-[#2D6A4F]">{sq.co2Saved} kg</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-[#5F4533]">
                        Squad Score
                      </div>
                      <div className="text-base font-black text-[#2C1B10]">
                        {sq.points.toLocaleString()} pts
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: ACTIVE CHALLENGES */}
        {/* ============================================================ */}
        {activeTab === 'active' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeChallenges.map(challenge => (
              <ChallengeCard key={challenge.id} challenge={challenge} />
            ))}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: COMPLETED CHALLENGES */}
        {/* ============================================================ */}
        {activeTab === 'completed' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {completedChallenges.map(challenge => (
              <CompletedCard key={challenge.id} challenge={challenge} />
            ))}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* SNAP CAMERA VERIFICATION MODAL */}
      {/* ============================================================ */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card max-w-2xl w-full p-6 md:p-8 rounded-3xl border border-[#C3A888] bg-[#F6EDE0] relative shadow-2xl max-h-[92vh] overflow-y-auto"
            >
              {/* Close Button */}
              <button
                onClick={() => {
                  stopLiveCamera()
                  setModalOpen(false)
                  setPhotoPreview(null)
                  setScanResult(null)
                }}
                className="absolute top-5 right-5 p-2 rounded-full bg-[#EFE2D1] hover:bg-[#EFE2D1] text-textMuted hover:text-[#2C1B10] transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-6">
                <span className="px-3 py-1 rounded-full bg-accent/20 text-accent font-semibold text-xs border border-accent/30 inline-block mb-2">
                  📸 Daily Proof Snap
                </span>
                <h2 className="text-2xl font-bold text-[#2C1B10]">
                  Capture Today's Real-Life Eco Action
                </h2>
                <p className="text-xs text-textMuted mt-1">
                  Take a live photo with your camera or upload proof. GreenPulse AI verifies
                  real-life action authenticity.
                </p>
              </div>

              {/* Step 1: Pick Action Dimension */}
              <div className="space-y-3 mb-6">
                <label className="text-xs font-semibold text-[#2C1B10] uppercase tracking-wider block">
                  1. Select Action Dimension:
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {dimensions.map(dim => (
                    <button
                      key={dim.id}
                      onClick={() => {
                        setSelectedDimension(dim.id)
                        if (photoPreview) runAiVerification(photoPreview, dim.id)
                      }}
                      className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                        selectedDimension === dim.id
                          ? 'border-accent bg-[#F3E2C7] text-[#2C1B10] ring-1 ring-amber-400'
                          : 'border-[#CDB69A] bg-[#EFE2D1] text-textLight/80 hover:border-[#C3A888]'
                      }`}
                    >
                      <span className="text-2xl">{dim.icon}</span>
                      <div className="truncate">
                        <div className="text-xs font-bold truncate text-[#2C1B10]">{dim.name}</div>
                        <div className="text-[10px] text-textMuted truncate">{dim.example}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Camera Capture / Upload / Presets */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#2C1B10] uppercase tracking-wider block">
                    2. Capture Photo Proof:
                  </label>

                  {/* Mode Selector Tabs */}
                  {!photoPreview && (
                    <div className="flex items-center bg-bgDark rounded-xl p-1 border border-[#CDB69A]">
                      <button
                        type="button"
                        onClick={() => {
                          setInputMode('camera')
                          startLiveCamera()
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                          inputMode === 'camera'
                            ? 'bg-accent text-white shadow-glow-orange'
                            : 'text-textMuted hover:text-[#2C1B10]'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" /> Live Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInputMode('upload')
                          stopLiveCamera()
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                          inputMode === 'upload'
                            ? 'bg-primary text-white shadow-glow-blue'
                            : 'text-textMuted hover:text-[#2C1B10]'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" /> Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInputMode('presets')
                          stopLiveCamera()
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                          inputMode === 'presets'
                            ? 'bg-emerald-600 text-white shadow-glow-green'
                            : 'text-textMuted hover:text-[#2C1B10]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Demo Snaps
                      </button>
                    </div>
                  )}
                </div>

                {/* Hidden File Input for Upload mode */}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={fileInputRef}
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                {!photoPreview ? (
                  <div>
                    {/* MODE A: LIVE CAMERA STREAM */}
                    {inputMode === 'camera' && (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-accent/40 bg-black h-72 flex flex-col items-center justify-center">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className={`w-full h-full object-cover ${!isCameraLive ? 'hidden' : ''}`}
                        />

                        {/* Camera Error / Fallback */}
                        {cameraError && (
                          <div className="p-6 text-center space-y-3 max-w-sm">
                            <AlertCircle className="w-10 h-10 text-[#2D6A4F] mx-auto" />
                            <div className="text-sm font-bold text-[#2C1B10]">
                              Camera Access Notice
                            </div>
                            <div className="text-xs text-textMuted leading-relaxed">
                              {cameraError}
                            </div>
                            <div className="flex gap-2 justify-center pt-2">
                              <button
                                onClick={() => fileInputRef.current?.click()}
                                className="btn-primary text-xs py-2 px-3"
                              >
                                Upload Photo File
                              </button>
                              <button
                                onClick={() => setInputMode('presets')}
                                className="btn-secondary text-xs py-2 px-3"
                              >
                                Use Demo Snaps
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Connecting Spinner */}
                        {!isCameraLive && !cameraError && (
                          <div className="text-center space-y-2 p-6">
                            <RefreshCw className="w-8 h-8 text-accent animate-spin mx-auto" />
                            <div className="text-sm font-bold text-[#2C1B10]">
                              Opening Live Camera...
                            </div>
                            <div className="text-xs text-textMuted">
                              Please allow browser camera permissions when prompted
                            </div>
                          </div>
                        )}

                        {/* Snapchat Viewfinder, Live Auto-Detect HUD & Shutter Button Overlay */}
                        {isCameraLive && (
                          <>
                            {/* Top Live AI Auto-Detect Status Bar */}
                            <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
                              <div
                                className={`px-3 py-1.5 rounded-full backdrop-blur-md text-[11px] font-semibold border flex items-center gap-1.5 ${
                                  liveDetection?.verified
                                    ? 'bg-emerald-950/90 border-emerald-400/60 text-emerald-300'
                                    : 'bg-black/75 border-white/20 text-white/90'
                                }`}
                              >
                                {liveDetection?.scanning ? (
                                  <>
                                    <RefreshCw className="w-3 h-3 animate-spin text-emerald-300" />
                                    <span>Live AI: Scanning frame...</span>
                                  </>
                                ) : liveDetection?.verified ? (
                                  <>
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    <span>
                                      Detected: {liveDetection.detectedItem} (
                                      {liveDetection.confidence}%)
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                                    <span>
                                      {liveDetection?.detectedItem
                                        ? `${liveDetection.detectedItem} — show bottle, plant, fan, or cycle`
                                        : 'Aim at bottle, fan, plant, or bicycle'}
                                    </span>
                                  </>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => setAutoDetectEnabled(prev => !prev)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md cursor-pointer transition ${
                                  autoDetectEnabled
                                    ? 'bg-emerald-600/90 border-emerald-300/60 text-white'
                                    : 'bg-black/70 border-white/25 text-white/80'
                                }`}
                              >
                                Auto-Detect: {autoDetectEnabled ? 'ON' : 'OFF'}
                              </button>
                            </div>

                            {/* Viewfinder Target Grid */}
                            <div
                              className={`absolute inset-6 rounded-2xl pointer-events-none flex items-center justify-center border-2 transition-colors ${
                                liveDetection?.verified
                                  ? 'border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                                  : 'border-[#C3A888]'
                              }`}
                            >
                              {!liveDetection?.verified && (
                                <span className="text-white/40 text-xs tracking-widest font-mono">
                                  ALIGN ECO ACTION
                                </span>
                              )}
                            </div>

                            {/* Shutter Button Bar */}
                            <div className="absolute bottom-4 inset-x-0 flex flex-col items-center">
                              <button
                                type="button"
                                onClick={captureLivePhoto}
                                className={`w-16 h-16 rounded-full bg-white border-4 shadow-2xl flex items-center justify-center hover:scale-110 active:scale-90 transition-transform cursor-pointer group ${
                                  liveDetection?.verified ? 'border-emerald-500' : 'border-accent'
                                }`}
                                title="Click to Capture Photo"
                              >
                                <div
                                  className={`w-11 h-11 rounded-full group-hover:scale-95 transition-transform flex items-center justify-center text-white ${
                                    liveDetection?.verified ? 'bg-emerald-600' : 'bg-accent'
                                  }`}
                                >
                                  <Camera className="w-5 h-5 text-white" />
                                </div>
                              </button>
                              <span className="text-[10px] text-white/95 drop-shadow mt-1 font-semibold">
                                {liveDetection?.verified
                                  ? 'TAP TO CAPTURE VERIFIED SNAP'
                                  : 'TAP TO SNAP & VERIFY WITH AI'}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* MODE B: UPLOAD FILE */}
                    {inputMode === 'upload' && (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-[#C3A888] hover:border-primary/60 rounded-2xl p-10 text-center cursor-pointer transition bg-bgDark/40 hover:bg-bgDark/70 group"
                      >
                        <Upload className="w-10 h-10 mx-auto mb-3 text-textMuted group-hover:text-primary transition group-hover:scale-110" />
                        <div className="text-sm font-semibold text-[#2C1B10]">
                          Select Photo from Device
                        </div>
                        <div className="text-xs text-textMuted mt-1">
                          Accepts JPG, PNG, WEBP from your computer or phone gallery
                        </div>
                      </div>
                    )}

                    {/* MODE C: DEMO SNAP PRESETS */}
                    {inputMode === 'presets' && (
                      <div className="space-y-3">
                        <div className="text-xs text-textMuted">
                          Click any realistic daily snapshot to instantly test the AI verification
                          scanner:
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {dimensions.map(d => (
                            <div
                              key={d.id}
                              onClick={() => {
                                setSelectedDimension(d.id)
                                handleSelectSample(d.sampleImg, d.id)
                              }}
                              className="group relative rounded-xl overflow-hidden border border-[#CDB69A] hover:border-accent cursor-pointer transition bg-bgDark h-32 flex flex-col justify-end p-2.5"
                            >
                              <img
                                src={d.sampleImg}
                                alt={d.sampleLabel}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 opacity-60 group-hover:opacity-80"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                              <div className="relative z-10">
                                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <span>{d.icon}</span>
                                  <span className="truncate">{d.sampleLabel}</span>
                                </div>
                                <div className="text-[10px] text-emerald-300 font-semibold mt-0.5">
                                  Tap to test this snap →
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Photo Preview with AI Scanner */
                  <div className="relative rounded-2xl overflow-hidden border border-[#C3A888] bg-bgDark">
                    <img
                      src={photoPreview}
                      alt="EcoSnap Preview"
                      className="w-full h-64 object-cover"
                    />

                    {/* Snapchat-Style Overlay Sticker */}
                    <div className="absolute top-4 left-4 right-4 flex justify-between items-center">
                      <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs font-black text-amber-400 border border-amber-400/40">
                        🔥 DAY {streakCount + 1} ECOSNAP
                      </span>
                      <button
                        onClick={() => {
                          setPhotoPreview(null)
                          setScanResult(null)
                          if (inputMode === 'camera') startLiveCamera()
                        }}
                        className="px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/90 text-white text-xs cursor-pointer flex items-center gap-1"
                      >
                        <RefreshCcw className="w-3 h-3" /> Retake
                      </button>
                    </div>

                    {/* Scanning Animation */}
                    {isScanning && (
                      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-center space-y-3">
                        <RefreshCw className="w-8 h-8 text-accent animate-spin" />
                        <div className="text-sm font-bold text-white">
                          GreenPulse Vision AI Scanning...
                        </div>
                        <div className="text-xs text-white/80">
                          Checking real-world object authenticity & EXIF date
                        </div>
                      </div>
                    )}

                    {/* Scan Result Banner (Verified or Rejected by Gemini Vision) */}
                    {scanResult && !isScanning && (
                      <div
                        className={`absolute bottom-3 left-3 right-3 p-3 rounded-xl backdrop-blur-md border text-white space-y-1 ${
                          scanResult.verified
                            ? 'bg-emerald-950/90 border-emerald-500/50'
                            : 'bg-red-950/90 border-red-400/50'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between text-xs font-bold ${
                            scanResult.verified ? 'text-emerald-300' : 'text-red-300'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            {scanResult.verified ? (
                              <>
                                <CheckCircle className="w-4 h-4" /> Real-Life Action Verified
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-4 h-4" /> Eco-Action Not Verified
                              </>
                            )}
                          </span>
                          <span>Confidence: {scanResult.matchScore}</span>
                        </div>
                        <div className="text-[11px] text-white/90">
                          Detected: <b>{scanResult.detectedItem}</b>
                          {scanResult.verified && (
                            <>
                              {' '}
                              • Estimated Reduction: <b>{scanResult.co2Saved}</b>
                            </>
                          )}
                        </div>
                        {scanResult.feedback && (
                          <div className="text-[11px] text-white/80 leading-snug">
                            {scanResult.feedback}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopLiveCamera()
                    setModalOpen(false)
                    setPhotoPreview(null)
                    setScanResult(null)
                  }}
                  className="flex-1 py-3 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] font-semibold text-sm transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!scanResult?.verified || isScanning}
                  onClick={handlePostSnap}
                  className={`flex-1 py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 ${
                    scanResult?.verified && !isScanning
                      ? 'bg-[#2D6A4F] hover:bg-[#1B4332] text-white shadow-lg cursor-pointer'
                      : 'bg-[#EFE2D1] text-[#5F4533] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" /> Post Snap & Extend Streak (+50 pts)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================ */}
      {/* 100-DAY PLANT REWARD EXPLANATION MODAL */}
      {/* ============================================================ */}
      <AnimatePresence>
        {plantModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-lg w-full p-6 md:p-8 rounded-3xl border border-emerald-500/40 bg-[#F6EDE0] relative shadow-2xl space-y-4"
            >
              <button
                onClick={() => setPlantModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-full bg-[#EFE2D1] hover:bg-[#EFE2D1] text-textMuted hover:text-[#2C1B10] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center space-y-2">
                <span className="text-4xl">🪴</span>
                <h3 className="text-2xl font-bold text-[#2C1B10]">How the 100-Day Plant Works</h3>
                <p className="text-xs text-textMuted">
                  Every 100 days of verified streaks represents roughly 80+ kg of CO₂ avoided by
                  your conscious choices.
                </p>
              </div>

              <div className="space-y-3 text-xs text-textLight/90 bg-[#EFE2D1] p-4 rounded-2xl border border-[#CDB69A]">
                <div className="flex gap-3">
                  <span className="text-base">1️⃣</span>
                  <div>
                    <b className="text-[#2C1B10]">Hit Day 100:</b> Once your daily streak flame
                    reaches 100 consecutive days without breaking.
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-base">2️⃣</span>
                  <div>
                    <b className="text-[#2C1B10]">Claim Form Unlocks:</b> You enter your shipping
                    address directly in the app.
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-base">3️⃣</span>
                  <div>
                    <b className="text-[#2C1B10]">Live Plant Dispatched:</b> A healthy indoor
                    air-purifying plant (Snake Plant or Jade Plant in a biodegradable pot) is
                    delivered to your doorstep.
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="text-base">4️⃣</span>
                  <div>
                    <b className="text-[#2C1B10]">Geo-Tagged Tree Sponsoring:</b> GreenPulse AI
                    plants a native tree in an agroforestry reserve with satellite GPS coordinates
                    in your name!
                  </div>
                </div>
              </div>

              <button
                onClick={() => setPlantModalOpen(false)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#DCEAD9]0 to-[#EFE2D1]0 text-white font-bold text-sm cursor-pointer"
              >
                Got It! Let's Keep Streaking 🔥
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Previous Uploaded EcoSnaps Vault Modal */}
      <AnimatePresence>
        {previousModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-3xl w-full p-6 rounded-3xl border border-[#CDB69A] bg-[#F6EDE0] shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-[#DFCBB3] pb-3">
                <div>
                  <h3 className="text-xl font-bold text-[#2C1B10] flex items-center gap-2">
                    <History className="w-5 h-5 text-[#2D6A4F]" />
                    Previous Captured EcoSnaps ({previousUserSnaps.length})
                  </h3>
                  <p className="text-xs text-[#5F4533] mt-0.5">
                    Your personal snap archive stays tucked here while the main journal stays clean.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviousModalOpen(false)}
                  className="p-2 rounded-full hover:bg-[#EFE2D1] text-[#5F4533] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto pr-1 flex-1">
                {previousUserSnaps.length === 0 ? (
                  <div className="py-12 text-center text-sm text-[#5F4533]">
                    No captured camera snaps yet. Snap today&apos;s habit to build your personal
                    archive!
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {previousUserSnaps.map(snap => {
                      const photoUrl = getCapturedPhoto(snap)
                      const visual = getDimensionVisual(snap.dimension)
                      return (
                        <div
                          key={snap.id}
                          className="rounded-2xl overflow-hidden border border-[#CDB69A] bg-[#FAF4EC] flex flex-col"
                        >
                          <div className="relative h-48 bg-[#2C1B10]">
                            <img
                              src={photoUrl}
                              alt={`Day ${snap.day} ${snap.dimension}`}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/70 text-[11px] font-bold text-white">
                              Day {snap.day} · {snap.icon || visual.icon} {snap.dimension}
                            </span>
                          </div>
                          <div className="p-3 text-xs text-[#2C1B10] flex items-center justify-between gap-2">
                            <div>
                              <div className="text-[#5F4533]">{snap.date}</div>
                              <div className="font-semibold text-[#2D6A4F]">{snap.co2Saved}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCapturedPhoto(snap)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold cursor-pointer transition-colors"
                              title="Delete photo from Previous gallery and Supabase Storage"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <EcoWrappedModal
        isOpen={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        score={Math.min(98, 65 + Math.round(streakCount * 0.8))}
        rating={streakCount >= 20 ? 'Eco Champion' : 'Active Streaker'}
        carbon={Math.max(120, 260 - streakCount * 3)}
        water={3200}
        streakDays={streakCount}
        ecoPoints={ecoPoints}
        squadName={squadName}
        monthlySavingsInr={650}
      />
    </div>
  )
}

// Subcomponents for Challenges
const ChallengeCard = ({ challenge }) => {
  const progress = (challenge.progress / challenge.goal) * 100

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      className="glass-card p-6 rounded-2xl border border-[#CDB69A]"
    >
      <div className="text-4xl mb-4">{challenge.icon}</div>
      <h3 className="text-xl font-bold mb-2 text-[#2C1B10]">{challenge.title}</h3>
      <p className="text-textMuted text-xs mb-4 leading-relaxed">{challenge.description}</p>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1.5 font-medium">
          <span className="text-textMuted">Progress</span>
          <span className="text-primary font-semibold">
            {challenge.progress}/{challenge.goal} days
          </span>
        </div>
        <div className="w-full h-2 bg-bgDark rounded-full overflow-hidden border border-[#DFCBB3]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, delay: 0.2 }}
            className="h-full bg-gradient-to-r from-primary to-secondary"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="flex justify-between items-center pt-4 border-t border-[#CDB69A]">
        <div className="flex items-center gap-2 text-xs text-textMuted">
          <Users className="w-4 h-4 text-primary" />
          <span>{challenge.participants.toLocaleString()} joined</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <Award className="w-4 h-4 text-[#2D6A4F]" />
          <span className="font-bold text-[#2C1B10]">{challenge.points} pts</span>
        </div>
      </div>
    </motion.div>
  )
}

const CompletedCard = ({ challenge }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ scale: 1.02 }}
    className="glass-card p-6 rounded-2xl relative overflow-hidden border border-[#AFC8AA]"
  >
    <div className="absolute top-4 right-4">
      <CheckCircle className="w-7 h-7 text-[#2E5A36]" />
    </div>
    <div className="text-4xl mb-4">{challenge.icon}</div>
    <h3 className="text-xl font-bold mb-2 text-[#2C1B10]">{challenge.title}</h3>
    <p className="text-textMuted text-xs mb-4 leading-relaxed">{challenge.description}</p>
    <div className="flex justify-between items-center pt-4 border-t border-[#CDB69A] text-xs">
      <div className="flex items-center gap-2 text-textMuted">
        <Clock className="w-4 h-4" />
        <span>Completed: {challenge.completedDate}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <Award className="w-4 h-4 text-[#2D6A4F]" />
        <span className="font-bold text-[#2E5A36]">+{challenge.points} pts</span>
      </div>
    </div>
  </motion.div>
)

const TabButton = ({ active, onClick, icon, children }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2.5 rounded-xl font-semibold text-xs md:text-sm transition-all flex items-center gap-2 cursor-pointer ${
      active
        ? 'bg-gradient-analytics text-white shadow-glow-analytics border border-primary/40'
        : 'bg-[#F6EDE0] text-textLight/70 hover:text-[#2C1B10] border border-[#DFCBB3] hover:border-[#CDB69A]'
    }`}
  >
    <span>{icon}</span>
    <span>{children}</span>
  </button>
)

export default Challenges
