export interface Package {
  id: string
  orderNumber: string
  customerName: string
  addressText: string
  phone: string
  notes: string
  codAmount: number | null
  lat: number | null
  lng: number | null
  geocodeConfidence: 'high' | 'medium' | 'low' | 'manual' | 'failed' | null
  resolvedAddress: string
  locationSource: 'text' | 'google_link' | 'whatsapp' | 'coordinates' | 'manual_pin'
  status: 'pending' | 'delivered' | 'failed'
  failureReason: string
  deliveredAt: string | null
  sortOrder: number
  distanceFromPrev: number | null
}

export interface Batch {
  id: string
  createdAt: string
  city: string
  status: 'active' | 'completed'
  startLat: number | null
  startLng: number | null
  packages: Package[]
}

export interface GeoResult {
  lat: number
  lng: number
  formattedAddress: string
  confidence: 'high' | 'medium' | 'low'
}
