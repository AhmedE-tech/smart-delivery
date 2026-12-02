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

// Known Egyptian areas with approximate center coordinates
const KNOWN_AREAS: Record<string, { lat: number; lng: number; zoom: string }> = {
  'العبور': { lat: 30.2444, lng: 31.4826, zoom: 'مدينة العبور' },
  'مدينه العبور': { lat: 30.2444, lng: 31.4826, zoom: 'مدينة العبور' },
  'مدينة العبور': { lat: 30.2444, lng: 31.4826, zoom: 'مدينة العبور' },
  'بدر': { lat: 30.1400, lng: 31.7200, zoom: 'مدينة بدر' },
  'مدينه بدر': { lat: 30.1400, lng: 31.7200, zoom: 'مدينة بدر' },
  'مدينة بدر': { lat: 30.1400, lng: 31.7200, zoom: 'مدينة بدر' },
  'الشروق': { lat: 30.1575, lng: 31.6250, zoom: 'مدينة الشروق' },
  'مدينه الشروق': { lat: 30.1575, lng: 31.6250, zoom: 'مدينة الشروق' },
  'العاشر من رمضان': { lat: 30.2978, lng: 31.7629, zoom: 'العاشر من رمضان' },
  '10 رمضان': { lat: 30.2978, lng: 31.7629, zoom: 'العاشر من رمضان' },
  'مدينه نصر': { lat: 30.0511, lng: 31.3656, zoom: 'مدينة نصر' },
  'مدينة نصر': { lat: 30.0511, lng: 31.3656, zoom: 'مدينة نصر' },
  'مصر الجديده': { lat: 30.0866, lng: 31.3400, zoom: 'مصر الجديدة' },
  'مصر الجديدة': { lat: 30.0866, lng: 31.3400, zoom: 'مصر الجديدة' },
  'المعادي': { lat: 29.9602, lng: 31.2569, zoom: 'المعادي' },
  'حلوان': { lat: 29.8419, lng: 31.3342, zoom: 'حلوان' },
  'الهرم': { lat: 30.0131, lng: 31.2089, zoom: 'الهرم' },
  'فيصل': { lat: 30.0180, lng: 31.1930, zoom: 'فيصل' },
  'اكتوبر': { lat: 29.9375, lng: 30.9271, zoom: '6 أكتوبر' },
  '6 اكتوبر': { lat: 29.9375, lng: 30.9271, zoom: '6 أكتوبر' },
  'الشيخ زايد': { lat: 30.0392, lng: 30.9800, zoom: 'الشيخ زايد' },
  'زايد': { lat: 30.0392, lng: 30.9800, zoom: 'الشيخ زايد' },
  'الرحاب': { lat: 30.0617, lng: 31.4931, zoom: 'الرحاب' },
  'مدينتي': { lat: 30.1050, lng: 31.6250, zoom: 'مدينتي' },
  'التجمع': { lat: 30.0084, lng: 31.4300, zoom: 'التجمع الخامس' },
  'التجمع الخامس': { lat: 30.0084, lng: 31.4300, zoom: 'التجمع الخامس' },
  'القاهره الجديده': { lat: 30.0300, lng: 31.4700, zoom: 'القاهرة الجديدة' },
  'القاهرة الجديدة': { lat: 30.0300, lng: 31.4700, zoom: 'القاهرة الجديدة' },
  'المقطم': { lat: 30.0100, lng: 31.3100, zoom: 'المقطم' },
  'عين شمس': { lat: 30.1314, lng: 31.3283, zoom: 'عين شمس' },
  'شبرا': { lat: 30.1142, lng: 31.2461, zoom: 'شبرا' },
  'الاسكندريه': { lat: 31.2001, lng: 29.9187, zoom: 'الإسكندرية' },
  'الإسكندرية': { lat: 31.2001, lng: 29.9187, zoom: 'الإسكندرية' },
  'طنطا': { lat: 30.7865, lng: 31.0004, zoom: 'طنطا' },
  'المنصوره': { lat: 31.0409, lng: 31.3785, zoom: 'المنصورة' },
  'المنصورة': { lat: 31.0409, lng: 31.3785, zoom: 'المنصورة' },
  'الزقازيق': { lat: 30.5877, lng: 31.5020, zoom: 'الزقازيق' },
  'بنها': { lat: 30.4660, lng: 31.1842, zoom: 'بنها' },
  'دمياط': { lat: 31.4175, lng: 31.8144, zoom: 'دمياط' },
  'بورسعيد': { lat: 31.2653, lng: 32.3019, zoom: 'بورسعيد' },
  'السويس': { lat: 29.9668, lng: 32.5498, zoom: 'السويس' },
  'الاسماعيليه': { lat: 30.5965, lng: 32.2715, zoom: 'الإسماعيلية' },
  'الإسماعيلية': { lat: 30.5965, lng: 32.2715, zoom: 'الإسماعيلية' },
  'سوهاج': { lat: 26.5591, lng: 31.6948, zoom: 'سوهاج' },
  'اسيوط': { lat: 27.1783, lng: 31.1859, zoom: 'أسيوط' },
  'أسيوط': { lat: 27.1783, lng: 31.1859, zoom: 'أسيوط' },
  'المنيا': { lat: 28.0871, lng: 30.7618, zoom: 'المنيا' },
  'الجيزه': { lat: 30.0131, lng: 31.2089, zoom: 'الجيزة' },
  'الجيزة': { lat: 30.0131, lng: 31.2089, zoom: 'الجيزة' },
  'السلام': { lat: 30.1600, lng: 31.3700, zoom: 'حي السلام' },
  'المطريه': { lat: 30.1200, lng: 31.3133, zoom: 'المطرية' },
  'المطرية': { lat: 30.1200, lng: 31.3133, zoom: 'المطرية' },
  'الزيتون': { lat: 30.1033, lng: 31.3100, zoom: 'حدائق الزيتون' },
  'عابدين': { lat: 30.0444, lng: 31.2510, zoom: 'عابدين' },
  'وسط البلد': { lat: 30.0444, lng: 31.2357, zoom: 'وسط البلد القاهرة' },
  'الدقي': { lat: 30.0392, lng: 31.2122, zoom: 'الدقي' },
  'العجوزه': { lat: 30.0567, lng: 31.2008, zoom: 'العجوزة' },
  'العجوزة': { lat: 30.0567, lng: 31.2008, zoom: 'العجوزة' },
  'المهندسين': { lat: 30.0586, lng: 31.2056, zoom: 'المهندسين' },
  'الزمالك': { lat: 30.0603, lng: 31.2222, zoom: 'الزمالك' },
}

