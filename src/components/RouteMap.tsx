import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Package } from '../lib/types'

interface RouteMapProps {
  packages: Package[]
  startLat: number
  startLng: number
}

export default function RouteMap({ packages, startLat, startLng }: RouteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!mapRef.current) return

    // Clean up previous map
    if (mapInstance.current) {
      mapInstance.current.remove()
      mapInstance.current = null
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([startLat, startLng], 12)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map)

    // Zoom control top-left for RTL
    L.control.zoom({ position: 'topleft' }).addTo(map)

    // Start marker
    const startIcon = L.divIcon({
      className: 'number-marker start',
      html: '<div>📍</div>',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    })
    L.marker([startLat, startLng], { icon: startIcon })
      .addTo(map)
      .bindPopup('نقطة البداية')

    // Package markers
    const geocoded = packages.filter(p => p.lat !== null && p.lng !== null)
    const coords: [number, number][] = [[startLat, startLng]]

    geocoded.forEach((pkg, i) => {
      const isDelivered = pkg.status === 'delivered'
      const isFailed = pkg.status === 'failed'
      const cssClass = isDelivered ? 'number-marker delivered' : isFailed ? 'number-marker failed' : 'number-marker'

      const icon = L.divIcon({
        className: cssClass,
        html: `<div>${i + 1}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      })

      const marker = L.marker([pkg.lat!, pkg.lng!], { icon })
        .addTo(map)
        .bindPopup(`
          <div style="text-align:right;font-family:'Cairo',sans-serif;min-width:150px">
            <strong>${pkg.customerName}</strong><br/>
            <span style="font-size:12px;color:#666">${pkg.addressText}</span>
            ${pkg.codAmount ? `<br/><span style="font-size:12px;color:#16a34a;font-weight:600">${pkg.codAmount} ج.م</span>` : ''}
            ${pkg.phone ? `<br/><a href="tel:${pkg.phone}" style="font-size:12px;color:#2563eb">📞 ${pkg.phone}</a>` : ''}
          </div>
        `)

      coords.push([pkg.lat!, pkg.lng!])
    })

    // Draw route line
    if (coords.length > 1) {
      L.polyline(coords, {
        color: '#1a365d',
        weight: 3,
        opacity: 0.6,
        dashArray: '8, 8',
      }).addTo(map)
    }

    // Fit bounds
    if (coords.length > 1) {
      const bounds = L.latLngBounds(coords.map(c => L.latLng(c[0], c[1])))
      map.fitBounds(bounds, { padding: [40, 40] })
    }

    mapInstance.current = map

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [packages, startLat, startLng])

  return <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
}
