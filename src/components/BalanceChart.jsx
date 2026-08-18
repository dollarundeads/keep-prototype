import { useMemo, useRef, useState } from 'react'

const RANGES = ['1D', '1W', '1M', '1Y', 'All']

// Deterministic PRNG so the mock history is stable across renders/reloads.
const mulberry32 = seed => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const RANGE_CFG = {
  '1D':  { points: 48,  stepMs: 30 * 60e3,        vol: 0.0016, drift: 0.00006 },
  '1W':  { points: 56,  stepMs: 3 * 3600e3,       vol: 0.004,  drift: 0.0004 },
  '1M':  { points: 60,  stepMs: 12 * 3600e3,      vol: 0.009,  drift: 0.0012 },
  '1Y':  { points: 52,  stepMs: 7 * 86400e3,      vol: 0.035,  drift: 0.011 },
  'All': { points: 60,  stepMs: 10 * 86400e3,     vol: 0.045,  drift: 0.022 },
}

// Random-walk backwards from the live value so every range ends at "now".
// `seed` differentiates series (0 = the portfolio; asset pages pass their id hash).
// `trendPct` (fractional, e.g. 0.21) forces the range's overall drift to match a
// known performance figure so the line's direction agrees with displayed numbers.
function buildHistory(range, endValue, seed = 0, trendPct = null) {
  const { points, stepMs, vol, drift: defaultDrift } = RANGE_CFG[range]
  const drift = trendPct == null ? defaultDrift : Math.pow(1 + trendPct, 1 / points) - 1
  const rand = mulberry32(range.charCodeAt(0) * 7919 + seed * 104729)
  const now = Date.UTC(2026, 7, 11, 14, 0, 0) // fixed "now" for the mock
  const values = [endValue]
  for (let i = 1; i < points; i++) {
    const prev = values[0]
    values.unshift(prev / (1 + drift + (rand() - 0.5) * 2 * vol))
  }
  return values.map((v, i) => ({ v, t: now - (points - 1 - i) * stepMs }))
}

const fmtDate = (ms, range) => {
  const d = new Date(ms)
  return range === '1D'
    ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: range === '1Y' || range === 'All' ? 'numeric' : undefined })
}

const W = 370, H = 130, PAD_Y = 8

export default function BalanceChart({ endValue, onScrub, seed = 0, trends = null, onRangeChange }) {
  const [range, setRange] = useState('1M')
  const [scrubIdx, setScrubIdx] = useState(null)
  const svgRef = useRef(null)

  const data = useMemo(
    () => buildHistory(range, endValue, seed, trends ? trends[range] ?? null : null),
    [range, endValue, seed, trends],
  )
  const min = Math.min(...data.map(d => d.v))
  const max = Math.max(...data.map(d => d.v))
  const x = i => (i / (data.length - 1)) * W
  const y = v => PAD_Y + (1 - (v - min) / (max - min || 1)) * (H - 2 * PAD_Y)

  const up = data[data.length - 1].v >= data[0].v
  const color = up ? 'var(--pine)' : 'var(--crit)'
  const gradId = up ? 'bal-grad-up' : 'bal-grad-down'

  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join('')
  const area = `${line}L${W},${H}L0,${H}Z`

  const scrub = clientX => {
    const rect = svgRef.current.getBoundingClientRect()
    const i = Math.round(((clientX - rect.left) / rect.width) * (data.length - 1))
    const idx = Math.max(0, Math.min(data.length - 1, i))
    setScrubIdx(idx)
    onScrub?.({ value: data[idx].v, baseline: data[0].v, label: fmtDate(data[idx].t, range) })
  }
  const endScrub = () => { setScrubIdx(null); onScrub?.(null) }

  return (
    <div className="chart-block">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="balance-chart"
        onPointerDown={e => scrub(e.clientX)}
        onPointerMove={e => e.buttons ? scrub(e.clientX) : null}
        onPointerUp={endScrub}
        onPointerLeave={endScrub}
      >
        <defs>
          <linearGradient id="bal-grad-up" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5EE9A4" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#5EE9A4" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bal-grad-down" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF6B6B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FF6B6B" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {scrubIdx !== null && (
          <>
            <line x1={x(scrubIdx)} y1="0" x2={x(scrubIdx)} y2={H} stroke="rgba(244,245,244,0.28)" strokeWidth="1" />
            <circle cx={x(scrubIdx)} cy={y(data[scrubIdx].v)} r="5" fill={color} stroke="var(--void)" strokeWidth="2.5" />
          </>
        )}
      </svg>
      <div className="range-row">
        <div className="range-track">
          {RANGES.map(r => (
            <button
              key={r}
              className={`range-chip ${r === range ? 'active' : ''}`}
              onClick={() => { setRange(r); endScrub(); onRangeChange?.(r) }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
