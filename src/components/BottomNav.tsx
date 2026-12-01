import { useLocation, useNavigate } from 'react-router-dom'
import { Home, PlusCircle, Map, Settings } from 'lucide-react'

const tabs = [
  { path: '/', icon: Home, label: 'الرئيسية' },
  { path: '/add', icon: PlusCircle, label: 'إضافة' },
  { path: '/route', icon: Map, label: 'المسار' },
  { path: '/settings', icon: Settings, label: 'الإعدادات' },
]

export default function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-50 safe-bottom">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {tabs.map(tab => {
          const active = location.pathname === tab.path
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center justify-center w-full h-full touch-active transition-colors ${
                active ? 'text-brand-600' : 'text-gray-400'
              }`}
            >
              <tab.icon size={22} strokeWidth={active ? 2.5 : 1.5} />
              <span className={`text-[11px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
