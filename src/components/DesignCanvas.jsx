import { useCallback, useEffect } from 'react'
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  Handle,
  Position,
} from '@xyflow/react'

// ─── Color map per node type ─────────────────────────────────────────────────
const TYPE_STYLES = {
  system:      { border: '#475569', bg: 'rgba(71,85,105,0.18)',   badge: 'bg-slate-700/60 text-slate-300',   icon: '🔵' },
  primary:     { border: '#0ea5e9', bg: 'rgba(14,165,233,0.12)',  badge: 'bg-sky-900/60 text-sky-300',       icon: '🌊' },
  biological:  { border: '#10b981', bg: 'rgba(16,185,129,0.12)', badge: 'bg-emerald-900/60 text-emerald-300',icon: '🧬' },
  tertiary:    { border: '#6366f1', bg: 'rgba(99,102,241,0.12)', badge: 'bg-indigo-900/60 text-indigo-300',  icon: '🧪' },
  advanced:    { border: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', badge: 'bg-violet-900/60 text-violet-300',  icon: '🔬' },
  disinfection:{ border: '#f59e0b', bg: 'rgba(245,158,11,0.12)', badge: 'bg-amber-900/60 text-amber-300',   icon: '☀️' },
}

// ─── Custom Treatment Node ───────────────────────────────────────────────────
function TreatmentNode({ data }) {
  const s = TYPE_STYLES[data.type] || TYPE_STYLES.system
  return (
    <div
      className="node-enter relative flex flex-col gap-1.5 px-3 py-3 rounded-2xl text-left cursor-default"
      style={{
        width: 220,
        background: s.bg,
        border: `1.5px solid ${s.border}`,
        boxShadow: `0 0 16px ${s.border}40, 0 4px 20px rgba(0,0,0,0.4)`,
        backdropFilter: 'blur(10px)',
      }}
    >
      <Handle type="target" position={Position.Left}
        style={{ background: s.border, border: 'none', width: 8, height: 8 }} />

      {/* Header */}
      <div className="flex items-center gap-2">
        <span className="text-base leading-none">{s.icon}</span>
        <span className="font-bold text-[#e8f4fd] text-xs leading-tight">{data.label}</span>
      </div>

      {/* Type badge */}
      <span className={`inline-flex w-fit items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${s.badge}`}>
        {data.type}
      </span>

      {/* Efficiency */}
      <p className="text-[10px] text-[#7ba3c8] leading-snug">{data.efficiency}</p>

      {/* Cost + BOD */}
      <div className="flex items-center justify-between mt-0.5">
        <span className="text-[10px] font-mono font-semibold text-[#34d399]">
          ${data.cost.toLocaleString()}
        </span>
        <span className="text-[10px] font-mono text-[#7ba3c8]">
          BOD↓{data.output_bod.toFixed(1)}
        </span>
      </div>

      <Handle type="source" position={Position.Right}
        style={{ background: s.border, border: 'none', width: 8, height: 8 }} />
    </div>
  )
}

const nodeTypes = { treatment: TreatmentNode }

// ─── Transform backend JSON → React Flow nodes + edges ───────────────────────
function transformPipeline(nodes) {
  const rfNodes = nodes.map((n, i) => ({
    id: n.id,
    type: 'treatment',
    position: { x: i * 280, y: 150 },
    data: {
      label:      n.name,
      type:       n.type,
      efficiency: n.efficiency,
      cost:       n.cost,
      output_bod: n.output_bod,
    },
    draggable: true,
  }))

  const rfEdges = nodes.slice(0, -1).map((n, i) => ({
    id:        `edge-${i}`,
    source:    n.id,
    target:    nodes[i + 1].id,
    animated:  true,
    style:     { stroke: '#00d4ff', strokeWidth: 2 },
  }))

  return { rfNodes, rfEdges }
}

// ─── Empty state placeholder ─────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
      <div className="pulse-ring w-24 h-24 rounded-full border-2 border-[#1e3058] flex items-center justify-center mb-6">
        <div className="w-14 h-14 rounded-full border-2 border-[#00d4ff]/30 flex items-center justify-center">
          <span className="text-3xl">💧</span>
        </div>
      </div>
      <h2 className="text-[#7ba3c8] font-semibold text-sm mb-1">No Pipeline Generated Yet</h2>
      <p className="text-[#3d5a80] text-xs text-center max-w-[240px] leading-relaxed">
        Configure your influent parameters on the left and click{' '}
        <span className="text-[#00d4ff]">Generate System Design</span> to see your treatment pipeline.
      </p>
    </div>
  )
}

// ─── Loading overlay ──────────────────────────────────────────────────────────
function LoadingOverlay() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060b18]/80 backdrop-blur-sm z-10">
      <div className="flex gap-2 mb-4">
        {[0, 1, 2].map(i => (
          <div key={i}
            className="w-2.5 h-2.5 rounded-full bg-[#00d4ff]"
            style={{ animation: `bounce 0.8s ease-in-out ${i * 0.15}s infinite alternate` }}
          />
        ))}
      </div>
      <p className="text-[#7ba3c8] text-sm font-medium">Synthesising treatment pipeline…</p>
      <style>{`@keyframes bounce { to { transform: translateY(-10px); opacity: 0.4; } }`}</style>
    </div>
  )
}

// ─── Main DesignCanvas ────────────────────────────────────────────────────────
export default function DesignCanvas({ pipelineData, isLoading }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  useEffect(() => {
    if (!pipelineData) return
    const { rfNodes, rfEdges } = transformPipeline(pipelineData.nodes)
    setNodes(rfNodes)
    setEdges(rfEdges)
  }, [pipelineData, setNodes, setEdges])

  const isEmpty = !pipelineData && !isLoading

  return (
    <div className="relative w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1e3058" />
        <Controls />
        <MiniMap
          nodeColor={n => {
            const s = TYPE_STYLES[n.data?.type] || TYPE_STYLES.system
            return s.border
          }}
          maskColor="rgba(6,11,24,0.85)"
        />
      </ReactFlow>

      {isEmpty && <EmptyState />}
      {isLoading && <LoadingOverlay />}
    </div>
  )
}
