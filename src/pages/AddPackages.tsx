import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Plus, Trash2, Link2, Package, MapPin, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'
import { getActiveBatch, createBatch, addPackageToBatch, deletePackageFromBatch, generateId } from '../lib/store'
import { Package as PkgType } from '../lib/types'

export default function AddPackages() {
  const navigate = useNavigate()
  const batch = getActiveBatch()
  const [form, setForm] = useState({
    orderNumber: '',
    customerName: '',
    addressText: '',
    phone: '',
    notes: '',
    codAmount: '',
    locationLink: '',
  })
  const [showLink, setShowLink] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [added, setAdded] = useState<string[]>([])
  const [expandedPkgs, setExpandedPkgs] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  // Create batch if none exists
  if (!batch) {
    createBatch('شحنة جديدة')
    window.location.reload()
    return null
  }

  const handleAdd = () => {
    if (!form.customerName.trim() || !form.addressText.trim() || !form.phone.trim()) return

    const pkg: PkgType = {
      id: generateId(),
      orderNumber: form.orderNumber.trim(),
      customerName: form.customerName.trim(),
      addressText: form.addressText.trim(),
      phone: form.phone.trim().replace(/\s+/g, ''),
      notes: form.notes.trim(),
      codAmount: form.codAmount ? parseFloat(form.codAmount) : null,
      lat: null,
      lng: null,
      geocodeConfidence: null,
      resolvedAddress: '',
      locationSource: form.locationLink ? 'google_link' : 'text',
      status: 'pending',
      failureReason: '',
      deliveredAt: null,
      sortOrder: 0,
      distanceFromPrev: null,
    }

    // Store the location link in notes if provided (we'll process it during route optimization)
    if (form.locationLink.trim()) {
      pkg.notes = (pkg.notes ? pkg.notes + '\n' : '') + `📍 ${form.locationLink.trim()}`
    }

    addPackageToBatch(batch.id, pkg)
    setAdded(prev => [pkg.id, ...prev])

    // Reset form
    setForm({
      orderNumber: '',
      customerName: '',
      addressText: '',
      phone: '',
      notes: '',
      codAmount: '',
      locationLink: '',
    })
    setShowLink(false)
    nameRef.current?.focus()
  }

  const handleDelete = (pkgId: string) => {
    deletePackageFromBatch(batch.id, pkgId)
    setAdded(prev => prev.filter(id => id !== pkgId))
    // Force re-render
    window.dispatchEvent(new Event('storage'))
  }

  const handleBulkAdd = () => {
    const lines = bulkText.split('\n').filter(l => l.trim())
    for (const line of lines) {
      const pkg: PkgType = {
        id: generateId(),
        orderNumber: '',
        customerName: 'عميل',
        addressText: line.trim(),
        phone: '',
        notes: '',
        codAmount: null,
        lat: null,
        lng: null,
        geocodeConfidence: null,
        resolvedAddress: '',
        locationSource: 'text',
        status: 'pending',
        failureReason: '',
        deliveredAt: null,
        sortOrder: 0,
        distanceFromPrev: null,
      }
      addPackageToBatch(batch.id, pkg)
      setAdded(prev => [pkg.id, ...prev])
    }
    setBulkText('')
    setShowBulk(false)
  }

  // Re-read batch to get latest packages
  const currentBatch = getActiveBatch()!
  const packages = currentBatch.packages

  return (
    <div className="max-w-lg mx-auto px-4">
      {/* Header */}
      <div className="pt-6 pb-2 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-800">إضافة طرود</h1>
          <p className="text-xs text-gray-500">{currentBatch.city} · {packages.length} طرد</p>
        </div>
        {packages.length > 0 && (
          <button
            onClick={() => navigate('/route')}
            className="bg-brand-600 text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 touch-active"
          >
            <MapPin size={16} />
            رتّب المسار
          </button>
        )}
      </div>

      {/* Toggle Bulk */}
      <div className="flex gap-2 mb-4 mt-2">
        <button
          onClick={() => setShowBulk(false)}
          className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${!showBulk ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          إضافة فردية
        </button>
        <button
          onClick={() => setShowBulk(true)}
          className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${showBulk ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          إضافة جماعية
        </button>
      </div>

      {showBulk ? (
        /* Bulk Add */
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <p className="text-sm text-gray-600 mb-3">الصق العناوين، كل عنوان في سطر منفصل:</p>
          <textarea
            value={bulkText}
            onChange={e => setBulkText(e.target.value)}
            rows={6}
            placeholder="مدينة بدر الحي التاني بجوار مسجد الحبيب المصطفى
العبور شارع الاربعين سوبر ماركت أسواق المدينة
مدينة بدر بجوار عمي بشندي"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:border-brand-600 focus:ring-1 focus:ring-brand-600 outline-none resize-none"
          />
          <p className="text-xs text-gray-400 mt-1 mb-3">
            {bulkText.split('\n').filter(l => l.trim()).length} عنوان
          </p>
          <button
            onClick={handleBulkAdd}
            disabled={!bulkText.trim()}
            className="w-full bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm touch-active disabled:opacity-40"
          >
            إضافة الكل
          </button>
        </div>
      ) : (
        /* Single Add Form */
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <div className="space-y-3">
            {/* Row: Order + Name */}
            <div className="flex gap-3">
              <div className="w-1/3">
                <label className="text-xs font-medium text-gray-500 mb-1 block">رقم الطلب</label>
                <input
                  type="text"
                  value={form.orderNumber}
                  onChange={e => setForm({ ...form, orderNumber: e.target.value })}
                  placeholder="3513"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-500 mb-1 block">اسم العميل *</label>
                <input
                  ref={nameRef}
                  type="text"
                  value={form.customerName}
                  onChange={e => setForm({ ...form, customerName: e.target.value })}
                  placeholder="عبدالله السيد صالح"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">العنوان *</label>
              <textarea
                value={form.addressText}
                onChange={e => setForm({ ...form, addressText: e.target.value })}
                placeholder="مدينة بدر الحي التاني المحطه شارع التموين بجوار مسجد الحبيب المصطفى"
                rows={2}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none resize-none"
              />
            </div>

            {/* Location Link (collapsible) */}
            <button
              onClick={() => setShowLink(!showLink)}
              className="text-xs text-brand-600 font-medium flex items-center gap-1"
            >
              <Link2 size={12} />
              {showLink ? 'إخفاء رابط الموقع' : 'إضافة رابط موقع (اختياري)'}
            </button>
            {showLink && (
              <div>
                <input
                  type="text"
                  value={form.locationLink}
                  onChange={e => setForm({ ...form, locationLink: e.target.value })}
                  placeholder="https://maps.google.com/... أو 30.123, 31.456"
                  dir="ltr"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none text-left"
                />
                <p className="text-[10px] text-gray-400 mt-1">الصق رابط جوجل ماب أو واتساب أو إحداثيات</p>
              </div>
            )}

            {/* Row: Phone + Amount */}
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-500 mb-1 block">رقم الموبايل *</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none text-left"
                />
              </div>
              <div className="w-1/3">
                <label className="text-xs font-medium text-gray-500 mb-1 block">المبلغ (ج.م)</label>
                <input
                  type="number"
                  value={form.codAmount}
                  onChange={e => setForm({ ...form, codAmount: e.target.value })}
                  placeholder="269"
                  dir="ltr"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none text-left"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">ملاحظات</label>
              <input
                type="text"
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="ملاحظات إضافية..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-brand-600 outline-none"
              />
            </div>
          </div>

          {/* Add Button */}
          <button
            onClick={handleAdd}
            disabled={!form.customerName.trim() || !form.addressText.trim() || !form.phone.trim()}
            className="w-full mt-4 bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active disabled:opacity-40 hover:bg-brand-700 transition"
          >
            <Plus size={18} />
            إضافة الطرد
          </button>
        </div>
      )}

      {/* Added Packages List */}
      {packages.length > 0 && (
        <div className="mb-6">
          <button
            onClick={() => setExpandedPkgs(!expandedPkgs)}
            className="flex items-center justify-between w-full mb-3"
          >
            <h3 className="font-bold text-gray-700">الطرود المضافة ({packages.length})</h3>
            {expandedPkgs ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
          </button>

          {(expandedPkgs || packages.length <= 5) && (
            <div className="space-y-2">
              {[...packages].reverse().map((pkg, i) => (
                <div
                  key={pkg.id}
                  className={`bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-start gap-3 ${
                    added.includes(pkg.id) ? 'animate-[fadeIn_0.3s_ease]' : ''
                  }`}
                >
                  <div className="w-8 h-8 bg-brand-50 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-brand-600">{packages.length - i}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-gray-800 truncate">{pkg.customerName}</span>
                      {pkg.orderNumber && (
                        <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">#{pkg.orderNumber}</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{pkg.addressText}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-gray-400" dir="ltr">{pkg.phone}</span>
                      {pkg.codAmount && <span className="text-[10px] font-semibold text-green-600">{pkg.codAmount} ج.م</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(pkg.id)}
                    className="text-gray-300 hover:text-red-500 transition p-1 touch-active"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom action */}
      {packages.length >= 2 && (
        <div className="fixed bottom-20 inset-x-0 px-4 pb-2 z-40">
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => navigate('/route')}
              className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-green-600/30 touch-active hover:bg-green-700 transition"
            >
              <MapPin size={20} />
              رتّب المسار ({packages.length} طرد)
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
