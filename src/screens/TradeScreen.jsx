import { useMemo, useState } from 'react'
import { assetById, priceOf, fmtMoney, primaryTicker } from '../model.js'
import { AssetMark } from '../marks.jsx'
import { IconBack, IconCheck } from '../icons.jsx'
import { useWallet } from '../wallet.jsx'

const ROUTES = {
  solana: { relay: 'Jupiter', network: 'Solana', gas: 0.01 },
  ethereum: { relay: 'LiFi', network: 'Ethereum', gas: 0.42 },
  base: { relay: 'LiFi', network: 'Base', gas: 0.03 },
  bnb: { relay: 'LiFi', network: 'BNB Chain', gas: 0.05 },
  bitcoin: { relay: 'LiFi', network: 'Bitcoin', gas: 0.8 },
}

const APP_FEE_PCT = 0.005
const APP_FEE_MIN = 0.95
const FIRST_BUY_KEY = 'keep_first_buy_used'

function estimateSlippage(asset, amountUsd) {
  const vol = priceOf(asset.asset_id).vol_24h ?? 1e7
  let pct = Math.min(5, Math.max(0.05, (amountUsd / vol) * 2000))
  if (asset.risk.flags.includes('thin_liquidity')) pct = Math.max(pct, 0.8)
  return pct
}

