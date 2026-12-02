import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Navigation, Phone, CheckCircle2, XCircle, Loader2, RotateCcw, Crosshair, Package, ArrowLeft } from 'lucide-react'
import { getActiveBatch, updateBatch } from '../lib/store'
import { smartGeocode, extractCoordsFromLink } from '../lib/geocode'
import { sortByNearest, totalRouteDistance, estimateDriveTime, formatDistance, formatTime, formatPhone } from '../lib/route'
import { Package as PkgType } from '../lib/types'
import RouteMap from '../components/RouteMap'

type ViewMode = 'list' | 'map'

export default function RouteView() {
  const navigate = useNavigate()
  const [batch, setBatch] = useState(getActiveBatch())
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [geocoding, setGeocoding] = useState(false)
  const [geocodeProgress, setGeocodeProgress] = useState({ done: 0, total: 0 })
  const [startLat, setStartLat] = useState<number | null>(batch?.startLat || null)
  const [startLng, setStartLng] = useState<number | null>(batch?.startLng || null)
  const [gettingLocation, setGettingLocation] = useState(false)
  const [sorted, setSorted] = useState(false)
  const [showFailModal, setShowFailModal] = useState<string | null>(null)
  const [gpsWarning, setGpsWarning] = useState<string | null>(null)

  if (!batch || batch.packages.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-20 text-center">
        <Package size={48} className="text-gray-300 mx-auto mb-4" />
        <h2 className="font-bold text-gray-700 mb-2">لا توجد طرود</h2>
        <p className="text-sm text-gray-500 mb-6">أضف طرود أولاً لعرض المسار</p>
        <button onClick={() => navigate('/add')} className="bg-brand-600 text-white px-6 py-3 rounded-xl font-semibold text-sm touch-active">
          إضافة طرود
        </button>
      </div>
    )
  }

  const packages = batch.packages

  // Get current location
  const getCurrentLocation = useCallback(() => {
    setGettingLocation(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setStartLat(pos.coords.latitude)
        setStartLng(pos.coords.longitude)
        const updated = { ...batch, startLat: pos.coords.latitude, startLng: pos.coords.longitude }
        updateBatch(updated)
        setBatch(updated)
        setGettingLocation(false)
      },
      err => {
        console.error('GPS error:', err)
        // Default to central Cairo if GPS fails
        setStartLat(30.0444)
        setStartLng(31.2357)
        setGettingLocation(false)
        setGpsWarning('تعذر تحديد موقعك الحالي. تم استخدام وسط القاهرة كنقطة بداية. يمكنك تفعيل الـ GPS والمحاولة مرة أخرى.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [batch])

  // Geocode all packages
  const geocodeAll = useCallback(async () => {
    if (!batch) return
    setGeocoding(true)
    const pkgs = [...batch.packages]
    const needGeocoding = pkgs.filter(p => p.lat === null && p.geocodeConfidence !== 'failed')
    setGeocodeProgress({ done: 0, total: needGeocoding.length })

    for (let i = 0; i < needGeocoding.length; i++) {
      const pkg = needGeocoding[i]

      // Check for location link in notes
      let locationLink: string | undefined
      const linkMatch = pkg.notes.match(/📍\s*(.+)/)?.[1]
      if (linkMatch) locationLink = linkMatch

      try {
        const result = await smartGeocode(pkg.addressText, locationLink)
        if (result) {
          pkg.lat = result.lat
          pkg.lng = result.lng
          pkg.geocodeConfidence = result.confidence
          pkg.resolvedAddress = result.formattedAddress
          pkg.locationSource = locationLink ? 'google_link' : 'text'
        } else {
          pkg.geocodeConfidence = 'failed'
        }
      } catch (err) {
        console.error('Geocode failed for:', pkg.addressText, err)
        pkg.geocodeConfidence = 'failed'
      }

      setGeocodeProgress({ done: i + 1, total: needGeocoding.length })

      // Small delay to avoid rate limiting
      if (i < needGeocoding.length - 1) {
        await new Promise(r => setTimeout(r, 300))
      }
    }

    // Sort if we have start position
    let sortedPkgs = pkgs
    if (startLat && startLng) {
      sortedPkgs = sortByNearest(pkgs, startLat, startLng)
      setSorted(true)
    }

    const updated = { ...batch, packages: sortedPkgs }
    updateBatch(updated)
    setBatch(updated)
    setGeocoding(false)
  }, [batch, startLat, startLng])

  // Sort route
  const sortRoute = useCallback(() => {
    if (!batch || !startLat || !startLng) return
    const sortedPkgs = sortByNearest([...batch.packages], startLat, startLng)
    const updated = { ...batch, packages: sortedPkgs }
    updateBatch(updated)
    setBatch(updated)
    setSorted(true)
  }, [batch, startLat, startLng])

  // Mark delivered
  const markDelivered = (pkgId: string) => {
    if (!batch) return
    const pkgs = batch.packages.map(p =>
      p.id === pkgId ? { ...p, status: 'delivered' as const, deliveredAt: new Date().toISOString() } : p
    )
    const updated = { ...batch, packages: pkgs }
    updateBatch(updated)
    setBatch(updated)
  }

  // Mark failed
  const markFailed = (pkgId: string, reason: string) => {
    if (!batch) return
    const pkgs = batch.packages.map(p =>
      p.id === pkgId ? { ...p, status: 'failed' as const, failureReason: reason } : p
    )
    const updated = { ...batch, packages: pkgs }
    updateBatch(updated)
    setBatch(updated)
    setShowFailModal(null)
  }

  // Reset status
  const resetStatus = (pkgId: string) => {
    if (!batch) return
    const pkgs = batch.packages.map(p =>
      p.id === pkgId ? { ...p, status: 'pending' as const, failureReason: '', deliveredAt: null } : p
    )
    const updated = { ...batch, packages: pkgs }
    updateBatch(updated)
    setBatch(updated)
  }

  // Navigate to package
  const navigateTo = (pkg: PkgType) => {
    if (pkg.lat && pkg.lng) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${pkg.lat},${pkg.lng}&travelmode=driving`, '_blank')
    }
  }

  // Complete batch
  const completeBatch = () => {
    if (!batch) return
    const updated = { ...batch, status: 'completed' as const }
    updateBatch(updated)
    navigate('/')
  }

  const pendingPkgs = packages.filter(p => p.status === 'pending')
  const deliveredPkgs = packages.filter(p => p.status === 'delivered')
  const failedPkgs = packages.filter(p => p.status === 'failed')
  const geocodedCount = packages.filter(p => p.lat !== null).length
  const totalDist = totalRouteDistance(packages)
  const estTime = estimateDriveTime(pendingPkgs)
  const nextPending = packages.find(p => p.status === 'pending' && p.lat !== null)

  const confidenceColor = (c: string | null) => {
    switch (c) {
      case 'high': case 'manual': return 'bg-green-100 text-green-700'
      case 'medium': return 'bg-amber-100 text-amber-700'
      case 'low': return 'bg-orange-100 text-orange-700'
      case 'failed': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-500'
    }
  }

  const confidenceLabel = (c: string | null) => {
    switch (c) {
      case 'high': case 'manual': return 'دقيق'
      case 'medium': return 'تقريبي'
      case 'low': return 'ضعيف'
      case 'failed': return 'فشل'
      default: return 'غير محدد'
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4">
      {/* Header */}
      <div className="pt-6 pb-2">
        <h1 className="text-lg font-bold text-gray-800">المسار</h1>
        <p className="text-xs text-gray-500">
          {batch.city} · {packages.length} طرد · {geocodedCount} محدد الموقع
        </p>
      </div>

      {/* GPS Warning Banner */}
      {gpsWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 flex items-start gap-2">
          <span className="text-amber-500 mt-0.5 shrink-0">⚠️</span>
          <div className="flex-1">
            <p className="text-xs text-amber-700">{gpsWarning}</p>
            <button
              onClick={() => { setGpsWarning(null); getCurrentLocation() }}
              className="text-xs font-semibold text-amber-600 mt-1 underline"
            >
              إعادة المحاولة
            </button>
          </div>
          <button onClick={() => setGpsWarning(null)} className="text-amber-400 text-lg leading-none">×</button>
        </div>
      )}

      {/* Step 1: Set Start Location */}
      {!startLat && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <h3 className="font-bold text-sm text-gray-800 mb-2 flex items-center gap-2">
            <Crosshair size={16} className="text-brand-600" />
            الخطوة 1: حدد نقطة البداية
          </h3>
          <p className="text-xs text-gray-500 mb-4">أين أنت الآن؟ سنرتب الطرود من الأقرب للأبعد</p>
          <button
            onClick={getCurrentLocation}
            disabled={gettingLocation}
            className="w-full bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active disabled:opacity-60"
          >
            {gettingLocation ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                جاري تحديد الموقع...
              </>
            ) : (
              <>
                <Crosshair size={18} />
                استخدم موقعي الحالي
              </>
            )}
          </button>
        </div>
      )}

      {/* Step 2: Geocode */}
      {startLat && !sorted && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <h3 className="font-bold text-sm text-gray-800 mb-2 flex items-center gap-2">
            <MapPin size={16} className="text-brand-600" />
            الخطوة 2: تحديد مواقع العناوين
          </h3>
          <p className="text-xs text-gray-500 mb-4">سنبحث عن كل عنوان على الخريطة ونرتبهم</p>

          {geocoding ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-brand-600">جاري البحث...</span>
                <span className="text-xs text-gray-500">{geocodeProgress.done}/{geocodeProgress.total}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all duration-300"
                  style={{ width: geocodeProgress.total > 0 ? `${(geocodeProgress.done / geocodeProgress.total) * 100}%` : '0%' }}
                />
              </div>
            </div>
          ) : (
            <button
              onClick={geocodeAll}
              className="w-full bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active"
            >
              <MapPin size={18} />
              حدد المواقع ورتب المسار
            </button>
          )}
        </div>
      )}

      {/* Summary Bar */}
      {sorted && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-lg font-bold text-brand-600">{pendingPkgs.length}</div>
                <div className="text-[10px] text-gray-500">متبقي</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{deliveredPkgs.length}</div>
                <div className="text-[10px] text-gray-500">تم</div>
              </div>
              {failedPkgs.length > 0 && (
                <div className="text-center">
                  <div className="text-lg font-bold text-red-600">{failedPkgs.length}</div>
                  <div className="text-[10px] text-gray-500">فشل</div>
                </div>
              )}
            </div>
            <div className="text-left">
              <div className="text-xs text-gray-500">{formatDistance(totalDist)} · ~{formatTime(estTime)}</div>
            </div>
          </div>

          {/* Re-sort button */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => { getCurrentLocation(); setSorted(false); }}
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 touch-active"
            >
              <RotateCcw size={14} />
              أعد الترتيب من موقعي
            </button>
            {pendingPkgs.length === 0 && (
              <button
                onClick={completeBatch}
                className="flex-1 bg-green-600 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 touch-active"
              >
                <CheckCircle2 size={14} />
                إنهاء الشحنة
              </button>
            )}
          </div>
        </div>
      )}

      {/* View Toggle */}
      {sorted && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setViewMode('list')}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${viewMode === 'list' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            القائمة
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${viewMode === 'map' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            الخريطة
          </button>
        </div>
      )}

      {/* Map View */}
      {sorted && viewMode === 'map' && (
        <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-100 mb-4" style={{ height: '400px' }}>
          <RouteMap
            packages={packages}
            startLat={startLat!}
            startLng={startLng!}
          />
        </div>
      )}

      {/* Package List */}
      {sorted && viewMode === 'list' && (
        <div className="space-y-3 mb-6">
          {packages.map((pkg, i) => (
            <div
              key={pkg.id}
              className={`bg-white rounded-2xl p-4 shadow-sm border transition ${
                pkg.status === 'delivered' ? 'border-green-200 opacity-60' :
                pkg.status === 'failed' ? 'border-red-200 opacity-60' :
                'border-gray-100'
              }`}
            >
              {/* Top row */}
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 font-bold text-sm ${
                  pkg.status === 'delivered' ? 'bg-green-100 text-green-700' :
                  pkg.status === 'failed' ? 'bg-red-100 text-red-700' :
                  'bg-brand-600 text-white'
                }`}>
                  {pkg.status === 'delivered' ? '✓' : pkg.status === 'failed' ? '✕' : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-gray-800">{pkg.customerName}</span>
                    {pkg.orderNumber && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">#{pkg.orderNumber}</span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${confidenceColor(pkg.geocodeConfidence)}`}>
                      {confidenceLabel(pkg.geocodeConfidence)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">{pkg.addressText}</p>
                  {pkg.resolvedAddress && pkg.resolvedAddress !== pkg.addressText && (
                    <p className="text-[10px] text-gray-400 mt-0.5">📍 {pkg.resolvedAddress}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2">
                    {pkg.distanceFromPrev !== null && (
                      <span className="text-[10px] text-gray-400 flex items-center gap-1">
                        <ArrowLeft size={10} />
                        {formatDistance(pkg.distanceFromPrev)}
                      </span>
                    )}
                    {pkg.codAmount && (
                      <span className="text-[10px] font-semibold text-green-600">{pkg.codAmount} ج.م</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              {pkg.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => markDelivered(pkg.id)}
                    className="flex-1 bg-green-50 text-green-700 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 touch-active hover:bg-green-100 transition"
                  >
                    <CheckCircle2 size={14} />
                    تم التوصيل
                  </button>
                  <button
                    onClick={() => setShowFailModal(pkg.id)}
                    className="bg-red-50 text-red-600 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 touch-active hover:bg-red-100 transition"
                  >
                    <XCircle size={14} />
                  </button>
                  <a
                    href={`tel:${formatPhone(pkg.phone)}`}
                    className="bg-blue-50 text-blue-600 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center touch-active hover:bg-blue-100 transition"
                  >
                    <Phone size={14} />
                  </a>
                  {pkg.lat && (
                    <button
                      onClick={() => navigateTo(pkg)}
                      className="bg-brand-50 text-brand-600 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center touch-active hover:bg-brand-100 transition"
                    >
                      <Navigation size={14} />
                    </button>
                  )}
                </div>
              )}

              {/* Delivered/Failed status */}
              {pkg.status !== 'pending' && (
                <div className="flex items-center justify-between mt-3">
                  <span className={`text-xs font-medium ${pkg.status === 'delivered' ? 'text-green-600' : 'text-red-600'}`}>
                    {pkg.status === 'delivered' ? '✓ تم التوصيل' : `✕ فشل: ${pkg.failureReason}`}
                  </span>
                  <button
                    onClick={() => resetStatus(pkg.id)}
                    className="text-[10px] text-gray-400 underline touch-active"
                  >
                    تراجع
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Navigate to Next FAB */}
      {sorted && nextPending && (
        <div className="fixed bottom-20 inset-x-0 px-4 pb-2 z-40">
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => navigateTo(nextPending)}
              className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-600/30 touch-active"
            >
              <Navigation size={18} />
              اتجه للطرد التالي: {nextPending.customerName}
              {nextPending.distanceFromPrev !== null && (
                <span className="text-xs opacity-75">({formatDistance(nextPending.distanceFromPrev)})</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Fail Reason Modal */}
      {showFailModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setShowFailModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">سبب الفشل</h2>
            <div className="space-y-2">
              {['العميل غير موجود', 'عنوان خاطئ', 'رفض الاستلام', 'الهاتف مغلق', 'سبب آخر'].map(reason => (
                <button
                  key={reason}
                  onClick={() => markFailed(showFailModal, reason)}
                  className="w-full text-right bg-gray-50 hover:bg-gray-100 py-3 px-4 rounded-xl text-sm font-medium text-gray-700 transition touch-active"
                >
                  {reason}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowFailModal(null)}
              className="w-full mt-3 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm touch-active"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