// Extract coordinates from various link formats
export function extractCoordsFromLink(input: string): { lat: number; lng: number } | null {
  const patterns = [
    /[?&]q=([-\d.]+),([-\d.]+)/,
    /@([-\d.]+),([-\d.]+)/,
    /ll=([-\d.]+),([-\d.]+)/,
    /place\/([-\d.]+),([-\d.]+)/,
    /dir\/([-\d.]+),([-\d.]+)/,
    /!3d([-\d.]+)!4d([-\d.]+)/,
    /daddr=([-\d.]+),([-\d.]+)/,
    /saddr=([-\d.]+),([-\d.]+)/,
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
    if (lat >= 20 && lat <= 35 && lng >= 24 && lng <= 37) {
      return { lat, lng }
    }
  }

  return null
}

// Extract the main city/area from an address
function extractCity(address: string): { name: string; lat: number; lng: number; zoom: string } | null {
  const normalized = normalizeArabic(address)
  // Try longest matches first (e.g. "مدينه العبور" before "العبور")
  const sorted = Object.keys(KNOWN_AREAS).sort((a, b) => b.length - a.length)
  for (const city of sorted) {
    if (normalized.includes(normalizeArabic(city))) {
      const area = KNOWN_AREAS[city]
      return { name: city, ...area }
    }
  }
  return null
}

// Extract the neighborhood/district part from address
function extractNeighborhood(address: string): string {
  const normalized = normalizeArabic(address)
  // Look for "الحي" followed by a descriptor
  const heyMatch = normalized.match(/الحي\s+([؀-ۿ\s]+?)(?:\s+(?:عماره|شارع|بجوار|خلف|امام|قريب|بلوك|عمارة|ش\s)|\s*$)/)
  if (heyMatch) return 'الحي ' + heyMatch[1].trim()

  // Look for "حي" at the start or after the city
  const heyMatch2 = normalized.match(/حي\s+([؀-ۿ]+)/)
  if (heyMatch2) return 'حي ' + heyMatch2[1].trim()

  return ''
}

