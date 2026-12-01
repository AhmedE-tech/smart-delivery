import { Package } from './types'

// Haversine distance in km
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// Sort packages by nearest-neighbor from start point
export function sortByNearest(
  packages: Package[],
  startLat: number,
  startLng: number
): Package[] {
  const geocoded = packages.filter(p => p.lat !== null && p.lng !== null)
  const notGeocoded = packages.filter(p => p.lat === null || p.lng === null)

  const sorted: Package[] = []
  const remaining = [...geocoded]
  let currentLat = startLat
  let currentLng = startLng

  while (remaining.length > 0) {
    let nearestIdx = 0
    let nearestDist = Infinity

    for (let i = 0; i < remaining.length; i++) {
      const dist = haversineDistance(currentLat, currentLng, remaining[i].lat!, remaining[i].lng!)
      if (dist < nearestDist) {
        nearestDist = dist
        nearestIdx = i
      }
    }

    const nearest = remaining.splice(nearestIdx, 1)[0]
    nearest.sortOrder = sorted.length + 1
    nearest.distanceFromPrev = Math.round(nearestDist * 10) / 10
    sorted.push(nearest)

    currentLat = nearest.lat!
    currentLng = nearest.lng!
  }

  // Add non-geocoded packages at the end
  notGeocoded.forEach((p, i) => {
    p.sortOrder = sorted.length + i + 1
    p.distanceFromPrev = null
    sorted.push(p)
  })

  return sorted
}

// Calculate total route distance
export function totalRouteDistance(packages: Package[]): number {
  return packages.reduce((sum, p) => sum + (p.distanceFromPrev || 0), 0)
}

// Estimate drive time (rough: avg 30 km/h in city + 2 min per stop)
export function estimateDriveTime(packages: Package[]): number {
  const totalKm = totalRouteDistance(packages)
  const driveMinutes = (totalKm / 30) * 60
  const stopMinutes = packages.filter(p => p.status === 'pending').length * 2
  return Math.round(driveMinutes + stopMinutes)
}

// Format phone number
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('2')) return digits.substring(1) // remove country code
  return digits
}

// Format distance
export function formatDistance(km: number | null): string {
  if (km === null) return '—'
  if (km < 1) return `${Math.round(km * 1000)} م`
  return `${km.toFixed(1)} كم`
}

// Format time
export function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes} دقيقة`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (mins === 0) return `${hours} ساعة`
  return `${hours} ساعة و ${mins} دقيقة`
}
