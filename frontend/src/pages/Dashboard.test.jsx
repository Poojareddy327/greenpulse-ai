import { describe, it, expect, beforeAll } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './Dashboard'
import WhatIfSimulatorPage from './WhatIfSimulatorPage'

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

const renderDashboard = (initialEntry = '/dashboard') => {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Dashboard />
    </MemoryRouter>
  )
}

describe('Crisp End-User Dashboard, Analytics Tab & Standalone What-If Simulator', () => {
  it('defaults to crisp My Overview and switches cleanly to Impact Analytics without What-If embedded', () => {
    const { container } = renderDashboard('/dashboard')

    expect(screen.getByRole('heading', { name: /Your Eco Dashboard/i })).toBeInTheDocument()
    expect(screen.getByText(/100-Day Live Plant Reward/i)).toBeInTheDocument()
    expect(container.querySelector('#analytics')).toBeNull()
    expect(screen.queryByRole('heading', { name: /What-If Money & Carbon Simulator/i })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Impact Analytics/i }))
    expect(
      screen.getByRole('heading', { name: /Impact Analytics & Benchmarks/i })
    ).toBeInTheDocument()
    expect(container.querySelector('#analytics')).not.toBeNull()
    expect(screen.queryByRole('heading', { name: /What-If Money & Carbon Simulator/i })).toBeNull()
  })

  it('opens Impact Analytics directly via ?tab=analytics and switches analytics subtabs', () => {
    const { container } = renderDashboard('/dashboard?tab=analytics')

    expect(screen.queryByText(/100-Day Live Plant Reward/i)).not.toBeInTheDocument()
    expect(container.querySelector('#analytics')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^Country Benchmarks$/i }))
    expect(screen.getByText(/Monthly CO₂ Benchmark Comparison/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Eco Leaderboard$/i }))
    expect(screen.getByText(/Community Eco Leaderboard/i)).toBeInTheDocument()
    expect(screen.getByText(/You \(Active Profile\)/i)).toBeInTheDocument()
  })

  it('renders What-If Simulator cleanly as its own standalone feature page', () => {
    render(
      <MemoryRouter initialEntries={['/simulator']}>
        <WhatIfSimulatorPage />
      </MemoryRouter>
    )

    expect(
      screen.getByRole('heading', { name: /What-If Savings & Carbon Simulator/i })
    ).toBeInTheDocument()
    expect(screen.getByText(/Standby Off \+ LEDs/i)).toBeInTheDocument()
    expect(screen.getByText(/Monthly Power Bill/i)).toBeInTheDocument()
    expect(screen.getByText(/Fuel Money Saved/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Apply Plan to My EcoScore/i })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^5 Yrs$/i }))
    expect(screen.getByText(/5-Yr Save/i)).toBeInTheDocument()
    expect(screen.getByText(/Savings Mix/i)).toBeInTheDocument()
  })
})
