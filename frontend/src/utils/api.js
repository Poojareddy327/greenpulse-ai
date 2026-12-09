const TOKEN_STORAGE_KEY = 'gpa_auth_token'

const USER_SCOPED_CACHE_KEYS = [
  'gpa_calculator_summary',
  'gpa_streak_count',
  'gpa_streak_today',
  'gpa_streak_freeze',
  'gpa_eco_points',
  'gpa_squad_name',
  'gpa_snap_timeline',
  'gpa_whatif_plan',
  'gpa_dashboard_goals',
  'gpa_advisor_messages',
  'gpa_offset_pledges',
]

export const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '')
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return ''
    }
  }
  return 'https://greenpulse-api-wv14.onrender.com'
}

export const getAuthToken = () => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export const getAuthHeaders = (extra = {}) => {
  const headers = { 'Content-Type': 'application/json', ...extra }
  const token = getAuthToken()
  if (token && !token.startsWith('local_')) {
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

export const clearUserStorageCaches = () => {
  try {
    USER_SCOPED_CACHE_KEYS.forEach(key => localStorage.removeItem(key))
  } catch {
    // ignore storage errors
  }
}

export const syncUserStateFromServer = async () => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_')) {
    return null
  }

  try {
    const resp = await fetch(`${getApiBase()}/api/user/state`, {
      headers: getAuthHeaders(),
    })
    const ct = resp.headers.get('content-type') || ''
    if (!resp.ok || !ct.includes('application/json')) {
      return null
    }

    const data = await resp.json()

    if (data.latestImpact) {
      localStorage.setItem(
        'gpa_calculator_summary',
        JSON.stringify({
          score: data.latestImpact.score,
          carbon: data.latestImpact.carbon,
          water: data.latestImpact.water,
          electricity: data.latestImpact.electricity_kwh || 0,
          billAmountInr: data.latestImpact.bill_amount_inr || null,
        })
      )
    }

    if (data.progress) {
      localStorage.setItem('gpa_streak_count', JSON.stringify(data.progress.streakCount || 0))
      localStorage.setItem('gpa_streak_today', JSON.stringify(Boolean(data.progress.streakToday)))
      localStorage.setItem(
        'gpa_streak_freeze',
        JSON.stringify(data.progress.streakFreeze !== undefined ? data.progress.streakFreeze : 1)
      )
      localStorage.setItem('gpa_eco_points', JSON.stringify(data.progress.ecoPoints || 0))
      if (data.progress.squadName) {
        localStorage.setItem('gpa_squad_name', data.progress.squadName)
      }
    }

    if (Array.isArray(data.goals) && data.goals.length > 0) {
      localStorage.setItem('gpa_dashboard_goals', JSON.stringify(data.goals))
    }

    if (data.whatifPlan) {
      localStorage.setItem('gpa_whatif_plan', JSON.stringify(data.whatifPlan))
    }

    if (Array.isArray(data.snaps) && data.snaps.length > 0) {
      const iconMap = {
        'Zero Single-Use Plastic': '🥤',
        'Green Mobility / Commute': '🚲',
        'Zero Food Waste / Eco Meal': '🍱',
        'Power Saving & Nature Care': '⚡',
      }
      const mapped = data.snaps.map(s => ({
        id: s.id,
        dbId: s.id,
        day: s.day_number,
        date: s.created_at ? new Date(s.created_at).toLocaleDateString() : 'Saved',
        dimension: s.dimension,
        icon: iconMap[s.dimension] || '🌿',
        image: null,
        capturedImage: s.image_url || null,
        caption: s.habit_caption,
        co2Saved: s.co2_saved,
        status: s.verified_status || 'Verified Real Proof',
      }))
      localStorage.setItem('gpa_snap_timeline', JSON.stringify(mapped))
    }

    if (Array.isArray(data.offsetHistory) && data.offsetHistory.length > 0) {
      localStorage.setItem('gpa_offset_pledges', JSON.stringify(data.offsetHistory))
    }

    return data
  } catch {
    return null
  }
}

export const saveOffsetPledgeToServer = async payload => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_')) {
    return null
  }
  try {
    const resp = await fetch(`${getApiBase()}/api/user/offsets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}

export const syncProgressToServer = async payload => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_')) {
    return null
  }
  try {
    const resp = await fetch(`${getApiBase()}/api/user/progress`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}

export const syncGoalsToServer = async goals => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_')) {
    return null
  }
  try {
    const resp = await fetch(`${getApiBase()}/api/user/goals`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ goals }),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}

export const syncWhatIfToServer = async plan => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_')) {
    return null
  }
  try {
    const resp = await fetch(`${getApiBase()}/api/user/whatif`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ plan }),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}

export const deleteSnapPhotoFromServer = async snapId => {
  const token = getAuthToken()
  if (!token || token.startsWith('local_') || !snapId) {
    return null
  }
  try {
    const resp = await fetch(`${getApiBase()}/api/user/snaps/${snapId}/photo`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return resp.ok ? await resp.json() : null
  } catch {
    return null
  }
}
