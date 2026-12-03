import type { FoodRequest, UrgencyAssessment, UrgencyLevel, Volunteer } from '../types'

/**
 * Convert quantity and unit into approximate kilograms for unified operational metrics.
 */
export function normalizeQuantityToKg(quantity: number, unit: 'kg' | 'servings' | 'packets'): number {
  const safe = Math.max(0, Number(quantity) || 0)
  if (unit === 'kg') return Number(safe.toFixed(2))
  if (unit === 'servings') return Number((safe * 0.35).toFixed(2))
  return Number((safe * 0.45).toFixed(2))
}

/**
 * Haversine distance in kilometers between two lat/lng points.
 */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Number((R * c).toFixed(2))
}

/**
 * Estimate urban collection time in minutes from distance (minimum 12 minutes).
 */
export function estimateCollectionMinutes(distanceKm: number): number {
  return Math.max(12, Math.round(distanceKm * 4.5 + 10))
}

/**
 * Find the nearest available (or overall nearest) volunteer to a pickup coordinate.
 */
export function findNearestVolunteer(
  lat: number,
  lng: number,
  volunteers: Volunteer[],
  onlyAvailable = true,
): { volunteer: Volunteer; distanceKm: number; etaMinutes: number } | null {
  const pool = onlyAvailable ? volunteers.filter(v => v.status === 'Available') : volunteers
  const candidates = pool.length > 0 ? pool : volunteers
  if (candidates.length === 0) return null

  let best = candidates[0]
  let bestDist = haversineKm(lat, lng, best.latitude, best.longitude)
  for (let i = 1; i < candidates.length; i++) {
    const d = haversineKm(lat, lng, candidates[i].latitude, candidates[i].longitude)
    if (d < bestDist) {
      best = candidates[i]
      bestDist = d
    }
  }
  return {
    volunteer: best,
    distanceKm: bestDist,
    etaMinutes: estimateCollectionMinutes(bestDist),
  }
}

/**
 * Automatic urgency detection based on:
 * - Safe consumption deadline
 * - Food preparation time
 * - Storage conditions
 * - Time required for collection
 */
export function assessUrgency(request: FoodRequest, nowMs = Date.now()): UrgencyAssessment {
  const deadlineMs = new Date(request.safeConsumptionDeadline).getTime()
  const prepMs = new Date(request.preparationTime).getTime()
  const minutesRemaining = Math.round((deadlineMs - nowMs) / 60000)
  const foodAgeMinutes = Math.max(0, Math.round((nowMs - prepMs) / 60000))
  const collectionMins = Math.max(10, request.estimatedCollectionMinutes || 25)
  const effectiveBufferMinutes = minutesRemaining - collectionMins

  const storageLower = request.storageConditions.toLowerCase()
  let storageRisk = 0
  let storageFactorText = 'Standard storage'
  if (storageLower.includes('room') || storageLower.includes('ambient') || storageLower.includes('unrefrigerated')) {
    storageRisk = 30
    storageFactorText = 'Room temperature (rapid spoilage risk)'
  } else if (storageLower.includes('hot') || storageLower.includes('warmer')) {
    storageRisk = 22
    storageFactorText = 'Hot holding (time-sensitive)'
  } else if (storageLower.includes('insulated')) {
    storageRisk = 12
    storageFactorText = 'Insulated transport'
  } else if (storageLower.includes('refrigerated')) {
    storageRisk = 6
    storageFactorText = 'Refrigerated'
  } else if (storageLower.includes('frozen')) {
    storageRisk = 0
    storageFactorText = 'Frozen'
  }

  let score = storageRisk

  // Time left after accounting for collection travel time
  if (effectiveBufferMinutes <= 90) {
    score += 55
  } else if (effectiveBufferMinutes <= 210) {
    score += 36
  } else if (effectiveBufferMinutes <= 420) {
    score += 18
  } else {
    score += 5
  }

  // Age since food preparation
  if (foodAgeMinutes >= 240) {
    score += 22
  } else if (foodAgeMinutes >= 120) {
    score += 12
  } else {
    score += 4
  }

  // Cooked / dairy perishability boost
  const catLower = request.foodCategory.toLowerCase()
  if (catLower.includes('cooked') || catLower.includes('dairy')) {
    score += 12
  }

  let level: UrgencyLevel = 'Normal'
  if (minutesRemaining <= 150 || effectiveBufferMinutes <= 105 || score >= 78) {
    level = 'Critical'
  } else if (minutesRemaining <= 360 || effectiveBufferMinutes <= 260 || score >= 48) {
    level = 'High'
  }

  const reasons: string[] = [
    minutesRemaining <= 0
      ? 'Safe consumption window expired / immediate check'
      : `${formatMinutesCompact(minutesRemaining)} left until safe deadline`,
    `Prepared ${formatMinutesCompact(foodAgeMinutes)} ago`,
    storageFactorText,
    `~${collectionMins} min collection time`,
  ]

  return {
    level,
    score: Math.min(100, score),
    minutesRemaining,
    effectiveBufferMinutes,
    foodAgeMinutes,
    reasons,
  }
}

export function formatMinutesCompact(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m'
  const hrs = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24)
    const remHrs = hrs % 24
    return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`
  }
  if (hrs > 0) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
  return `${mins}m`
}

export function formatDateTimeShort(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
