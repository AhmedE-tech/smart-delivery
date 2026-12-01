import { useNavigate } from 'react-router-dom'
import { Package, PlusCircle, Map, Clock, CheckCircle2, Truck } from 'lucide-react'
import { getBatches, getActiveBatch, createBatch } from '../lib/store'
import { useState } from 'react'

export default function Home() {
  const navigate = useNavigate()
  const [showNewBatch, setShowNewBatch] = useState(false)
  const [city, setCity] = useState('')
  const activeBatch = getActiveBatch()
  const allBatches = getBatches()

  const handleCreateBatch = () => {
    if (!city.trim()) return
    createBatch(city.trim())
    setShowNewBatch(false)
    setCity('')
    navigate('/add')
  }

  const delivered = activeBatch?.packages.filter(p => p.status === 'delivered').length || 0
  const total = activeBatch?.packages.length || 0
  const pending = total - delivered
  const failed = activeBatch?.packages.filter(p => p.status === 'failed').length || 0

  return (
    <div className="max-w-lg mx-auto px-4">
      {/* Header */}
      <div className="pt-6 pb-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center">
            <Truck size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-brand-600">توصيل ذكي</h1>
            <p className="text-xs text-gray-500">رتّب طرودك، وفّر وقتك</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {activeBatch && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
            <div className="text-2xl font-bold text-brand-600">{total}</div>
            <div className="text-xs text-gray-500 mt-1">إجمالي</div>
          </div>
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
            <div className="text-2xl font-bold text-green-600">{delivered}</div>
            <div className="text-xs text-gray-500 mt-1">تم التوصيل</div>
          </div>
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
            <div className="text-2xl font-bold text-amber-600">{pending}</div>
            <div className="text-xs text-gray-500 mt-1">متبقي</div>
          </div>
        </div>
      )}

      {/* Active Batch */}
      {activeBatch ? (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-lg text-gray-800">الشحنة الحالية</h2>
            <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-semibold">
              نشط
            </span>
          </div>
          <div className="text-sm text-gray-600 mb-4 flex items-center gap-2">
            <Map size={14} />
            <span>{activeBatch.city || 'بدون مدينة'}</span>
            <span className="text-gray-300 mx-1">·</span>
            <Clock size={14} />
            <span>{new Date(activeBatch.createdAt).toLocaleDateString('ar-EG')}</span>
          </div>

          {/* Progress Bar */}
          {total > 0 && (
            <div className="mb-4">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full transition-all duration-500"
                  style={{ width: `${(delivered / total) * 100}%` }}
                />
              </div>
              <div className="text-xs text-gray-500 mt-1 text-left">{delivered}/{total}</div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/add')}
              className="flex-1 bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active hover:bg-brand-700 transition"
            >
              <PlusCircle size={18} />
              إضافة طرود
            </button>
            <button
              onClick={() => navigate('/route')}
              className="flex-1 bg-gray-100 text-brand-600 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active hover:bg-gray-200 transition"
            >
              <Map size={18} />
              عرض المسار
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-4 text-center">
          <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Package size={32} className="text-brand-600" />
          </div>
          <h2 className="font-bold text-lg text-gray-800 mb-2">لا توجد شحنة نشطة</h2>
          <p className="text-sm text-gray-500 mb-6">ابدأ شحنة جديدة لترتيب طرودك</p>
          <button
            onClick={() => setShowNewBatch(true)}
            className="bg-brand-600 text-white py-3 px-8 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 mx-auto touch-active hover:bg-brand-700 transition"
          >
            <PlusCircle size={18} />
            شحنة جديدة
          </button>
        </div>
      )}

      {/* Quick Start New Batch */}
      {activeBatch && (
        <button
          onClick={() => setShowNewBatch(true)}
          className="w-full bg-white rounded-2xl p-4 shadow-sm border border-dashed border-gray-300 text-gray-500 font-medium text-sm flex items-center justify-center gap-2 touch-active hover:border-brand-500 hover:text-brand-600 transition mb-4"
        >
          <PlusCircle size={18} />
          شحنة جديدة
        </button>
      )}

      {/* Past Batches */}
      {allBatches.filter(b => b.status === 'completed').length > 0 && (
        <div className="mt-6">
          <h3 className="font-bold text-gray-700 mb-3">الشحنات السابقة</h3>
          {allBatches.filter(b => b.status === 'completed').slice(0, 5).map(batch => (
            <div key={batch.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-2 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm text-gray-800">{batch.city}</div>
                <div className="text-xs text-gray-400">
                  {new Date(batch.createdAt).toLocaleDateString('ar-EG')} · {batch.packages.length} طرد
                </div>
              </div>
              <CheckCircle2 size={20} className="text-green-500" />
            </div>
          ))}
        </div>
      )}

      {/* New Batch Modal */}
      {showNewBatch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setShowNewBatch(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">شحنة جديدة</h2>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              المدينة / المنطقة
            </label>
            <input
              type="text"
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="مثال: مدينة بدر"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:border-brand-600 focus:ring-1 focus:ring-brand-600 outline-none mb-4"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleCreateBatch()}
            />
            <div className="flex gap-3">
              <button
                onClick={handleCreateBatch}
                className="flex-1 bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm touch-active"
              >
                ابدأ
              </button>
              <button
                onClick={() => setShowNewBatch(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm touch-active"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
