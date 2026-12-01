import { GeoResult } from './types'
import { getSettings } from './store'

// Normalize Arabic text for better geocoding
function normalizeArabic(text: string): string {
  return text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ً-ٟ]/g, '') // remove tashkeel
    .replace(/\s+/g, ' ')
    .trim()
}

// Extract coordinates from various link formats
export function extractCoordsFromLink(input: string): { lat: number; lng: number } | null {
  // Google Maps formats
  // https://maps.google.com/?q=30.123,31.456
  // https://www.google.com/maps?q=30.123,31.456
  // https://goo.gl/maps/xxx (can't resolve short links client-side)
  // https://maps.app.goo.gl/xxx
  // @30.123,31.456

  const patterns = [
    /[?&]q=([-\d.]+),([-\d.]+)/,
    /@([-\d.]+),([-\d.]+)/,
    /ll=([-\d.]+),([-\d.]+)/,
    /place\/([-\d.]+),([-\d.]+)/,
    /dir\/([-\d.]+),([-\d.]+)/,
  ]

  for (const pat of patterns) {
    const m = input.match(pat)
    if (m) {
      const lat = parseFloat(m[1])
      const lng = parseFloat(m[2])
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng }
      }
    }
  }

  // Raw coordinates: "30.123, 31.456" or "30.123,31.456"
  const rawCoords = input.trim().match(/^([-\d.]+)\s*,\s*([-\d.]+)$/)
  if (rawCoords) {
    const lat = parseFloat(rawCoords[1])
    const lng = parseFloat(rawCoords[2])
    if (lat >= 20 && lat <= 35 && lng >= 24 && lng <= 37) { // Egypt bounds
      return { lat, lng }
    }
  }

  return null
}

// Geocode using Google Maps Geocoding API
async function googleGeocode(address: string): Promise<GeoResult | null> {
  const { googleMapsApiKey } = getSettings()
  if (!googleMapsApiKey) return null

  const normalized = normalizeArabic(address)
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(normalized)}&region=eg&language=ar&components=country:EG&key=${googleMapsApiKey}`

  try {
    const res = await fetch(url)
    const data = await res.json()

    if (data.status === 'OK' && data.results.length > 0) {
      const result = data.results[0]
      const { lat, lng } = result.geometry.location
      const locationType = result.geometry.location_type

      let confidence: 'high' | 'medium' | 'low' = 'medium'
      if (locationType === 'ROOFTOP' || locationType === 'RANGE_INTERPOLATED') {
        confidence = 'high'
      } else if (locationType === 'GEOMETRIC_CENTER') {
        confidence = 'medium'
      } else {
        confidence = 'low'
      }

      return {
        lat,
        lng,
        formattedAddress: result.formatted_address,
        confidence,
      }
    }
  } catch (err) {
    console.error('Geocoding error:', err)
  }

  return null
}

// Geocode using Google Places Text Search (fallback)
async function placesSearch(query: string): Promise<GeoResult | null> {
  const { googleMapsApiKey } = getSettings()
  if (!googleMapsApiKey) return null

  const normalized = normalizeArabic(query)
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(normalized)}&region=eg&language=ar&key=${googleMapsApiKey}`

  try {
    const res = await fetch(url)
    const data = await res.json()

    if (data.status === 'OK' && data.results.length > 0) {
      const result = data.results[0]
      return {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
        formattedAddress: result.formatted_address || result.name,
        confidence: 'medium',
      }
    }
  } catch (err) {
    console.error('Places search error:', err)
  }

  return null
}

// Extract city/area from address for targeted search
function extractCity(address: string): string {
  const cities = [
    'العبور', 'مدينة بدر', 'بدر', 'الشروق', 'العاشر من رمضان', '10 رمضان',
    'مدينة نصر', 'مصر الجديده', 'المعادي', 'حلوان', 'الهرم', 'فيصل',
    'اكتوبر', '6 اكتوبر', 'الشيخ زايد', 'زايد', 'الرحاب', 'مدينتي',
    'التجمع', 'القاهره الجديده', 'المقطم', 'عين شمس', 'شبرا',
    'الاسكندريه', 'طنطا', 'المنصوره', 'الزقازيق', 'بنها', 'دمياط',
    'بورسعيد', 'السويس', 'الاسماعيليه', 'سوهاج', 'اسيوط', 'المنيا',
  ]

  const normalized = normalizeArabic(address)
  for (const city of cities) {
    if (normalized.includes(normalizeArabic(city))) {
      return city
    }
  }
  return ''
}

// Main geocoding function — tries multiple strategies
export async function geocodeAddress(address: string): Promise<GeoResult | null> {
  // Strategy 1: Try full address with Google Geocoding
  let result = await googleGeocode(address)
  if (result && result.confidence !== 'low') return result

  // Strategy 2: Extract city + try with city prefix for better context
  const city = extractCity(address)
  if (city && !result) {
    result = await googleGeocode(`${address}, ${city}, مصر`)
    if (result) return result
  }

  // Strategy 3: Try Google Places text search (better with landmarks)
  result = await placesSearch(address + ' مصر')
  if (result) return result

  // Strategy 4: If we got a low-confidence result from strategy 1, return it
  if (result) return result

  // Return the first result even if low confidence
  return await googleGeocode(address + ', Egypt')
}

// Nominatim (OpenStreetMap) fallback — free, no API key needed
export async function geocodeWithNominatim(address: string): Promise<GeoResult | null> {
  const normalized = normalizeArabic(address)
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(normalized + ', Egypt')}&format=json&limit=1&accept-language=ar&countrycodes=eg`

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SmartDelivery/1.0' }
    })
    const data = await res.json()

    if (data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        formattedAddress: data[0].display_name,
        confidence: 'medium',
      }
    }
  } catch (err) {
    console.error('Nominatim error:', err)
  }

  return null
}

// Smart geocode: tries Google first, falls back to Nominatim
export async function smartGeocode(address: string, locationLink?: string): Promise<GeoResult | null> {
  // Priority 1: Direct coordinates from a link
  if (locationLink) {
    const coords = extractCoordsFromLink(locationLink)
    if (coords) {
      return {
        ...coords,
        formattedAddress: address,
        confidence: 'high',
      }
    }
  }

  // Priority 2: Check if address itself contains coords/link
  const embeddedCoords = extractCoordsFromLink(address)
  if (embeddedCoords) {
    return {
      ...embeddedCoords,
      formattedAddress: address,
      confidence: 'high',
    }
  }

  // Priority 3: Google Maps API (if key available)
  const { googleMapsApiKey } = getSettings()
  if (googleMapsApiKey) {
    const googleResult = await geocodeAddress(address)
    if (googleResult) return googleResult
  }

  // Priority 4: Nominatim (free fallback)
  const nominatimResult = await geocodeWithNominatim(address)
  if (nominatimResult) return nominatimResult

  return null
}
