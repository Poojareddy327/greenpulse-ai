import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import FloatingEcoAdvisor from './components/FloatingEcoAdvisor'
import Home from './pages/Home'
import Calculator from './pages/Calculator'
import Dashboard from './pages/Dashboard'
import WhatIfSimulatorPage from './pages/WhatIfSimulatorPage'
import AIAdvisor from './pages/AIAdvisor'
import Challenges from './pages/Challenges'
import Learning from './pages/Learning'
import CarbonOffsets from './pages/CarbonOffsets'
import CarbonComparison from './pages/CarbonComparison'
import Login from './pages/Login'
import Register from './pages/Register'

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EADBC8] text-[#2C1B10]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#2D6A4F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#5F4533]">Verifying GreenPulse session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

const AppShell = () => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EADBC8] text-[#2C1B10]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#2D6A4F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#5F4533]">Loading GreenPulse AI...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#EADBC8] text-[#2C1B10]">
      {user && <Navbar />}
      <main id="main-content" role="main" tabIndex="-1">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calculator"
            element={
              <ProtectedRoute>
                <Calculator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <Navigate to="/dashboard?tab=analytics" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/simulator"
            element={
              <ProtectedRoute>
                <WhatIfSimulatorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/what-if"
            element={
              <ProtectedRoute>
                <Navigate to="/simulator" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comparison"
            element={
              <ProtectedRoute>
                <CarbonComparison />
              </ProtectedRoute>
            }
          />
          <Route
            path="/offsets"
            element={
              <ProtectedRoute>
                <CarbonOffsets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-advisor"
            element={
              <ProtectedRoute>
                <AIAdvisor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/challenges"
            element={
              <ProtectedRoute>
                <Challenges />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learning"
            element={
              <ProtectedRoute>
                <Learning />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
        </Routes>
      </main>
      {user && location.pathname !== '/ai-advisor' && <Footer />}
      {user && <FloatingEcoAdvisor />}
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppShell />
      </Router>
    </AuthProvider>
  )
}

export default App
