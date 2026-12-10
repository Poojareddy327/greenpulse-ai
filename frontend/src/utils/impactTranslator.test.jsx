import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import {
  ECO_MILESTONES,
  formatCo2ComparisonLine,
  getMilestoneProgress,
  solveWhatIfSavingsTarget,
  translateCo2ToLocalEquivalents,
} from './impactTranslator'
import DailyVoiceTip from '../components/DailyVoiceTip'
import WhatIfSimulatorPage from '../pages/WhatIfSimulatorPage'
import Dashboard from '../pages/Dashboard'

describe('End-User Eco Enhancements (5 Features)', () => {
  beforeEach(() => {
    localStorage.clear()
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  it('translates CO2 into relatable Indian petrol bike trips and AC hours', () => {
    const eq = translateCo2ToLocalEquivalents(180)
    expect(eq.bikeKm).toBe(2400)
    expect(eq.bikeRides).toBe(240)
    expect(eq.acHours).toBe(164)

    const line = formatCo2ComparisonLine(180, 'footprint')
    expect(line).toContain('240 petrol bike trips (10 km)')
    expect(line).toContain('164 hrs of AC')
  })

  it('computes dynamic Day 7/15/30/60/100 milestones based on streak', () => {
    expect(ECO_MILESTONES.map(m => m.days)).toEqual([7, 15, 30, 60, 100])

    const day14 = getMilestoneProgress(14)
    expect(day14.milestones.find(m => m.days === 7)?.unlocked).toBe(true)
    expect(day14.milestones.find(m => m.days === 15)?.unlocked).toBe(false)
    expect(day14.nextMilestone?.days).toBe(15)
    expect(day14.daysToNext).toBe(1)

    const day35 = getMilestoneProgress(35)
    expect(day35.milestones.find(m => m.days === 30)?.unlocked).toBe(true)
    expect(day35.nextMilestone?.days).toBe(60)
  })

  it('solves minimum-effort habit mixes for monthly savings targets', () => {
    for (const target of [500, 1000, 2000, 3000]) {
      const cfg = solveWhatIfSavingsTarget(target)
      const yearlyInr =
        (cfg.ac24 ? 9600 : 0) +
        (cfg.standbyLeds ? 4200 : 0) +
        (cfg.zeroWaste ? 5400 : 0) +
        cfg.commuteDays * 3600 +
        cfg.solarKw * 10800
      const monthlyInr = Math.round(yearlyInr / 12)
      expect(monthlyInr).toBeGreaterThanOrEqual(target)
    }
  })

  it('applies Reverse Target Savings pills in What-If Simulator and shows CO2 local equivalent', () => {
    render(
      <MemoryRouter>
        <WhatIfSimulatorPage />
      </MemoryRouter>
    )

    fireEvent.click(screen.getByRole('button', { name: /Save ₹2,000\/mo/i }))
    expect(screen.getByText(/Easiest habit mix selected/i)).toBeInTheDocument()
    expect(screen.getByText(/Same as skipping/i)).toBeInTheDocument()
  })

  it('shows bill savings delta, next milestone, and local footprint strip on Dashboard', () => {
    localStorage.setItem(
      'gpa_calculator_summary',
      JSON.stringify({
        score: 84,
        carbon: 180,
        water: 2400,
        electricity: 210,
        billAmountInr: 1850,
        previousBillAmountInr: 2450,
        previousElectricity: 280,
      })
    )
    localStorage.setItem('gpa_streak_count', JSON.stringify(14))

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    expect(screen.getByText(/Monthly Footprint \(180 kg CO₂\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Next: Day 15/i)).toBeInTheDocument()
    expect(screen.getByText(/Saved ₹600 \(70 kWh\) vs last month/i)).toBeInTheDocument()
  })

  it('switches language and triggers Murf voice endpoint in DailyVoiceTip', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ audioFile: '' }),
    })
    const originalFetch = global.fetch
    global.fetch = fetchMock

    try {
      render(<DailyVoiceTip compact />)
      fireEvent.click(screen.getByRole('button', { name: /Telugish/i }))
      fireEvent.click(screen.getByRole('button', { name: /Play today's voice eco tip/i }))

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1)
      })
      const [url, options] = fetchMock.mock.calls[0]
      expect(url).toContain('/api/voice/speak')
      expect(JSON.parse(options.body).language).toBe('en')
    } finally {
      global.fetch = originalFetch
    }
  })
})
