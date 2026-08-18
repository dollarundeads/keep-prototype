import { useState } from 'react'
import {
  assetById, priceOf, fmtMoney, fmtQty, primaryTicker, isAvailable, CATEGORY_META,
} from '../model.js'
import { AssetMark } from '../marks.jsx'
import { IconBack, IconInfo } from '../icons.jsx'
import { useWallet } from '../wallet.jsx'
import BalanceChart from '../components/BalanceChart.jsx'

function TokenizedNotice({ asset, issuers }) {
  const [open, setOpen] = useState(false)
  const provider = asset.provider?.name
  return (
    <>
      <div className="tk-notice" onClick={() => setOpen(true)}>
        <div className="tk-notice-head">
          <IconInfo color="var(--muted)" />
          <div className="tk-notice-main">
            <div className="disclaimer-title">This is a tokenized asset</div>
            <div className="disclaimer-body">Tap to learn what that means, how it’s backed, and the risks.</div>
          </div>
          <span className="chevron">›</span>
        </div>
      </div>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">This is a tokenized asset</div>
            <div className="tk-notice-body" style={{ marginTop: 0 }}>
              <p><b>What “tokenized” means.</b> This is a blockchain token that represents or tracks another asset — a currency, stock, commodity, fund, or digital asset. You hold it in your own wallet. It is not a bank deposit or a brokerage account.</p>
              <p><b>How it’s backed.</b> Depending on the asset, tokens are backed by reserves or collateral held by an issuer, by assets locked in smart contracts, or trade freely with no backing at all.
                {issuers.length > 0 && <> This asset is issued by <b>{issuers.join(', ')}</b>.</>}
                {provider && <> This product is provided via <b>{provider}</b>.</>}
              </p>
              <p><b>Risks.</b> Values can fall as well as rise and can go to zero. Issuer, custody, smart-contract, and liquidity risks apply. Tokenized assets are not covered by deposit insurance and may confer no rights to the underlying — for example, no shareholder rights or dividends. Availability and tax treatment vary by region.</p>
            </div>
            <button className="action-btn sheet-close" onClick={() => setOpen(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  )
}

const fmtVol = v =>
  v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : fmtMoney(v)

const fmtPrice = p =>
  p >= 1 ? fmtMoney(p, { maximumFractionDigits: 2 })
  : `$${p.toLocaleString('en-US', { maximumSignificantDigits: 3 })}`

const seedOf = id => [...id].reduce((s, ch) => s + ch.charCodeAt(0), 0)

export default function AssetPage({ assetId, onBack, onTrade }) {
  const { positions, region } = useWallet()
  const asset = assetById[assetId]
  const { price, chg_24h, vol_24h } = priceOf(assetId)
  const available = isAvailable(asset, region)
  const position = positions.find(p => p.asset_id === assetId && !p.token_ids)
  const [scrub, setScrub] = useState(null)
  const isPrediction = asset.category === 'predictions'

  const shownPrice = scrub ? scrub.value : price
  const shownPct = scrub ? ((scrub.value - scrub.baseline) / scrub.baseline) * 100 : chg_24h
  const chgCls = shownPct > 0.005 ? 'pos' : shownPct < -0.005 ? 'neg' : 'muted'

  const chains = [...new Set(asset.instances.map(i => i.chain))]
  const issuers = [...new Set(asset.instances.map(i => i.issuer).filter(Boolean))]

  return (
    <div className="screen asset-screen">
      <div className="nav-row" style={{ marginTop: 0 }}>
        <button className="back-btn" onClick={onBack}><IconBack /></button>
      </div>

      <div className="asset-head">
        <AssetMark id={assetId} name={asset.display_name} size={48} />
        <div>
          <div className="asset-name">{asset.display_name}</div>
          <div className="asset-sub">
            {primaryTicker(asset)} · {CATEGORY_META[asset.category].label}
            {asset.risk.leverage > 1 && <span className="badge badge-leverage" style={{ marginLeft: 6 }}>{asset.risk.leverage}x leveraged</span>}
          </div>
        </div>
      </div>

      <div className="asset-price-block">
        <div className="asset-price">{isPrediction ? `${Math.round(shownPrice * 100)}¢` : fmtPrice(shownPrice)}</div>
        <div className={`total-change ${chgCls}`}>
          {scrub ? scrub.label + ' · ' : ''}{shownPct > 0 ? '+' : ''}{shownPct.toFixed(2)}%
        </div>
      </div>

      {available && <BalanceChart endValue={price} seed={seedOf(assetId)} onScrub={setScrub} />}

      {!available && (
        <div className="notice notice-info">This asset isn’t available in your region yet.</div>
      )}
      {asset.risk.flags.filter(f => f !== 'staked').map(f => (
        <div key={f} className="notice notice-warn">
          {f === 'thin_liquidity' && 'Low liquidity: large trades may move the price significantly.'}
          {f === 'concentrated_supply' && 'A small number of wallets hold most of this token’s supply.'}
        </div>
      ))}

      {position && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-head" style={{ cursor: 'default' }}>
            <div className="card-head-left">
              <div>
                <div className="card-title">Your position</div>
                <div className="card-sub">
                  {isPrediction ? `${position.quantity} YES` : fmtQty(position.quantity, primaryTicker(asset))}
                  {position.apy ? ` · earning ${position.apy}% APY` : ''}
                </div>
              </div>
            </div>
            <div className="card-head-right">
              <div className="card-total">{fmtMoney(position.quantity * price)}</div>
            </div>
          </div>
        </div>
      )}

      <div className="card stats-card" style={{ marginTop: 10 }}>
        <div className="stat-row"><span>24h volume</span><b>{fmtVol(vol_24h ?? 0)}</b></div>
        <div className="stat-row"><span>Category</span><b>{CATEGORY_META[asset.category].label}{asset.subcategory ? ` · ${asset.subcategory}` : ''}</b></div>
        <div className="stat-row"><span>Network</span><b style={{ textTransform: 'capitalize' }}>{chains.join(', ')}</b></div>
        {issuers.length > 0 && <div className="stat-row"><span>Issuer</span><b>{issuers.join(', ')}</b></div>}
        {isPrediction && <div className="stat-row"><span>Implied chance</span><b>{Math.round(price * 100)}%</b></div>}
      </div>

      <TokenizedNotice asset={asset} issuers={issuers} />

      <div className="trade-bar">
        {position && <button className="action-btn" onClick={() => onTrade?.('sell')}>Sell</button>}
        <button
          className="action-btn primary"
          disabled={!available}
          onClick={() => available && onTrade?.('buy')}
        >
          {available ? 'Buy' : 'Unavailable'}
        </button>
      </div>
    </div>
  )
}