export default function TradeScreen({ assetId, side, yieldMode, onClose, onDone }) {
  const wallet = useWallet()
  const asset = assetById[assetId]
  const { price } = priceOf(assetId)
  const [input, setInput] = useState(yieldMode ? '500' : '')
  const [pair, setPair] = useState('cash')
  const [pairSheet, setPairSheet] = useState(false)
  const [review, setReview] = useState(false)
  const [feesOpen, setFeesOpen] = useState(false)
  const [done, setDone] = useState(false)

  const position = wallet.positions.find(p => p.asset_id === assetId && !p.token_ids)
  const positionValue = (position?.quantity ?? 0) * price
  const amount = parseFloat(input) || 0
  const isBuy = side === 'buy'
  const max = isBuy ? wallet.cashBalance : positionValue
  const firstBuyFree = isBuy && !yieldMode && localStorage.getItem(FIRST_BUY_KEY) !== '1'

  const heldAssets = wallet.positions
    .filter(p => !p.dust && !p.token_ids)
    .map(p => assetById[p.asset_id])
    .filter(a => a && a.category !== 'predictions')
  const stablePairs = heldAssets.filter(a => a.category === 'cash' && a.asset_id !== 'usdc')
  const tokenPairs = heldAssets
    .filter(a => a.category !== 'cash')
    .sort((x, y) => (priceOf(y.asset_id).vol_24h ?? 0) - (priceOf(x.asset_id).vol_24h ?? 0))

  const route = ROUTES[asset.instances[0]?.chain] ?? ROUTES.solana
  const slipPct = useMemo(() => estimateSlippage(asset, amount), [asset, amount])
  const appFee = amount > 0 && !firstBuyFree ? Math.max(amount * APP_FEE_PCT, APP_FEE_MIN) : 0
  const gas = amount > 0 && !firstBuyFree ? route.gas : 0
  const totalFee = appFee + gas
  const allIn = isBuy ? amount + totalFee : Math.max(0, amount - totalFee)
  const qty = amount / price
  const fmtQtyStr = q => q.toLocaleString('en-US', { maximumFractionDigits: q < 1 ? 5 : 2 })

  const pairAsset = pair === 'cash' ? null : assetById[pair]
  const pairLabel = pair === 'cash' ? 'Cash (USDC)' : `${pairAsset.display_name} (${primaryTicker(pairAsset)})`

  const press = k => {
    if (done) return
    if (k === '⌫') { setInput(s => s.slice(0, -1)); return }
    if (k === '.' && input.includes('.')) return
    if (input.replace('.', '').length >= 7) return
    setInput(s => (s === '' && k === '.') ? '0.' : s + k)
  }

  const fmtIn = () => {
    if (!input) return '$0'
    const [int, dec] = input.split('.')
    const intFmt = (parseInt(int || '0', 10)).toLocaleString('en-US')
    return `$${intFmt}${input.includes('.') ? '.' + (dec ?? '') : ''}`
  }

  const confirm = () => {
    if (isBuy) {
      if (yieldMode) wallet.depositYield({ assetId, usd: allIn, apy: position?.apy ?? 5.1 })
      else wallet.buy({ assetId, qty, cost: allIn })
      if (firstBuyFree) localStorage.setItem(FIRST_BUY_KEY, '1')
    } else {
      wallet.sell({ assetId, usd: allIn, qty })
    }
    setReview(false)
    setDone(true)
  }

  if (done) {
    return (
      <div className="screen trade-screen success-screen">
        <div className="success-icon"><IconCheck color="var(--pine)" /></div>
        <div className="success-title">
          {yieldMode ? 'Deposited' : isBuy ? 'Bought' : 'Sold'} {asset.display_name}
        </div>
        <div className="success-sub">
          {isBuy
            ? `${fmtQtyStr(qty)} ${primaryTicker(asset)} · paid ${fmtMoney(allIn)} — all fees included`
            : `You received ${fmtMoney(allIn)} in Cash — all fees included`}
        </div>
        <div className="success-link">View on explorer ↗</div>
        <button className="action-btn primary success-done" onClick={onDone}>Done</button>
      </div>
    )
  }

  return (
    <div className="screen trade-screen">
      <div className="nav-row" style={{ marginTop: 0 }}>
        <button className="back-btn" onClick={onClose}><IconBack /></button>
        <div className="nav-title">{yieldMode ? 'Deposit' : isBuy ? 'Buy' : 'Sell'} {asset.display_name}</div>
      </div>

      <div className="trade-center">
        <div className="trade-amount">
          <div className="trade-amount-value">{fmtIn()}</div>
          <div className="trade-amount-sub">
            {amount > 0
              ? `≈ ${fmtQtyStr(qty)} ${primaryTicker(asset)}`
              : isBuy ? `Cash available: ${fmtMoney(wallet.cashBalance)}` : `You hold ${fmtMoney(positionValue)}`}
          </div>
          {firstBuyFree && <div className="badge badge-apy" style={{ marginTop: 10 }}>First buy is fee-free</div>}
        </div>

        <div className="preset-row">
          {(isBuy ? [10, 50, 100] : [0.25, 0.5, 0.75]).map(v => (
            <button key={v} className="chip" onClick={() => setInput(String(isBuy ? v : +(max * v).toFixed(2)))}>
              {isBuy ? `$${v}` : `${v * 100}%`}
            </button>
          ))}
          <button className="chip" onClick={() => setInput(String(+max.toFixed(2)))}>Max</button>
        </div>

        <div className="pair-row" onClick={() => setPairSheet(true)}>
          <span className="pair-label">{isBuy ? 'You pay' : 'You receive'}</span>
          <span className="pair-value">
            <AssetMark id={pair === 'cash' ? 'usdc' : pair} name={pairLabel} size={22} />
            {pairLabel} <span className="chevron">›</span>
          </span>
        </div>
      </div>

      <div className="numpad">
        {['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(k => (
          <button key={k} className="numpad-key" onClick={() => press(k)}>{k}</button>
        ))}
      </div>

      <div className="trade-bar">
        <button
          className="action-btn primary"
          disabled={amount <= 0 || amount > max + 0.001}
          onClick={() => { setFeesOpen(false); setReview(true) }}
        >
          {amount > max + 0.001 ? (isBuy ? 'Not enough Cash' : 'Exceeds position') : 'Review order'}
        </button>
      </div>

      {pairSheet && (
        <div className="sheet-backdrop" onClick={() => setPairSheet(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">{isBuy ? 'You pay' : 'You receive'}</div>
            <div className="pair-option" onClick={() => { setPair('cash'); setPairSheet(false) }}>
              <AssetMark id="usdc" name="Cash" />
              <div className="row-main">
                <div className="row-name">Cash (USDC)</div>
                <div className="row-detail">Default · lowest slippage</div>
              </div>
              {pair === 'cash' && <span className="pair-check">✓</span>}
            </div>
            {stablePairs.filter(a => a.asset_id !== assetId).map(a => (
              <div key={a.asset_id} className="pair-option" onClick={() => { setPair(a.asset_id); setPairSheet(false) }}>
                <AssetMark id={a.asset_id} name={a.display_name} />
                <div className="row-main">
                  <div className="row-name">{a.display_name}</div>
                  <div className="row-detail">Stablecoin · {primaryTicker(a)}</div>
                </div>
                {pair === a.asset_id && <span className="pair-check">✓</span>}
              </div>
            ))}
            {tokenPairs.filter(a => a.asset_id !== assetId).map(a => (
              <div key={a.asset_id} className="pair-option" onClick={() => { setPair(a.asset_id); setPairSheet(false) }}>
                <AssetMark id={a.asset_id} name={a.display_name} />
                <div className="row-main">
                  <div className="row-name">{a.display_name}</div>
                  <div className="row-detail">{primaryTicker(a)}</div>
                </div>
                {pair === a.asset_id && <span className="pair-check">✓</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {review && (
        <div className="sheet-backdrop" onClick={() => setReview(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">{yieldMode ? `Deposit ${asset.display_name}` : isBuy ? `Buy ${asset.display_name}` : `Sell ${asset.display_name}`}</div>
            <div className="stat-row">
              <span>{isBuy ? 'You buy' : 'You sell'}</span>
              <b>{fmtQtyStr(qty)} {primaryTicker(asset)}</b>
            </div>
            <div className="stat-row">
              <span>{isBuy ? 'You pay' : 'You receive'}</span>
              <b>{pairLabel}</b>
            </div>
            <div className="stat-row"><span>Route</span><b>{route.relay} · {route.network}</b></div>
            <div className="stat-row">
              <span>Est. slippage</span>
              <b className={slipPct >= 0.8 ? 'slippage-warn' : ''}>{slipPct.toFixed(2)}%</b>
            </div>
            <div className="stat-row" style={{ cursor: 'pointer' }} onClick={() => setFeesOpen(o => !o)}>
              <span>Fees included</span>
              <b>{firstBuyFree ? 'Free' : fmtMoney(totalFee)} <span className={`chevron fee-chevron ${feesOpen ? 'open' : ''}`} style={{ fontSize: 14 }}>›</span></b>
            </div>
            {feesOpen && (
              <>
                <div className="stat-row sub-row"><span>{firstBuyFree ? 'App fee (first buy)' : 'App fee (0.50%, min $0.95)'}</span><b>{fmtMoney(appFee)}</b></div>
                <div className="stat-row sub-row"><span>Network & gas · {route.network}</span><b>{fmtMoney(gas)}</b></div>
                <div className="stat-row sub-row"><span>Route · {route.relay}</span><b>Included</b></div>
              </>
            )}
            <div className="stat-row total-row">
              <span>{isBuy ? 'Total cost' : 'You receive'}</span>
              <b>{fmtMoney(allIn)}</b>
            </div>
            <p className="fee-note">This quote is guaranteed for 10 seconds. If the market moves beyond {Math.max(slipPct, 0.1).toFixed(1)}%, we’ll re-quote instead of filling at a worse price.</p>
            <p className="fee-note">One all-in price. What you see here is exactly what you pay — no separate gas step, ever.</p>
            <button className="action-btn primary sheet-close" onClick={confirm}>
              Confirm {yieldMode ? 'deposit' : isBuy ? 'buy' : 'sell'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
