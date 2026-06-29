import { useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import ConfigForm from './components/ConfigForm'
import DesignCanvas from './components/DesignCanvas'
import AnalyticsPanel from './components/AnalyticsPanel'
import '@xyflow/react/dist/style.css'
import './index.css'

export default function App() {
  const [pipelineData, setPipelineData] = useState(null)
  const [isLoading, setIsLoading]       = useState(false)
  const [error, setError]               = useState(null)

  const handleGenerate = async (formValues) => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('http://localhost:8000/api/v1/design/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formValues),
      })
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(errBody.detail || `HTTP ${res.status}`)
      }
      const data = await res.json()
      setPipelineData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="w-[30%] min-w-[280px] max-w-[400px] h-full overflow-y-auto border-r border-[#1e3058] bg-[#060b18] flex flex-col">
        {/* Logo / Header */}
        <div className="px-6 py-5 border-b border-[#1e3058]">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">💧</span>
            <span className="font-extrabold text-xl gradient-text tracking-tight">HydroSieve</span>
          </div>
          <p className="text-[#7ba3c8] text-xs leading-relaxed">
            Generative System-Design for Greywater Recycling
          </p>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto">
          <ConfigForm onGenerate={handleGenerate} isLoading={isLoading} />
        </div>
      </aside>

      {/* ── Main Canvas + Analytics ── */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#060b18]">

        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-[#1e3058] shrink-0">
          <div>
            <h1 className="font-semibold text-[#e8f4fd] text-sm">
              Treatment Pipeline Canvas
            </h1>
            <p className="text-[#3d5a80] text-xs">
              {pipelineData
                ? `${pipelineData.nodes.length} nodes · $${pipelineData.total_cost.toLocaleString()} est. cost`
                : 'Configure parameters and generate your system design'}
            </p>
          </div>
          {error && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-700/50 text-red-400 text-xs max-w-sm">
              <span>⚠️</span>
              <span className="truncate">{error}</span>
            </div>
          )}
          {pipelineData && !error && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-emerald-400 text-xs">
              <span>✅</span>
              <span>Design Generated</span>
            </div>
          )}
        </header>

        {/* Canvas (60% height) */}
        <div className="h-[58%] shrink-0 relative">
          <ReactFlowProvider>
            <DesignCanvas pipelineData={pipelineData} isLoading={isLoading} />
          </ReactFlowProvider>
        </div>

        {/* Analytics (40% height, scrollable) */}
        <div className="flex-1 overflow-y-auto border-t border-[#1e3058]">
          <AnalyticsPanel pipelineData={pipelineData} />
        </div>
      </main>
    </div>
  )
}