// Clean address: remove noise words, keep the meaningful parts
function cleanAddress(address: string): string {
  const noise = ['بجوار', 'خلف', 'امام', 'قريب من', 'بالقرب من', 'جنب', 'ع ناصيه', 'على ناصيه', 'ناصيه', 'عند']
  let cleaned = normalizeArabic(address)
  // Don't remove noise, they are landmarks — but simplify
  return cleaned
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

      return { lat, lng, formattedAddress: result.formatted_address, confidence }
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

// Main Google geocoding — tries multiple strategies
export async function geocodeAddress(address: string): Promise<GeoResult | null> {
  let result = await googleGeocode(address)
  if (result && result.confidence !== 'low') return result

  const city = extractCity(address)
  if (city && !result) {
    result = await googleGeocode(`${address}, ${city.zoom}, مصر`)
    if (result) return result
  }

  result = await placesSearch(address + ' مصر')
  if (result) return result

  if (result) return result

  return await googleGeocode(address + ', Egypt')
}

// Nominatim with multiple query strategies — much smarter for Arabic addresses
async function nominatimQuery(query: string): Promise<GeoResult | null> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&accept-language=ar&countrycodes=eg`

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SmartDelivery/1.0' }
    })
    const data = await res.json()

    if (data.length > 0) {
      const importance = parseFloat(data[0].importance || '0')
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        formattedAddress: data[0].display_name,
        confidence: importance > 0.5 ? 'medium' : 'low',
      }
    }
  } catch (err) {
    console.error('Nominatim error:', err)
  }
  return null
}

// Smart Nominatim — tries multiple query simplifications
export async function geocodeWithNominatim(address: string): Promise<GeoResult | null> {
  const city = extractCity(address)
  const neighborhood = extractNeighborhood(address)

  // Strategy 1: Full address + Egypt
  let result = await nominatimQuery(address + ', مصر')
  if (result && result.confidence !== 'low') return result

  // Strategy 2: City + neighborhood
  if (city && neighborhood) {
    result = await nominatimQuery(`${neighborhood}, ${city.zoom}, مصر`)
    if (result) return result
  }

  // Strategy 3: Just the city/area name (at least get in the right area)
  if (city) {
    result = await nominatimQuery(city.zoom + ', مصر')
    if (result) {
      result.confidence = 'low' // city-level only
      return result
    }

    // Strategy 4: Use our hardcoded coordinates for the city
    return {
      lat: city.lat,
      lng: city.lng,
      formattedAddress: city.zoom,
      confidence: 'low',
    }
  }

  // Strategy 5: Try just significant words (remove numbers, common filler)
  const words = normalizeArabic(address).split(' ').filter(w =>
    w.length > 2 && !/^\d+$/.test(w) && !['عماره', 'شقه', 'بلوك', 'دور', 'شقة', 'عمارة'].includes(w)
  )
  if (words.length > 1) {
    result = await nominatimQuery(words.join(' ') + ', Egypt')
    if (result) return result
  }

  return result
}

// Smart geocode: master function
export async function smartGeocode(address: string, locationLink?: string): Promise<GeoResult | null> {
  // Priority 1: Direct coordinates from a link
  if (locationLink) {
    const coords = extractCoordsFromLink(locationLink)
    if (coords) {
      return { ...coords, formattedAddress: address, confidence: 'high' }
    }
  }

  // Priority 2: Check if address itself contains coords/link
  const embeddedCoords = extractCoordsFromLink(address)
  if (embeddedCoords) {
    return { ...embeddedCoords, formattedAddress: address, confidence: 'high' }
  }

  // Priority 3: Google Maps API (if key available)
  const { googleMapsApiKey } = getSettings()
  if (googleMapsApiKey) {
    const googleResult = await geocodeAddress(address)
    if (googleResult) return googleResult
  }

  // Priority 4: Nominatim with smart strategies
  const nominatimResult = await geocodeWithNominatim(address)
  if (nominatimResult) return nominatimResult

  // Priority 5: Last resort — if we can identify the city, use hardcoded coords
  const city = extractCity(address)
  if (city) {
    return {
      lat: city.lat,
      lng: city.lng,
      formattedAddress: city.zoom,
      confidence: 'low',
    }
  }

  return null
}
