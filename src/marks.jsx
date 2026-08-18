import { coinColor } from './model.js'

const MARK = {
  usdc: { bg: '#2775CA', glyph: '$' },
  usdt: { bg: '#26A17B', glyph: '₮' },
  eurc: { bg: '#3B6FE0', glyph: '€' },
  cash: { bg: '#2775CA', glyph: '$' },
  bitcoin: { bg: '#F7931A', glyph: '₿' },
  ethereum: { bg: '#627EEA', glyph: 'Ξ' },
  steth: { bg: '#00A3FF', glyph: 'Ξ' },
  solana: { bg: '#14F195', fg: '#0B0B0C', glyph: 'S' },
  gold: { bg: '#D4A017', fg: '#0B0B0C', glyph: 'Au' },
  apple: { bg: '#111111', glyph: '' },
  nvidia: { bg: '#76B900', fg: '#0B0B0C', glyph: 'N' },
  sp500: { bg: '#0E9CD8', glyph: 'S' },
  chainlink: { bg: '#2A5ADA', glyph: '⬡' },
  'dogwifhat': { bg: '#E8A838', fg: '#0B0B0C', glyph: 'W' },
  moodeng: { bg: '#C554B8', glyph: 'M' },
  'morpho-steakhouse-usdc': { bg: '#0B5C3C', glyph: 'm' },
  'morpho-gauntlet-usdc-core': { bg: '#0B5C3C', glyph: 'm' },
  'morpho-moonwell-flagship-usdc': { bg: '#0B5C3C', glyph: 'm' },
  usdy: { bg: '#1B4D8F', glyph: 'Y' },
  'maple-syrup-usdc': { bg: '#E0603B', glyph: 'Mp' },
  'sol-2x-long': { bg: '#14F195', fg: '#0B0B0C', glyph: '2x' },
  'poly-fed-dec-2026-cut': { bg: '#0C8F73', glyph: '?' },
  'mad-lads': { bg: '#7C5CE0', glyph: 'ML' },
  'pudgy-penguins': { bg: '#3B6FE0', glyph: 'PP' },
}

export function AssetMark({ id, name, size = 38 }) {
  const m = MARK[id] ?? { bg: coinColor(id), glyph: (name || id || '?')[0].toUpperCase() }
  const r = size / 2
  return (
    <div
      className="mark"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: m.bg,
        color: m.fg || '#fff',
        fontSize: size * (m.glyph?.length > 1 ? 0.32 : 0.4),
      }}
      aria-hidden
    >
      {id === 'apple' ? <AppleGlyph size={size * 0.55} /> : m.glyph}
    </div>
  )
}

function AppleGlyph({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#F4F5F4">
      <path d="M16.2 12.4c0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7-1.3-.1-2.6.8-3.3.8s-1.7-.8-2.9-.7c-1.5.1-2.9.9-3.6 2.2-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.6 2.3 2.7 2.2 1.1-.1 1.5-.7 2.8-.7s1.6.7 2.8.7c1.2 0 1.9-1.1 2.7-2.1.8-1.2 1.2-2.4 1.2-2.4s-2.3-.9-2.3-3.5zM14.5 6.3c.6-.7 1-1.7.9-2.7-.9.1-1.9.6-2.5 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 1.9-.5 2.5-1.2z" />
    </svg>
  )
}

export function ActorMark({ handle, color, size = 34 }) {
  return (
    <div
      className="mark"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: color,
        fontSize: size * 0.38,
        color: '#0B0B0C',
      }}
    >
      {(handle || '?')[0].toUpperCase()}
    </div>
  )
}
