/**
 * Shared sustainability impact translations, streak milestone progression,
 * and reverse target-savings solver for What-If Simulator.
 */

export const ECO_MILESTONES = [
  {
    days: 7,
    shortLabel: '7d 🥉',
    title: 'Bronze Eco Spark',
    reward: 'Flame Master Badge & +250 EcoPoints',
    icon: '🥉',
  },
  {
    days: 15,
    shortLabel: '15d 🪪',
    title: 'Eco Saver Card',
    reward: 'Verified Green Saver Badge & +150 EcoPoints',
    icon: '🪪',
  },
  {
    days: 30,
    shortLabel: '30d 🥈',
    title: 'Silver Planet Guardian',
    reward: 'Digital Sustainability Certificate + 2 Freezes',
    icon: '🥈',
  },
  {
    days: 60,
    shortLabel: '60d 🥇',
    title: 'Gold Nature Blazer',
    reward: 'Organic Bamboo Kit & Priority Tree Tag',
    icon: '🥇',
  },
  {
    days: 100,
    shortLabel: '100d 🪴',
    title: '100-DAY GRAND EARTH CHAMPION',
    reward:
      '🪴 Real Live Indoor Plant Delivered to Doorstep + 🌳 Tree Planted in Your Name (GPS Cert)',
    icon: '👑',
    isGrand: true,
  },
]

/**
 * Computes dynamic unlocked/current milestone statuses from user's streak count.
 */
export function getMilestoneProgress(streakDays = 0) {
  const safeStreak = Math.max(0, Number(streakDays) || 0)
  const nextMilestone = ECO_MILESTONES.find(m => safeStreak < m.days) || null

  const milestones = ECO_MILESTONES.map(m => ({
    ...m,
    unlocked: safeStreak >= m.days,
    current: Boolean(nextMilestone && nextMilestone.days === m.days),
  }))

  return {
    milestones,
    nextMilestone,
    daysToNext: nextMilestone ? Math.max(0, nextMilestone.days - safeStreak) : 0,
  }
}

/**
 * Translates CO2 (kg) into relatable Indian daily equivalents
 * (110cc petrol bike ~0.075 kg/km; 1.5T AC ~1.1 kg/hr on CEA grid).
 */
export function translateCo2ToLocalEquivalents(co2Kg = 0) {
  const safeKg = Math.max(0, Number(co2Kg) || 0)
  if (safeKg === 0) {
    return { bikeKm: 0, bikeRides: 0, acHours: 0 }
  }
  const bikeKm = Math.max(1, Math.round(safeKg / 0.075))
  const bikeRides = Math.max(1, Math.round(bikeKm / 10))
  const acHours = Math.max(1, Math.round(safeKg / 1.1))
  return { bikeKm, bikeRides, acHours }
}

/**
 * Returns a compact 1-line comparison string for CO2 emitted or saved.
 */
export function formatCo2ComparisonLine(co2Kg = 0, mode = 'saved') {
  const { bikeRides, acHours } = translateCo2ToLocalEquivalents(co2Kg)
  if (bikeRides === 0 && acHours === 0) {
    return 'Toggle any habit above to see everyday CO₂ equivalents.'
  }
  const verb = mode === 'footprint' ? 'Equals' : 'Same as skipping'
  return `${verb} ~${bikeRides.toLocaleString('en-IN')} petrol bike trips (10 km) or ${acHours.toLocaleString('en-IN')} hrs of AC`
}

/**
 * Solves the minimum-effort What-If habit configuration to achieve at least
 * `targetMonthlyInr` monthly savings using exact simulator rates.
 */
export function solveWhatIfSavingsTarget(targetMonthlyInr = 1000) {
  const goal = Math.max(0, Number(targetMonthlyInr) || 0)
  if (goal === 0) {
    return { ac24: false, commuteDays: 0, standbyLeds: false, solarKw: 0, zeroWaste: false }
  }

  let bestConfig = { ac24: true, commuteDays: 5, standbyLeds: true, solarKw: 3, zeroWaste: true }
  let bestEffort = Number.POSITIVE_INFINITY
  let bestExcess = Number.POSITIVE_INFINITY

  for (const ac24 of [false, true]) {
    for (const standbyLeds of [false, true]) {
      for (const zeroWaste of [false, true]) {
        for (let commuteDays = 0; commuteDays <= 5; commuteDays += 1) {
          for (let solarKw = 0; solarKw <= 3; solarKw += 1) {
            const yearlyInr =
              (ac24 ? 9600 : 0) +
              (standbyLeds ? 4200 : 0) +
              (zeroWaste ? 5400 : 0) +
              commuteDays * 3600 +
              solarKw * 10800
            const monthlyInr = Math.round(yearlyInr / 12)
            if (monthlyInr < goal) {
              continue
            }

            const effort =
              (ac24 ? 1 : 0) +
              (standbyLeds ? 1 : 0) +
              (zeroWaste ? 1.2 : 0) +
              commuteDays * 0.7 +
              solarKw * 2.5
            const excess = monthlyInr - goal

            if (
              effort < bestEffort ||
              (Math.abs(effort - bestEffort) < 0.001 && excess < bestExcess)
            ) {
              bestEffort = effort
              bestExcess = excess
              bestConfig = { ac24, commuteDays, standbyLeds, solarKw, zeroWaste }
            }
          }
        }
      }
    }
  }

  return bestConfig
}
