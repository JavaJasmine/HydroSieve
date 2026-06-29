import { useState, useCallback } from 'react'

// ─── Slider field config ─────────────────────────────────────────────────────
const SLIDER_FIELDS = [
  { key: 'ph',  label: 'pH Level',            min: 0,   max: 14,   step: 0.1,  unit: '',       decimals: 1 },
  { key: 'tss', label: 'TSS (mg/L)',           min: 0,   max: 1000, step: 1,    unit: 'mg/L',   decimals: 0 },
  { key: 'bod', label: 'BOD (mg/L)',           min: 0,   max: 1000, step: 1,    unit: 'mg/L',   decimals: 0 },
  { key: 'cod', label: 'COD (mg/L)',           min: 0,   max: 2000, step: 1,    unit: 'mg/L',   decimals: 0 },
]

const WATER_SOURCES = ['Kitchen', 'Laundry', 'Mixed Commercial']
const BUDGETS = [
  { value: 'low',    label: '💸 Low',    desc: 'Basic treatment chain' },
  { value: 'medium', label: '⚖️ Medium', desc: 'Balanced performance' },
  { value: 'high',   label: '🚀 High',   desc: 'Maximum efficacy' },
]

const DEFAULT_VALUES = {
  water_source: 'Kitchen',
  daily_volume: 50000,
  ph: 7.0,
  tss: 150,
  bod: 200,
  cod: 400,
  budget: 'medium',
}

// ─── Alert helper ────────────────────────────────────────────────────────────
function getLoadAlert(bod, tss, cod) {
  if (bod > 500 || cod > 1000 || tss > 700) {
    return { cls: 'alert-red',   icon: '🔴', msg: 'Extreme organic load — advanced treatment required' }
  }
  if (bod > 250 || cod > 500 || tss > 400) {
    return { cls: 'alert-amber', icon: '🟡', msg: 'High load detected — biological stage recommended' }
  }
  if (bod > 150 || cod > 300) {
    return { cls: 'alert-amber', icon: '🟠', msg: 'Moderate-high load — MBBR will be triggered' }
  }
  return { cls: 'alert-green',  icon: '🟢', msg: 'Normal load — standard treatment sufficient' }
}

