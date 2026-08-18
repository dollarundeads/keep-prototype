import registry from '../data/registry.json'
import holdings from '../data/holdings.json'
import prices from '../data/prices.json'

export const CATEGORY_META = {
  cash: { label: 'Cash', tint: '#2775CA' },
  yield: { label: 'Earning', tint: '#5EE9A4' },
  blockchain_tokens: { label: 'Blockchain Tokens', tint: '#7C5CE0' },
  commodities: { label: 'Commodities', tint: '#D4A017' },
  equities_indexes: { label: 'Equities & Indexes', tint: '#0E9CD8' },
  real_estate_income: { label: 'Real Estate & Income', tint: '#E0603B' },
  memecoins: { label: 'Memecoins', tint: '#C554B8' },
  predictions: { label: 'Predictions', tint: '#0C8F73' },
  collectibles: { label: 'Collectibles', tint: '#8B918C' },
}

// Fixed display order for non-cash categories in the portfolio.
const CATEGORY_ORDER = [
  'yield', 'blockchain_tokens', 'commodities', 'equities_indexes',
  'real_estate_income', 'memecoins', 'predictions',
]

export const assetById = Object.fromEntries(registry.assets.map(a => [a.asset_id, a]))
export const priceOf = id => prices[id] ?? { price: 0, chg_24h: 0 }

export const fmtMoney = (v, opts = {}) =>
  v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v >= 1000 ? 0 : 2, ...opts })

export const fmtQty = (q, ticker) =>
  `${q.toLocaleString('en-US', { maximumFractionDigits: q < 1 ? 4 : 2 })} ${ticker}`

export function primaryTicker(asset) {
  return asset.instances?.[0]?.ticker ?? asset.asset_id.toUpperCase()
}

export const allAssets = registry.assets

// Category colors — validated categorical palette (light surface, dataviz six checks).
export const ALLOC_COLORS = {
  cash: '#3B6FE0', yield: '#5EE9A4', blockchain_tokens: '#7C5CE0',
  commodities: '#D4A017', equities_indexes: '#0E9CD8',
  real_estate_income: '#E0603B', memecoins: '#C554B8', predictions: '#0C8F73',
}

const COIN_COLORS = ['#3B6FE0', '#7C5CE0', '#C77F00', '#0E9CD8', '#E0603B', '#0BA360', '#C554B8', '#0C8F73']
export const coinColor = id =>
  COIN_COLORS[[...id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % COIN_COLORS.length]

// Platform-wide geo gate: consulted by every surface (taxonomy §Decisions).
export function isAvailable(asset, region) {
  if (asset.geo?.blocked?.includes(region)) return false
  if (asset.geo?.allowed && !asset.geo.allowed.includes(region)) return false
  return true
}

// Real-name search: display name, aliases, and tickers all resolve.
export function searchAssets(query, region) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const score = a => {
    const name = a.display_name.toLowerCase()
    const tickers = a.instances.map(i => i.ticker.toLowerCase())
    const aliases = (a.aliases ?? []).map(s => s.toLowerCase())
    if (name === q || tickers.includes(q)) return 3
    if (name.startsWith(q) || aliases.some(s => s.startsWith(q))) return 2
    if (name.includes(q) || aliases.some(s => s.includes(q)) || tickers.some(t => t.startsWith(q))) return 1
    return 0
  }
  return allAssets
    .map(a => ({ a, s: score(a) }))
    .filter(x => x.s > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, 12)
    .map(x => ({ asset: x.a, available: isAvailable(x.a, region) }))
}

// Assemble the portfolio view-model: cash consolidation, category grouping,
// NFT grid entries, dust bucket, totals and day change.
export function buildPortfolio(positions = holdings.positions, user = holdings.user) {
  const cash = { total: 0, chg: 0, constituents: [] }
  const byCategory = {}
  const collectibles = []
  const dust = []
  let total = 0
  let dayChangeUsd = 0

  for (const pos of positions) {
    const asset = assetById[pos.asset_id]
    if (!asset) continue
    const { price, chg_24h } = priceOf(pos.asset_id)

    if (asset.category === 'collectibles') {
      for (const tokenId of pos.token_ids ?? []) {
        collectibles.push({ asset, tokenId, floor: price, chg: chg_24h })
      }
      continue // floor estimates stay out of the headline total (open decision)
    }

    const value = pos.quantity * price
    total += value
    dayChangeUsd += value * (chg_24h / 100)

    const row = { asset, pos, value, chg: chg_24h, ticker: primaryTicker(asset) }

    if (pos.dust) { dust.push(row); continue }
    if (asset.category === 'cash') {
      cash.total += value
      cash.constituents.push(row)
      continue
    }
    ;(byCategory[asset.category] ??= []).push(row)
  }

  const categories = CATEGORY_ORDER
    .filter(c => byCategory[c]?.length)
    .map(c => {
      const rows = byCategory[c].sort((a, b) => b.value - a.value)
      const subtotal = rows.reduce((s, r) => s + r.value, 0)
      const chgUsd = rows.reduce((s, r) => s + r.value * (r.chg / 100), 0)
      return { key: c, ...CATEGORY_META[c], rows, subtotal, chgPct: subtotal ? (chgUsd / subtotal) * 100 : 0 }
    })

  const collectiblesFloor = collectibles.reduce((s, n) => s + n.floor, 0)

  return {
    user,
    total,
    dayChangePct: total ? (dayChangeUsd / total) * 100 : 0,
    dayChangeUsd,
    cash,
    categories,
    collectibles,
    collectiblesFloor,
    dust,
    allocation: [
      { key: 'cash', label: 'Cash', value: cash.total },
      ...categories.map(c => ({ key: c.key, label: c.label, value: c.subtotal })),
    ].filter(a => a.value > 0),
  }
}
