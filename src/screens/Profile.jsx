import { useState } from 'react'
import { assetById, priceOf, primaryTicker } from '../model.js'
import { AssetMark, ActorMark } from '../marks.jsx'
import { IconBack, IconGear } from '../icons.jsx'
import BalanceChart from '../components/BalanceChart.jsx'
import feed from '../../data/feed.json'

const BUCKET_MID = { '$100–1k': 550, '$1k–10k': 5500, '$10k–100k': 55000 }
const fmtAgo = m => (m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`)
const fmtPx = p =>
  p >= 1 ? `$${p.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
  : `$${p.toLocaleString('en-US', { maximumSignificantDigits: 3 })}`

const WINDOWS = ['7d', '30d', '1y']

const fmtFollowers = n => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : n)
const perfCls = v => (v >= 0 ? 'pos' : 'neg')
const fmtPerf = v => `${v >= 0 ? '+' : ''}${v}%`

function Avatar({ id, size = 38 }) {
  const a = feed.actors[id]
  return <ActorMark handle={a.handle} color={a.color} size={size} />
}

function PerfCard({ performance }) {
  return (
    <div className="card stats-card">
      <div className="stat-row"><span>7 days</span><b className={perfCls(performance['7d'])}>{fmtPerf(performance['7d'])}</b></div>
      <div className="stat-row"><span>30 days</span><b className={perfCls(performance['30d'])}>{fmtPerf(performance['30d'])}</b></div>
      <div className="stat-row"><span>1 year</span><b className={perfCls(performance['1y'])}>{fmtPerf(performance['1y'])}</b></div>
    </div>
  )
}

// Public profile of another user — a portfolio view like your own, in % and ranges.
export function ActorProfile({ actorId, following, onToggleFollow, onBack, onOpenAsset }) {
  const a = feed.actors[actorId]
  const isFollowing = following.has(actorId)
  const activity = feed.events.filter(e => e.actor === actorId)
  const [scrub, setScrub] = useState(null)
  const [range, setRange] = useState('1M')
  const seed = [...actorId].reduce((s, ch) => s + ch.charCodeAt(0), 0)

  // Chart is indexed (base 100) — performance shape, never absolute dollars.
  // Per-range expected performance keeps the line's direction consistent with the numbers.
  const perfByRange = {
    '1D': a.performance['7d'] / 7,
    '1W': a.performance['7d'],
    '1M': a.performance['30d'],
    '1Y': a.performance['1y'],
    'All': a.performance['1y'],
  }
  const trends = Object.fromEntries(Object.entries(perfByRange).map(([k, v]) => [k, v / 100]))
  const scrubPct = scrub ? ((scrub.value - scrub.baseline) / scrub.baseline) * 100 : perfByRange[range]

  return (
    <div className="screen">
      <div className="nav-row" style={{ marginTop: 0 }}>
        <button className="back-btn" onClick={onBack}><IconBack /></button>
      </div>
      <div className="profile-head" style={{ marginTop: 10 }}>
        <Avatar id={actorId} size={58} />
        <div style={{ flex: 1 }}>
          <div className="profile-handle">@{a.handle}</div>
          <div className="profile-sub">{fmtFollowers(a.followers)} followers</div>
        </div>
        <button
          className={`follow-btn ${isFollowing ? 'following' : ''}`}
          onClick={() => onToggleFollow(actorId)}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </button>
      </div>

      <div className="actor-perf-head">
        <span className="actor-perf-label">{scrub ? scrub.label : 'Portfolio performance'}</span>
        <span className={`actor-perf-value ${perfCls(scrubPct)}`}>{fmtPerf(+scrubPct.toFixed(1))}</span>
      </div>
      <BalanceChart
        endValue={100 * (1 + a.performance['30d'] / 100)}
        seed={seed}
        trends={trends}
        onScrub={setScrub}
        onRangeChange={setRange}
      />

      <PerfCard performance={a.performance} />

      {a.holdings?.length > 0 && (
        <>
          <div className="section-label">Holdings</div>
          <div className="card">
            {[...a.holdings].sort((x, y) => y.pct - x.pct).map(h => {
              const asset = assetById[h.asset_id]
              const { chg_24h } = priceOf(h.asset_id)
              return (
                <div key={h.asset_id} className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenAsset?.(h.asset_id)}>
                  <AssetMark id={h.asset_id} name={asset.display_name} />
                  <div className="row-main">
                    <div className="row-name">{asset.display_name}</div>
                    <div className="row-detail">{primaryTicker(asset)}</div>
                  </div>
                  <div className="row-right">
                    <div className="row-value">{h.pct}%</div>
                    <div className={`row-chg ${perfCls(chg_24h)}`}>{fmtPerf(chg_24h)}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {activity.length > 0 && (
        <>
          <div className="section-label">Activity</div>
          <div className="card">
            {activity.map(ev => {
              const asset = assetById[ev.asset_id]
              const { price } = priceOf(ev.asset_id)
              const qty = (BUCKET_MID[ev.size_bucket] ?? 1000) / price
              const isSell = ev.type === 'position_closed'
              return (
                <div key={ev.id} className="row">
                  <div className="row-main">
                    <div className="row-name">
                      <span className={isSell ? 'neg' : 'pos'}>{isSell ? 'Sold' : 'Bought'}</span>
                      <span className="feed-asset" onClick={() => onOpenAsset?.(ev.asset_id)}>{asset.display_name}</span>
                    </div>
                    <div className="row-detail">{fmtAgo(ev.mins_ago)}</div>
                  </div>
                  <div className="row-right">
                    <div className="row-value">
                      {qty.toLocaleString('en-US', { maximumFractionDigits: qty < 1 ? 4 : 2 })} {primaryTicker(asset)}
                    </div>
                    <div className="row-chg muted">@ {fmtPx(price)}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      <p className="fee-note" style={{ margin: '10px 4px' }}>
        Performance, holdings and activity are verified from on-chain history.
      </p>
    </div>
  )
}

// Account + app settings — lives on Profile (Fomo/Revolut pattern).
function SettingsScreen({ onBack }) {
  const Row = ({ label, value, danger }) => (
    <div className="stat-row" style={{ cursor: 'pointer' }}>
      <span style={danger ? { color: 'var(--red)' } : undefined}>{label}</span>
      <b className="muted" style={{ fontWeight: 550 }}>{value ?? '›'}</b>
    </div>
  )
  return (
    <div className="screen">
      <div className="nav-row" style={{ marginTop: 0 }}>
        <button className="back-btn" onClick={onBack}><IconBack /></button>
        <div className="nav-title">Settings</div>
      </div>

      <div className="settings-section">Account</div>
      <div className="card stats-card">
        <Row label="Signed in with" value="Apple ID" />
        <Row label="Local currency" value="USD ›" />
        <Row label="Region" value="Netherlands ›" />
      </div>

      <div className="settings-section">Security & custody</div>
      <div className="card stats-card">
        <Row label="Face ID" value="On ›" />
        <Row label="Recovery" value="Passkey ›" />
        <Row label="Export private keys" />
      </div>
      <p className="fee-note" style={{ margin: '8px 4px 0' }}>
        You own your keys. Export them anytime to use your wallet anywhere.
      </p>

      <div className="settings-section">Payments</div>
      <div className="card stats-card">
        <Row label="Payment methods" value="Apple Pay ›" />
        <Row label="Linked bank" value="Add ›" />
      </div>

      <div className="settings-section">App</div>
      <div className="card stats-card">
        <Row label="Notifications" />
        <Row label="Help & support" />
        <Row label="Legal & disclosures" />
      </div>

      <div className="card stats-card" style={{ marginTop: 22 }}>
        <Row label="Sign out" danger />
      </div>
      <div className="verified-note">Keep v0.1 · prototype</div>
    </div>
  )
}

export default function Profile({ onOpenActor }) {
  const prof = feed.profile
  const [win, setWin] = useState('30d')
  const [showSettings, setShowSettings] = useState(false)

  if (showSettings) {
    return <SettingsScreen onBack={() => setShowSettings(false)} />
  }

  const board = Object.keys(feed.actors)
    .sort((x, y) => feed.actors[y].performance[win] - feed.actors[x].performance[win])

  return (
    <div className="screen">
      <div className="title-row">
        <div className="page-title" style={{ padding: 0 }}>Profile</div>
        <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label="Settings"><IconGear /></button>
      </div>

      <div className="profile-head">
        <ActorMark handle={prof.handle} color="#5EE9A4" size={58} />
        <div style={{ flex: 1 }}>
          <div className="profile-handle">@{prof.handle}</div>
          <div className="profile-sub">Verified track record since {prof.verified_since}</div>
          <div className="profile-sub">{prof.followers} followers · {prof.following} following</div>
        </div>
      </div>

      <PerfCard performance={prof.performance} />

      {/* Leaderboard: discovery — see top accounts, open them, follow */}
      <div className="board-head">
        <div className="board-title">Leaderboard</div>
        <div className="chip-row" style={{ marginTop: 0 }}>
          {WINDOWS.map(w => (
            <button key={w} className={`chip chip-sm ${win === w ? 'active' : ''}`} onClick={() => setWin(w)}>{w}</button>
          ))}
        </div>
      </div>
      <div className="card">
        {board.map((id, i) => {
          const a = feed.actors[id]
          return (
            <div key={id} className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenActor?.(id)}>
              <div className="board-rank">{i + 1}</div>
              <Avatar id={id} />
              <div className="row-main">
                <div className="row-name">{a.handle}</div>
                <div className="row-detail">{fmtFollowers(a.followers)} followers</div>
              </div>
              <div className="row-right">
                <div className={`row-value ${perfCls(a.performance[win])}`}>{fmtPerf(a.performance[win])}</div>
                <div className="row-chg muted">{win}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="verified-note">PnL % verified on-chain · minimum 30-day track record</div>
    </div>
  )
}
