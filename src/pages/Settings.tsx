import { useState } from 'react'
import { Key, Info, Trash2, CheckCircle2 } from 'lucide-react'
import { getSettings, saveSettings, getBatches, saveBatches } from '../lib/store'

export default function Settings() {
  const [settings, setSettings] = useState(getSettings())
  const [saved, setSaved] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const handleSaveKey = () => {
    saveSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const clearAllData = () => {
    saveBatches([])
    setShowClearConfirm(false)
  }

  return (
    <div className="max-w-lg mx-auto px-4">
      <div className="pt-6 pb-4">
        <h1 className="text-lg font-bold text-gray-800">الإعدادات</h1>
      </div>

      {/* API Key */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-sm text-gray-800 mb-1 flex items-center gap-2">
          <Key size={16} className="text-brand-600" />
          مفتاح Google Maps API
        </h3>
        <p className="text-xs text-gray-500 mb-3">مطلوب لتحديد المواقع بدقة عالية. بدونه سنستخدم خدمة مجانية أقل دقة.</p>
        <input
          type="text"
          value={settings.googleMapsApiKey}
          onChange={e => setSettings({ ...settings, googleMapsApiKey: e.target.value })}
          placeholder="AIzaSy..."
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 focus:bg-white transition outline-none mb-3"
          dir="ltr"
        />
        <button
          onClick={handleSaveKey}
          className="w-full bg-brand-600 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 touch-active"
        >
          {saved ? (
            <>
              <CheckCircle2 size={16} />
              تم الحفظ!
            </>
          ) : (
            'حفظ المفتاح'
          )}
        </button>
      </div>

      {/* How to get API key */}
      <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100 mb-4">
        <h3 className="font-bold text-sm text-blue-800 mb-2 flex items-center gap-2">
          <Info size={16} />
          كيف تحصل على مفتاح API؟
        </h3>
        <ol className="text-xs text-blue-700 space-y-2 list-decimal pr-4" dir="rtl">
          <li>اذهب إلى <span className="font-mono text-[10px] bg-blue-100 px-1 rounded" dir="ltr">console.cloud.google.com</span></li>
          <li>أنشئ مشروع جديد أو اختر مشروع موجود</li>
          <li>فعّل Geocoding API و Places API</li>
          <li>أنشئ مفتاح API من قسم Credentials</li>
          <li>انسخ المفتاح والصقه هنا</li>
        </ol>
        <p className="text-[10px] text-blue-500 mt-3">💡 التطبيق يعمل بدون المفتاح لكن بدقة أقل في تحديد المواقع</p>
      </div>

      {/* Clear Data */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-sm text-gray-800 mb-1 flex items-center gap-2">
          <Trash2 size={16} className="text-red-500" />
          مسح البيانات
        </h3>
        <p className="text-xs text-gray-500 mb-3">حذف جميع الشحنات والبيانات المحفوظة</p>
        {showClearConfirm ? (
          <div className="flex gap-2">
            <button
              onClick={clearAllData}
              className="flex-1 bg-red-600 text-white py-3 rounded-xl font-semibold text-sm touch-active"
            >
              نعم، احذف الكل
            </button>
            <button
              onClick={() => setShowClearConfirm(false)}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm touch-active"
            >
              إلغاء
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-semibold text-sm touch-active"
          >
            مسح جميع البيانات
          </button>
        )}
      </div>

      {/* App Info */}
      <div className="text-center py-6">
        <p className="text-xs text-gray-400">توصيل ذكي v1.0</p>
        <p className="text-[10px] text-gray-300 mt-1">صُنع بـ ❤️ لأبطال التوصيل في مصر</p>
      </div>
    </div>
  )
}
