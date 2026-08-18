import { useState } from 'react'
import { assetById, priceOf, CATEGORY_META, primaryTicker, fmtMoney } from '../model.js'
import { AssetMark, ActorMark } from '../marks.jsx'
import { IconRotate } from '../icons.jsx'
import feed from '../../data/feed.json'

const fmtAgo = m => (m < 60 ? `${m}m` : `${Math.round(m / 60)}h`)
const fmtFollowers = n => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : n)

function Chip({ pct }) {
  const cls = pct >= 0 ? 'pos-chip' : 'neg-chip'
  return <span className={`feed-chip ${cls}`}>{pct >= 0 ? '+' : ''}{pct.toFixed(1)}%</span>
}

function NestedAsset({ assetId, onOpen, extra }) {
  const asset = assetById[assetId]
  const { price, chg_24h } = priceOf(assetId)
  if (!asset) return null
  return (
    <div className="asset-embed" onClick={e => { e.stopPropagation(); onOpen?.(assetId) }}>
      <AssetMark id={assetId} name={asset.display_name} size={36} />
      <div className="row-main">
        <div className="row-name">{asset.display_name}</div>
        <div className="row-detail">{primaryTicker(asset)} · {extra}</div>
      </div>
      <div className="row-right">
        <div className="row-value">{price >= 1 ? fmtMoney(price) : `$${price.toPrecision(3)}`}</div>
        <div className={`row-chg ${chg_24h >= 0 ? 'pos' : 'neg'}`}>{chg_24h >= 0 ? '+' : ''}{chg_24h.toFixed(2)}%</div>
      </div>
    </div>
  )
}

export function FeedCard({ ev, onOpenAsset, onOpenActor }) {
  const asset = ev.asset_id ? assetById[ev.asset_id] : null
  const actor = ev.actor ? feed.actors[ev.actor] : null

  if (ev.type === 'cohort_rotation') {
    return (
      <div className="card feed-card rotation-card">
        <div className="feed-head">
          <div className="mark" style={{ width: 34, height: 34, borderRadius: 17, background: 'var(--pine-tint)', color: 'var(--pine)' }}>
            <IconRotate color="var(--pine)" />
          </div>
          <div className="feed-head-main">
            <span className="feed-handle">{ev.headline}</span>
            <span className="feed-time">{fmtAgo(ev.mins_ago)}</span>
          </div>
        </div>
        <div className="feed-body">{ev.detail}</div>
        <div className="rotation-cats">
          {CATEGORY_META[ev.from_category].label}
          <span className="rotation-arrow"> → </span>
          {CATEGORY_META[ev.to_category].label}
        </div>
      </div>
    )
  }

  if (ev.type === 'aggregate_buy') {
    return (
      <div className="card feed-card">
        <div className="feed-head">
          <AssetMark id={ev.asset_id} name={asset.display_name} />
          <div className="feed-head-main">
            <span className="feed-handle">
              <b>{ev.count} traders you follow</b> bought {asset.display_name} {ev.window}
            </span>
            <span className="feed-time">{fmtAgo(ev.mins_ago)}</span>
          </div>
          <Chip pct={priceOf(ev.asset_id).chg_24h} />
        </div>
        <NestedAsset assetId={ev.asset_id} onOpen={onOpenAsset} extra={`${ev.count} buys`} />
      </div>
    )
  }

  const verb = ev.type === 'position_closed' ? 'sold' : 'bought'

  return (
    <div className="card feed-card">
      <div className="feed-head">
        <div onClick={() => onOpenActor?.(ev.actor)} style={{ cursor: 'pointer' }}>
          <ActorMark handle={actor.handle} color={actor.color} />
        </div>
        <div className="feed-head-main">
          <span className="feed-handle">
            <b className="feed-user" onClick={e => { e.stopPropagation(); onOpenActor?.(ev.actor) }}>{actor.handle}</b>
            {' '}{verb}{' '}
            <span className="feed-asset" onClick={e => { e.stopPropagation(); onOpenAsset?.(ev.asset_id) }}>{asset.display_name}</span>
          </span>
          <span className="feed-time">{fmtAgo(ev.mins_ago)} · {ev.size_bucket}</span>
        </div>
        {ev.type === 'position_closed'
          ? <Chip pct={ev.pnl_pct} />
          : <Chip pct={priceOf(ev.asset_id).chg_24h} />}
      </div>
      <NestedAsset
        assetId={ev.asset_id}
        onOpen={onOpenAsset}
        extra={ev.pct_portfolio != null ? `${ev.pct_portfolio}% of portfolio` : 'realized PnL'}
      />
      {ev.type === 'category_entered' && <div className="feed-body"><span className="salience-tag">First in category</span></div>}
    </div>
  )
}

export default function Feed({ onOpenAsset, onOpenActor, following, onToggleFollow }) {
  const [tab, setTab] = useState('foryou')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase().replace(/^@/, '')
  const people = q
    ? Object.entries(feed.actors).filter(([, a]) => a.handle.toLowerCase().includes(q))
    : []

  const events = tab === 'foryou'
    ? feed.events
    : [...feed.events].filter(e => e.actor && following?.has(e.actor)).sort((a, b) => a.mins_ago - b.mins_ago)

  return (
    <div className="screen">
      <div className="page-title">Feed</div>
      <input
        className="search-input"
        placeholder="Search people"
        value={query}
        onChange={e => setQuery(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      {q ? (
        <div className="card" style={{ marginTop: 0 }}>
          {people.length === 0 && <div className="empty-note">No one matches “{query}”</div>}
          {people.map(([id, a]) => (
            <div key={id} className="row" style={{ cursor: 'pointer' }} onClick={() => onOpenActor?.(id)}>
              <ActorMark handle={a.handle} color={a.color} />
              <div className="row-main">
                <div className="row-name">{a.handle}</div>
                <div className="row-detail">{fmtFollowers(a.followers)} followers</div>
              </div>
              <button
                className={`follow-btn ${following?.has(id) ? 'following' : ''}`}
                onClick={e => { e.stopPropagation(); onToggleFollow?.(id) }}
              >
                {following?.has(id) ? 'Following' : 'Follow'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="chip-row" style={{ marginTop: 0 }}>
            <button className={`chip ${tab === 'foryou' ? 'active' : ''}`} onClick={() => setTab('foryou')}>For you</button>
            <button className={`chip ${tab === 'following' ? 'active' : ''}`} onClick={() => setTab('following')}>Following</button>
          </div>
          {events.map(ev => <FeedCard key={ev.id} ev={ev} onOpenAsset={onOpenAsset} onOpenActor={onOpenActor} />)}
          <div className="verified-note">All activity is verified on-chain · amounts shown as ranges</div>
        </>
      )}
    </div>
  )
}
