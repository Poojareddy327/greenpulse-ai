import { Link } from 'react-router-dom'
import { Activity, Leaf, Flame, Bot, Globe } from 'lucide-react'

const Footer = () => {
  const exploreLinks = [
    { label: 'Carbon Calculator', path: '/calculator' },
    { label: 'Carbon Dashboard & Analytics', path: '/dashboard' },
    { label: 'What-If Simulator', path: '/simulator' },
    { label: 'EcoSnap Challenges', path: '/challenges' },
  ]

  const intelligenceLinks = [
    { label: 'AI EcoAdvisor', path: '/ai-advisor' },
    { label: 'Eco Learning Hub', path: '/learning' },
    { label: 'Global Comparison', path: '/comparison' },
    { label: 'Carbon Offsets', path: '/offsets' },
  ]

  return (
    <footer className="relative z-10 border-t border-[#C5AC8D] bg-[#DFCBB3]/90 backdrop-blur-xl mt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center space-x-3 group">
              <div className="p-2 bg-[#2D6A4F] rounded-xl shadow-sm">
                <Activity className="w-5 h-5 text-[#FAF4EC]" />
              </div>
              <div>
                <span className="text-lg font-bold text-[#2C1B10] tracking-tight">
                  GreenPulse AI
                </span>
                <div className="text-[10px] text-[#2D6A4F] font-semibold tracking-wider uppercase">
                  Carbon Intelligence Platform
                </div>
              </div>
            </Link>
            <p className="text-sm text-[#5F4533] max-w-md leading-relaxed">
              Turning everyday travel, electricity, water, and food choices into measurable carbon
              savings, daily EcoSnap streaks, and practical multilingual AI advice.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#DCEAD9] text-[#1B4332] border border-[#AFC8AA] font-medium">
                <Flame className="w-3.5 h-3.5 text-[#2D6A4F]" />
                100-Day Live Plant Reward
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#F6EDE0] text-[#8B4F24] border border-[#C9B193] font-medium">
                <Bot className="w-3.5 h-3.5" />
                English • తెలుగు • Telugish Voice AI
              </span>
            </div>
          </div>

          {/* Core Tools */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2C1B10] mb-4 flex items-center gap-2">
              <Leaf className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Track &amp; Act
            </h3>
            <ul className="space-y-2.5">
              {exploreLinks.map(item => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-sm text-[#5F4533] hover:text-[#8B4F24] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Intelligence & Offsets */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2C1B10] mb-4 flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[#8B4F24]" />
              Learn &amp; Compare
            </h3>
            <ul className="space-y-2.5">
              {intelligenceLinks.map(item => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-sm text-[#5F4533] hover:text-[#8B4F24] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#C5AC8D] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5F4533]">
          <p>GreenPulse AI — Built for everyday climate action.</p>
          <p>Measure • Snap Streaks • Save Energy &amp; Costs</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
