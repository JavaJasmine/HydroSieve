import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ComposedChart, Line, Area, Legend,
} from 'recharts'

// ─── Custom tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0d1526]/95 border border-[#1e3058] rounded-xl px-3 py-2.5 shadow-xl text-xs">
      <p className="text-[#7ba3c8] font-semibold mb-1.5 truncate max-w-[160px]">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span className="text-[#e8f4fd]">{p.name}: </span>
          <span className="font-mono font-semibold" style={{ color: p.color }}>
            {typeof p.value === 'number'
              ? p.name.toLowerCase().includes('cost')
                ? `$${p.value.toLocaleString()}`
                : p.value.toFixed(1)
              : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Empty analytics placeholder ─────────────────────────────────────────────
function AnalyticsEmpty() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-10 gap-3 select-none">
      <span className="text-4xl opacity-30">📊</span>
      <p className="text-[#3d5a80] text-xs text-center">
        Analytics will appear here after generating a pipeline design.
      </p>
    </div>
  )
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color = '#00d4ff' }) {
  return (
    <div className="glass-card px-4 py-3 flex items-center gap-3">
      <span className="text-xl">{icon}</span>
      <div>
        <p className="text-[#3d5a80] text-[10px] uppercase tracking-widest font-semibold">{label}</p>
        <p className="font-bold text-sm mt-0.5" style={{ color }}>{value}</p>
        {sub && <p className="text-[#3d5a80] text-[10px] mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPanel({ pipelineData }) {
  if (!pipelineData) return <AnalyticsEmpty />

  const { nodes, total_cost, summary } = pipelineData

  // ── Cost Bar Chart data ──────────────────────────────────────────────────
  const costData = nodes.map(n => ({
    name: n.name.length > 22 ? n.name.slice(0, 20) + '…' : n.name,
    cost: n.cost,
  }))

  // ── BOD Reduction Line data ──────────────────────────────────────────────
  const bodData = nodes.map(n => ({
    name: n.name.length > 18 ? n.name.slice(0, 16) + '…' : n.name,
    'Output BOD': parseFloat(n.output_bod.toFixed(2)),
    'Target BOD': 10.0,  // WHO reuse standard
  }))

  const bodRemoval = summary.bod_removal_pct

  return (
    <div className="px-5 py-5 flex flex-col gap-5">

      {/* ── KPI Row ── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard
          icon="💰" label="Total Est. Cost"
          value={`$${total_cost.toLocaleString()}`}
          sub="Capital expenditure estimate"
          color="#34d399"
        />
        <StatCard
          icon="⚗️"  label="BOD Removal"
          value={`${bodRemoval}%`}
          sub={`${summary.inlet_bod} → ${summary.outlet_bod} mg/L`}
          color={bodRemoval > 90 ? '#34d399' : bodRemoval > 70 ? '#fbbf24' : '#f87171'}
        />
        <StatCard
          icon="🔩" label="Treatment Nodes"
          value={summary.total_nodes}
          sub={`${summary.water_source} · ${summary.budget} budget`}
          color="#a5b4fc"
        />
        <StatCard
          icon="💧" label="Daily Throughput"
          value={`${(summary.daily_volume / 1000).toLocaleString()} kL`}
          sub="Litres per day capacity"
          color="#00d4ff"
        />
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

        {/* Cost Bar Chart */}
        <div className="glass-card p-4">
          <h3 className="text-[#e8f4fd] font-semibold text-xs mb-0.5">
            💰 Cost Distribution per Node
          </h3>
          <p className="text-[#3d5a80] text-[10px] mb-4">Capital cost breakdown across treatment stages</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={costData} margin={{ top: 4, right: 8, left: 8, bottom: 60 }}>
              <defs>
                <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#00d4ff" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.5} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3058" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#7ba3c8', fontSize: 9 }}
                angle={-40}
                textAnchor="end"
                interval={0}
              />
              <YAxis
                tick={{ fill: '#7ba3c8', fontSize: 10 }}
                tickFormatter={v => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="cost" name="Cost (USD)" fill="url(#costGrad)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* BOD Treatment Composed Chart */}
        <div className="glass-card p-4">
          <h3 className="text-[#e8f4fd] font-semibold text-xs mb-0.5">
            🧪 BOD Reduction Tracking
          </h3>
          <p className="text-[#3d5a80] text-[10px] mb-4">Effluent BOD vs WHO reuse standard (10 mg/L)</p>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={bodData} margin={{ top: 4, right: 8, left: 8, bottom: 60 }}>
              <defs>
                <linearGradient id="bodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3058" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#7ba3c8', fontSize: 9 }}
                angle={-40}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fill: '#7ba3c8', fontSize: 10 }} unit=" mg/L" />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8, color: '#7ba3c8' }} />
              <Area
                type="monotone"
                dataKey="Output BOD"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#bodGrad)"
                dot={{ fill: '#10b981', r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="Target BOD"
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Footer note */}
      <p className="text-center text-[#3d5a80] text-[10px]">
        WHO Greywater Reuse Guidelines (BOD ≤ 10 mg/L) · Costs are estimated projections only
      </p>
    </div>
  )
}
