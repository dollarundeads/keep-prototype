import { useMemo, useState } from 'react'
import {
  allAssets, priceOf, fmtMoney, primaryTicker, searchAssets, isAvailable, CATEGORY_META,
} from '../model.js'
import { AssetMark } from '../marks.jsx'
import { IconBack } from '../icons.jsx'
import { useWallet } from '../wallet.jsx'

const TILE_ORDER = [
  'blockchain_tokens', 'equities_indexes', 'commodities', 'yield',
  'real_estate_income', 'memecoins', 'predictions', 'collectibles',
]

const TRENDING = ['apple', 'bitcoin', 'gold', 'nvidia', 'ethereum', 'solana', 'usdy', 'sp500']

const fmtPrice = p =>
  p >= 1 ? fmtMoney(p, { maximumFractionDigits: 2 })
  : `$${p.toLocaleString('en-US', { maximumSignificantDigits: 3 })}`

function Chg({ pct }) {
  const cls = pct > 0.005 ? 'pos' : pct < -0.005 ? 'neg' : 'muted'
  return <span className={`row-chg ${cls}`}>{pct > 0 ? '+' : ''}{pct.toFixed(2)}%</span>
}

function DiscoverRow({ asset, available, onOpen }) {
  const { price, chg_24h } = priceOf(asset.asset_id)
  const isPrediction = asset.category === 'predictions'
  return (
    <div
      className="row"
      style={available ? { cursor: 'pointer' } : { opacity: 0.45, cursor: 'pointer' }}
      onClick={() => onOpen?.(asset.asset_id)}
    >
      <AssetMark id={asset.asset_id} name={asset.display_name} />
      <div className="row-main">
        <div className="row-name">
          <span style={isPrediction ? { fontSize: 13, lineHeight: 1.25 } : undefined}>{asset.display_name}</span>
          {asset.risk.leverage > 1 && <span className="badge badge-leverage">{asset.risk.leverage}x</span>}
        </div>
        <div className="row-detail">
          {available
            ? (isPrediction ? `${Math.round(price * 100)}% chance` : primaryTicker(asset))
            : 'Not available in your region'}
        </div>
      </div>
      {available && (
        <div className="row-right">
          <div className="row-value">{isPrediction ? `${Math.round(price * 100)}¢` : fmtPrice(price)}</div>
          <Chg pct={chg_24h} />
        </div>
      )}
    </div>
  )
}

function CategoryList({ catKey, onBack, onOpen, region }) {
  const meta = CATEGORY_META[catKey]
  const assets = allAssets.filter(a => a.category === catKey)
  const subcats = [...new Set(assets.map(a => a.subcategory))].filter(Boolean)
  const [sub, setSub] = useState(null)
  const shown = (sub ? assets.filter(a => a.subcategory === sub) : assets)
    .map(a => ({ asset: a, available: isAvailable(a, region) }))
    .sort((x, y) => (priceOf(y.asset.asset_id).vol_24h ?? 0) - (priceOf(x.asset.asset_id).vol_24h ?? 0))

  return (
    <>
      <div className="nav-row">
        <button className="back-btn" onClick={onBack}><IconBack /></button>
        <div className="nav-title">{meta.label}</div>
      </div>
      {subcats.length > 1 && (
        <div className="chip-row">
          <button className={`chip ${sub === null ? 'active' : ''}`} onClick={() => setSub(null)}>All</button>
          {subcats.map(s => (
            <button key={s} className={`chip ${sub === s ? 'active' : ''}`} onClick={() => setSub(s)}>{s}</button>
          ))}
        </div>
      )}
      <div className="card" style={{ marginTop: 12 }}>
        {shown.map(({ asset, available }) => (
          <DiscoverRow key={asset.asset_id} asset={asset} available={available} onOpen={onOpen} />
        ))}
      </div>
      <div className="verified-note">Showing verified assets · risk info on every asset page</div>
    </>
  )
}

export default function Discover({ onOpenAsset }) {
  const { region } = useWallet()
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState(null)
  const results = useMemo(() => searchAssets(query, region), [query, region])
  const counts = useMemo(() => {
    const c = {}
    for (const a of allAssets) c[a.category] = (c[a.category] ?? 0) + 1
    return c
  }, [])
  const trending = TRENDING.map(id => allAssets.find(a => a.asset_id === id)).filter(Boolean)

  return (
    <div className="screen">
      {query || cat ? null : <div className="page-title">Discover</div>}
      <input
        className="search-input"
        placeholder="Search — try “gold” or “apple”"
        value={query}
        onChange={e => { setQuery(e.target.value); setCat(null) }}
      />

      {query ? (
        <div className="card" style={{ marginTop: 14 }}>
          {results.length === 0 && <div className="empty-note">No assets match “{query}”</div>}
          {results.map(({ asset, available }) => (
            <DiscoverRow key={asset.asset_id} asset={asset} available={available} onOpen={onOpenAsset} />
          ))}
        </div>
      ) : cat ? (
        <CategoryList catKey={cat} onBack={() => setCat(null)} onOpen={onOpenAsset} region={region} />
      ) : (
        <>
          <div className="section-kicker">Trending</div>
          <div className="card">
            {trending.map(asset => (
              <DiscoverRow key={asset.asset_id} asset={asset} available={isAvailable(asset, region)} onOpen={onOpenAsset} />
            ))}
          </div>
          <div className="section-kicker">Categories</div>
          <div className="tile-grid" style={{ marginTop: 0 }}>
            {TILE_ORDER.map(key => (
              <div key={key} className="tile" onClick={() => setCat(key)}>
                <div className="tile-swatch" style={{ background: CATEGORY_META[key].tint + '22' }}>
                  <span style={{ width: 10, height: 10, borderRadius: 5, background: CATEGORY_META[key].tint }} />
                </div>
                <div className="tile-label">{CATEGORY_META[key].label}</div>
                <div className="tile-count">{counts[key]} assets</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
