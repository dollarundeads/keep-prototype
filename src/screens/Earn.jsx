import { allAssets, priceOf, fmtMoney, primaryTicker, CATEGORY_META } from '../model.js'
import { AssetMark } from '../marks.jsx'
import { useWallet } from '../wallet.jsx'

const APY = {
  'morpho-steakhouse-usdc': 5.1,
  'morpho-gauntlet-usdc-core': 4.8,
  'morpho-moonwell-flagship-usdc': 6.2,
  usdy: 4.6,
  buidl: 4.2,
  susde: 8.4,
  'maple-syrup-usdc': 7.8,
}

export default function Earn({ onOpenAsset, onDeposit }) {
  const { positions, portfolio } = useWallet()
  const earning = positions.filter(p => APY[p.asset_id] || p.apy)
  const earningValue = earning.reduce((s, p) => s + p.quantity * (priceOf(p.asset_id).price || 1), 0)
  const vaults = allAssets.filter(a => a.category === 'yield')

  return (
    <div className="screen">
      <div className="page-title">Earn</div>
      <div className="total-block" style={{ paddingTop: 4 }}>
        <div className="total-label">Currently earning</div>
        <div className="total-value">{fmtMoney(earningValue, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</div>
        <div className="total-change pos">On {earning.length} products</div>
      </div>

      {earning.length > 0 && (
        <>
          <div className="section-kicker">Your deposits</div>
          <div className="card">
            {earning.map(p => {
              const asset = allAssets.find(a => a.asset_id === p.asset_id)
              const px = priceOf(p.asset_id).price || 1
              return (
                <div key={p.asset_id} className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenAsset?.(p.asset_id)}>
                  <AssetMark id={p.asset_id} name={asset?.display_name} />
                  <div className="row-main">
                    <div className="row-name">{asset?.display_name}</div>
                    <div className="row-detail">{asset?.provider?.name || CATEGORY_META.yield.label}</div>
                  </div>
                  <div className="row-right">
                    <div className="row-value">{fmtMoney(p.quantity * px)}</div>
                    <div className="row-chg pos">{p.apy || APY[p.asset_id]}% APY</div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <div className="section-kicker">Available</div>
      <div className="card">
        {vaults.map(asset => {
          const apy = APY[asset.asset_id] ?? 4.5
          return (
            <div key={asset.asset_id} className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenAsset?.(asset.asset_id)}>
              <AssetMark id={asset.asset_id} name={asset.display_name} />
              <div className="row-main">
                <div className="row-name">{asset.display_name}</div>
                <div className="row-detail">{asset.provider?.name} · {primaryTicker(asset)}</div>
              </div>
              <button
                className="follow-btn"
                onClick={e => { e.stopPropagation(); onDeposit?.(asset.asset_id) }}
              >
                {apy}%
              </button>
            </div>
          )
        })}
      </div>
      <p className="fee-note">APY is variable and not guaranteed. Yield products are tokenized; they are not bank deposits.</p>
      <div className="verified-note">Cash available {fmtMoney(portfolio.cash.total)}</div>
    </div>
  )
}
