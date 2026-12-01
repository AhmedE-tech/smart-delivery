import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import AddPackages from './pages/AddPackages'
import RouteView from './pages/RouteView'
import Settings from './pages/Settings'
import BottomNav from './components/BottomNav'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 font-cairo pb-20">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/add" element={<AddPackages />} />
          <Route path="/route" element={<RouteView />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        <BottomNav />
      </div>
    </BrowserRouter>
  )
}