export default function ConfigForm({ onGenerate, isLoading }) {
  const [values, setValues] = useState(DEFAULT_VALUES)

  const handleSlider = useCallback((key, val, min, max) => {
    const numVal = parseFloat(val)
    const pct = ((numVal - min) / (max - min)) * 100
    setValues(prev => ({ ...prev, [key]: numVal }))
    // Update CSS custom property for gradient track
    const el = document.getElementById(`slider-${key}`)
    if (el) el.style.setProperty('--slider-pct', `${pct}%`)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    onGenerate({ ...values, daily_volume: parseInt(values.daily_volume) })
  }

  const alert = getLoadAlert(values.bod, values.tss, values.cod)

  return (
    <form onSubmit={handleSubmit} className="px-5 py-5 flex flex-col gap-5">

      {/* ── Water Source ── */}
      <section>
        <label className="block text-[#7ba3c8] text-xs font-semibold uppercase tracking-widest mb-2">
          Water Source
        </label>
        <div className="flex flex-col gap-2">
          {WATER_SOURCES.map(src => (
            <label key={src}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-all duration-200
                ${values.water_source === src
                  ? 'border-[#00d4ff]/60 bg-[#00d4ff]/8 text-[#00d4ff]'
                  : 'border-[#1e3058] bg-[#0d1526] text-[#7ba3c8] hover:border-[#1e3058]/80'}`}
            >
              <input
                type="radio"
                name="water_source"
                value={src}
                checked={values.water_source === src}
                onChange={() => setValues(prev => ({ ...prev, water_source: src }))}
                className="accent-[#00d4ff] w-3.5 h-3.5"
              />
              <span className="text-sm font-medium">{src}</span>
            </label>
          ))}
        </div>
      </section>

      {/* ── Daily Volume ── */}
      <section>
        <div className="flex justify-between items-center mb-2">
          <label className="text-[#7ba3c8] text-xs font-semibold uppercase tracking-widest">
            Daily Volume
          </label>
          <span className="text-[#00d4ff] font-mono text-xs font-semibold">
            {parseInt(values.daily_volume).toLocaleString()} L/day
          </span>
        </div>
        <div className="input-gradient-border p-2">
          <input
            id="slider-daily_volume"
            type="range"
            min={1000}
            max={1000000}
            step={1000}
            value={values.daily_volume}
            style={{ '--slider-pct': `${((values.daily_volume - 1000) / 999000) * 100}%` }}
            onChange={e => handleSlider('daily_volume', e.target.value, 1000, 1000000)}
          />
        </div>
        <div className="flex justify-between text-[#3d5a80] text-[10px] mt-1">
          <span>1,000 L</span><span>1,000,000 L</span>
        </div>
      </section>

      {/* ── Quality Parameters ── */}
      <section>
        <label className="block text-[#7ba3c8] text-xs font-semibold uppercase tracking-widest mb-3">
          Influent Quality Parameters
        </label>
        <div className="flex flex-col gap-4">
          {SLIDER_FIELDS.map(({ key, label, min, max, step, decimals }) => {
            const displayVal = decimals > 0
              ? parseFloat(values[key]).toFixed(decimals)
              : parseInt(values[key])
            const pct = ((values[key] - min) / (max - min)) * 100

            // Per-field color hints
            let valColor = '#00d4ff'
            if (key === 'bod' && values[key] > 250) valColor = '#f87171'
            else if (key === 'bod' && values[key] > 150) valColor = '#fbbf24'
            if (key === 'cod' && values[key] > 500) valColor = '#f87171'
            else if (key === 'cod' && values[key] > 300) valColor = '#fbbf24'
            if (key === 'tss' && values[key] > 400) valColor = '#f87171'
            else if (key === 'tss' && values[key] > 100) valColor = '#fbbf24'

            return (
              <div key={key}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[#e8f4fd] text-xs font-medium">{label}</span>
                  <span className="font-mono text-xs font-semibold" style={{ color: valColor }}>
                    {displayVal}
                  </span>
                </div>
                <div className="input-gradient-border p-2">
                  <input
                    id={`slider-${key}`}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={values[key]}
                    style={{ '--slider-pct': `${pct}%` }}
                    onChange={e => handleSlider(key, e.target.value, min, max)}
                  />
                </div>
                <div className="flex justify-between text-[#3d5a80] text-[10px] mt-0.5">
                  <span>{min}</span><span>{max}</span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Load Alert ── */}
      <div className={`flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${alert.cls}`}>
        <span className="mt-0.5 shrink-0">{alert.icon}</span>
        <span>{alert.msg}</span>
      </div>

      {/* ── Budget ── */}
      <section>
        <label className="block text-[#7ba3c8] text-xs font-semibold uppercase tracking-widest mb-2">
          Budget Tier
        </label>
        <div className="flex gap-2">
          {BUDGETS.map(({ value, label, desc }) => (
            <button
              key={value}
              type="button"
              onClick={() => setValues(prev => ({ ...prev, budget: value }))}
              className={`flex-1 px-2 py-2.5 rounded-xl border text-center transition-all duration-200 cursor-pointer
                ${values.budget === value
                  ? 'border-[#6366f1]/70 bg-[#6366f1]/12 text-[#a5b4fc]'
                  : 'border-[#1e3058] bg-[#0d1526] text-[#7ba3c8] hover:border-[#6366f1]/30'}`}
            >
              <div className="text-xs font-semibold">{label}</div>
              <div className="text-[10px] opacity-70 mt-0.5 leading-tight">{desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* ── Submit Button ── */}
      <button
        type="submit"
        disabled={isLoading}
        className="btn-generate mt-1"
        id="btn-generate-design"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Generating…
          </span>
        ) : (
          '⚡ Generate System Design'
        )}
      </button>

      {/* Footer meta */}
      <p className="text-center text-[#3d5a80] text-[10px] leading-relaxed">
        Powered by HydroSieve Expert Engine v1.0
        <br />Deterministic rule-based pipeline synthesis
      </p>
    </form>
  )
}
