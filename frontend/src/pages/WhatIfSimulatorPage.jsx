import { motion } from 'framer-motion'
import { LayoutDashboard, Bot, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import WhatIfSimulator from '../components/WhatIfSimulator'

const WhatIfSimulatorPage = () => {
  return (
    <div className="py-6 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div>
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#2D6A4F] mb-0.5">
              SAVINGS &amp; SCENARIO PLANNER
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1B10] tracking-tight">
              What-If <span className="text-[#2D6A4F]">Savings &amp; Carbon Simulator</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5F4533] mt-0.5">
              Adjust power, commute, and zero-waste habits on the left to preview live savings on the right.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/dashboard"
              className="px-3 py-1.5 rounded-xl bg-[#EFE2D1] hover:bg-[#DFCBB3] text-[#2C1B10] border border-[#CDB69A] text-xs font-bold transition inline-flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#2D6A4F]" />
              <span>Dashboard</span>
            </Link>
            <Link
              to="/ai-advisor"
              className="px-3.5 py-1.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF4EC] text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask EcoAdvisor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>

        <WhatIfSimulator showHeader={false} />
      </div>
    </div>
  )
}

export default WhatIfSimulatorPage
