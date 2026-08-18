import { useState } from 'react'
import { fmtMoney, ALLOC_COLORS } from '../model.js'

export default function AllocationCard({ allocation, total }) {
  const [open, setOpen] = useState(false)
  const sorted = [...allocation].sort((a, b) => b.value - a.value)
  const top = sorted.slice(0, 2)
  const pct = v => Math.round((v / total) * 100)

  return (
    <>
      <div className="card alloc-card" onClick={() => setOpen(true)}>
        <div className="alloc-card-head">
          <div>
            <div className="card-title">Diversification</div>
            <div className="card-sub">
              {top.map(a => `${a.label} ${pct(a.value)}%`).join(' · ')} · {sorted.length - 2} more
            </div>
          </div>
          <span className="chevron">›</span>
        </div>
        <div className="alloc-bar">
          {sorted.map(a => (
            <div key={a.key} className="alloc-seg"
              style={{ width: `${(a.value / total) * 100}%`, background: ALLOC_COLORS[a.key] }} />
          ))}
        </div>
      </div>

      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">Diversification</div>
            <div className="alloc-bar" style={{ margin: '4px 0 14px' }}>
              {sorted.map(a => (
                <div key={a.key} className="alloc-seg"
                  style={{ width: `${(a.value / total) * 100}%`, background: ALLOC_COLORS[a.key] }} />
              ))}
            </div>
            {sorted.map(a => (
              <div key={a.key} className="sheet-row">
                <i className="alloc-dot" style={{ background: ALLOC_COLORS[a.key] }} />
                <span className="sheet-row-label">{a.label}</span>
                <span className="sheet-row-pct">{pct(a.value)}%</span>
                <span className="sheet-row-value">{fmtMoney(a.value, { maximumFractionDigits: 0 })}</span>
              </div>
            ))}
            <button className="action-btn sheet-close" onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </>
  )
}
