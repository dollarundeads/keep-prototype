import { useState } from 'react'
import { fmtMoney, fmtQty, CATEGORY_META } from '../model.js'
import { useWallet } from '../wallet.jsx'
import { AssetMark, ActorMark } from '../marks.jsx'
import { IconPlus, IconSend, IconReceive, IconSwap, IconSearch } from '../icons.jsx'
import BalanceChart from '../components/BalanceChart.jsx'
import AllocationCard from '../components/AllocationCard.jsx'

function Chg({ pct, className = 'row-chg' }) {
  const cls = pct > 0.005 ? 'pos' : pct < -0.005 ? 'neg' : 'muted'
  return <div className={`${className} ${cls}`}>{pct > 0 ? '+' : ''}{pct.toFixed(2)}%</div>
}

function Badges({ asset, pos }) {
  const badges = []
  if (asset.risk.leverage > 1) badges.push(<span key="lev" className="badge badge-leverage">{asset.risk.leverage}x leveraged</span>)
  if (asset.risk.flags.includes('staked')) badges.push(<span key="stk" className="badge badge-staked">staked</span>)
  if (pos?.apy) badges.push(<span key="apy" className="badge badge-apy">{pos.apy}% APY</span>)
  for (const f of asset.risk.flags.filter(f => f !== 'staked'))
    badges.push(<span key={f} className="badge badge-flag">{f.replace('_', ' ')}</span>)
  return badges
}

function AssetRow({ row, onOpen }) {
  const { asset, pos, value, chg, ticker } = row
  const isPrediction = asset.category === 'predictions'
  return (
    <div className="row" style={{ cursor: 'pointer' }} onClick={() => onOpen?.(asset.asset_id)}>
      <AssetMark id={asset.asset_id} name={asset.display_name} />
      <div className="row-main">
        <div className="row-name">
          <span style={isPrediction ? { fontSize: 13, lineHeight: 1.25 } : undefined}>{asset.display_name}</span>
          <Badges asset={asset} pos={pos} />
        </div>
        <div className="row-detail">
          {isPrediction
            ? `${pos.quantity} YES · pays ${fmtMoney(pos.quantity)} if it happens`
            : fmtQty(pos.quantity, ticker)}
        </div>
      </div>
      <div className="row-right">
        <div className="row-value">{fmtMoney(value)}</div>
        <Chg pct={chg} />
      </div>
    </div>
  )
}

export default function Portfolio({ onOpenAsset, onAdd, onSend, onReceive, onBuy }) {
  const { portfolio: p, user } = useWallet()
  const [showDust, setShowDust] = useState(false)
  const [scrub, setScrub] = useState(null)

  const shownValue = scrub ? scrub.value : p.total
  const shownPct = scrub ? ((scrub.value - scrub.baseline) / scrub.baseline) * 100 : p.dayChangePct
  const shownUsd = scrub ? shownValue - scrub.baseline : p.dayChangeUsd

  return (
    <div className="screen">
      <div className="header-row">
        <ActorMark handle={user.handle} color="#5EE9A4" size={36} />
        <div className="header-copy">
          <div className="header-kicker">@{user.handle}</div>
          <div className="header-title">Keep</div>
        </div>
        <button className="icon-btn" onClick={onBuy} aria-label="Search">
          <IconSearch size={18} />
        </button>
      </div>

      <div className="total-block">
        <div className="total-label">{scrub ? scrub.label : 'Total balance'}</div>
        <div className="total-value">{fmtMoney(shownValue, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</div>
        <div className={`total-change ${shownPct > 0.005 ? 'pos' : shownPct < -0.005 ? 'neg' : 'muted'}`}>
          {shownUsd >= 0 ? '+' : ''}{fmtMoney(shownUsd, { maximumFractionDigits: 2 })} · {shownPct > 0 ? '+' : ''}{shownPct.toFixed(2)}%{scrub ? '' : ' today'}
        </div>
      </div>

      <BalanceChart endValue={p.total} onScrub={setScrub} />

      <div className="actions">
        <button className="fab primary" onClick={onAdd}>
          <span className="fab-btn"><IconPlus size={22} color="var(--void)" /></span>
          <span className="fab-label">Add</span>
        </button>
        <button className="fab" onClick={onSend}>
          <span className="fab-btn"><IconSend /></span>
          <span className="fab-label">Send</span>
        </button>
        <button className="fab" onClick={onReceive}>
          <span className="fab-btn"><IconReceive /></span>
          <span className="fab-label">Receive</span>
        </button>
        <button className="fab" onClick={onBuy}>
          <span className="fab-btn"><IconSwap /></span>
          <span className="fab-label">Buy</span>
        </button>
      </div>

      <AllocationCard allocation={p.allocation} total={p.total} />

      <div className="section-kicker">Holdings</div>
      <div className="card">
        <div className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenAsset?.('usdc')}>
          <AssetMark id="cash" name="Cash" />
          <div className="row-main">
            <div className="row-name">Cash</div>
            <div className="row-detail">{p.cash.constituents.map(r => r.ticker).join(' · ')}</div>
          </div>
          <div className="row-right">
            <div className="row-value">{fmtMoney(p.cash.total)}</div>
            <div className="row-chg muted">0.00%</div>
          </div>
        </div>
        {p.categories.flatMap(cat => cat.rows).sort((a, b) => b.value - a.value).slice(0, 6).map(r => (
          <AssetRow key={r.asset.asset_id} row={r} onOpen={onOpenAsset} />
        ))}
      </div>

      {p.categories.map(cat => (
        <div key={cat.key}>
          <div className="section-kicker">{cat.label}</div>
          <div className="card">
            {cat.rows.map(r => <AssetRow key={r.asset.asset_id} row={r} onOpen={onOpenAsset} />)}
          </div>
        </div>
      ))}

      {p.collectibles.length > 0 && (
        <>
          <div className="section-kicker">{CATEGORY_META.collectibles.label}</div>
          <div className="nft-grid">
            {p.collectibles.map(n => (
              <div key={`${n.asset.asset_id}-${n.tokenId}`} className="nft-tile">
                <div className="nft-img" style={{ background: `linear-gradient(135deg, ${n.asset.asset_id === 'pudgy-penguins' ? '#3B6FE0' : '#7C5CE0'}33, var(--card-2))` }}>
                  <AssetMark id={n.asset.asset_id} name={n.asset.display_name} size={48} />
                </div>
                <div className="nft-info">
                  <div className="nft-name">{n.asset.display_name} #{n.tokenId}</div>
                  <div className="nft-floor">Floor ~{fmtMoney(n.floor)}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="dust-toggle" onClick={() => setShowDust(s => !s)}>
        {showDust ? 'Hide' : 'Show'} small balances ({p.dust.length})
      </div>
      {showDust && (
        <div className="card">
          {p.dust.map(r => <AssetRow key={r.asset.asset_id} row={r} onOpen={onOpenAsset} />)}
        </div>
      )}
    </div>
  )
}
