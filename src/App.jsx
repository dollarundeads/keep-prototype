import { useEffect, useState } from 'react'
import { WalletProvider, useWallet } from './wallet.jsx'
import { TABS, IconSearch, IconBack } from './icons.jsx'
import Portfolio from './screens/Portfolio.jsx'
import Discover from './screens/Discover.jsx'
import AssetPage from './screens/AssetPage.jsx'
import TradeScreen from './screens/TradeScreen.jsx'
import Feed from './screens/Feed.jsx'
import Profile, { ActorProfile } from './screens/Profile.jsx'
import Onboarding from './screens/Onboarding.jsx'
import Earn from './screens/Earn.jsx'
import { AddMoney, SendMoney, ReceiveMoney } from './screens/Money.jsx'

function demoMode() {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search).get('demo')
  if (q === '0') return false
  if (q === '1') return true
  return /\.github\.io$/i.test(window.location.hostname)
}

function StatusBar() {
  return (
    <div className="status-bar">
      <span>9:41</span>
      <svg width="78" height="14" viewBox="0 0 82 22" fill="currentColor">
        <path d="M3.7 13H2.5a1 1 0 0 0-1 1v2.5a1 1 0 0 0 1 1h1.2a1 1 0 0 0 1-1V14a1 1 0 0 0-1-1m5.2-2.5H7.7a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1.2a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1M14.1 8h-1.2a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h1.2a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1m5.2-2.5h-1.2a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1.2a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1" />
        <path fillRule="evenodd" d="M36.57 7.8c2.49 0 4.88.92 6.68 2.58.14.13.36.12.49 0l1.3-1.27a.34.34 0 0 0 0-.5 12.55 12.55 0 0 0-16.93 0 .34.34 0 0 0 0 .5l1.3 1.26c.13.13.34.14.48 0a10 10 0 0 1 6.68-2.57m0 4.22a5.4 5.4 0 0 1 3.67 1.44c.14.13.35.13.48 0l1.3-1.33a.37.37 0 0 0-.01-.52 7.9 7.9 0 0 0-10.88 0 .37.37 0 0 0 0 .52l1.29 1.32c.13.14.34.14.48 0 1-.92 2.31-1.43 3.67-1.43m2.52 2.8q0 .15-.1.28l-2.18 2.45a.3.3 0 0 1-.24.11.3.3 0 0 1-.24-.1l-2.18-2.46a.43.43 0 0 1 .01-.56 3.44 3.44 0 0 1 4.82 0 .4.4 0 0 1 .11.28" />
        <path fillRule="evenodd" d="M70.5 5c2.05 0 3.08 0 3.88.34a4.3 4.3 0 0 1 2.28 2.28c.34.8.34 1.83.34 3.88s0 3.08-.34 3.88a4.3 4.3 0 0 1-2.28 2.28c-.8.34-1.83.34-3.88.34h-12c-2.05 0-3.08 0-3.88-.34a4.3 4.3 0 0 1-2.28-2.28c-.34-.8-.34-1.83-.34-3.88s0-3.08.34-3.88a4.3 4.3 0 0 1 2.28-2.28C55.42 5 56.45 5 58.5 5zM58.28 6c-1.85 0-2.77 0-3.48.36a3.3 3.3 0 0 0-1.44 1.44C53 8.5 53 9.43 53 11.28v.44c0 1.85 0 2.77.36 3.48a3.3 3.3 0 0 0 1.44 1.44c.7.36 1.63.36 3.48.36h12.44c1.85 0 2.77 0 3.48-.36a3.3 3.3 0 0 0 1.44-1.44c.36-.7.36-1.63.36-3.48v-.44c0-1.85 0-2.77-.36-3.48a3.3 3.3 0 0 0-1.44-1.44C73.5 6 72.57 6 70.72 6z" style={{ opacity: 0.35 }} />
        <path d="M54 11c0-1.4 0-2.1.27-2.63a2.5 2.5 0 0 1 1.1-1.1C55.9 7 56.6 7 58 7h13c1.4 0 2.1 0 2.64.27q.72.37 1.09 1.1C75 8.9 75 9.6 75 11v1c0 1.4 0 2.1-.27 2.64a2.5 2.5 0 0 1-1.1 1.09C73.1 16 72.4 16 71 16H58c-1.4 0-2.1 0-2.63-.27a2.5 2.5 0 0 1-1.1-1.1C54 14.1 54 13.4 54 12z" />
        <path d="M78 9.5v4.08a2.2 2.2 0 0 0 1.33-2.04A2.2 2.2 0 0 0 78 9.5" style={{ opacity: 0.35 }} />
      </svg>
    </div>
  )
}

function Shell({ children }) {
  return (
    <div className="studio">
      <div className="phone">
        <StatusBar />
        {children}
        <div className="home-indicator" />
      </div>
      <div className="demo-hint">R reset · O onboarding · ?demo=1 skips intro</div>
    </div>
  )
}

function AppInner() {
  const wallet = useWallet()
  const [tab, setTab] = useState('home')
  const [assetId, setAssetId] = useState(null)
  const [trade, setTrade] = useState(null)
  const [money, setMoney] = useState(null)
  const [viewActor, setViewActor] = useState(null)
  const [following, setFollowing] = useState(() => new Set(['lena', 'marcus', 'arjun']))
  const [onboarded, setOnboarded] = useState(() => demoMode() || localStorage.getItem('keep_onboarded') === '1')

  const completeOnboarding = (funded, handle) => {
    localStorage.setItem('keep_onboarded', '1')
    if (handle) wallet.setHandle(handle)
    if (funded) wallet.addCash(funded)
    setOnboarded(true)
  }

  const replayOnboarding = () => {
    localStorage.removeItem('keep_onboarded')
    localStorage.removeItem('keep_first_buy_used')
    wallet.reset()
    setOnboarded(false)
    setTab('home')
    setAssetId(null)
    setTrade(null)
    setMoney(null)
    setViewActor(null)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.key === 'r' || e.key === 'R') {
        wallet.reset()
        setAssetId(null); setTrade(null); setMoney(null); setViewActor(null); setTab('home')
      }
      if (e.key === 'o' || e.key === 'O') replayOnboarding()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [wallet])

  const toggleFollow = id => setFollowing(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  const overlay = trade || assetId || viewActor || money

  if (!onboarded) {
    return (
      <div className="frame">
        <Onboarding onComplete={completeOnboarding} />
      </div>
    )
  }

  const screen = {
    home: (
      <Portfolio
        onOpenAsset={setAssetId}
        onAdd={() => setMoney('add')}
        onSend={() => setMoney('send')}
        onReceive={() => setMoney('receive')}
        onBuy={() => { setTab('discover') }}
      />
    ),
    discover: <Discover onOpenAsset={setAssetId} />,
    feed: <Feed onOpenAsset={setAssetId} onOpenActor={setViewActor} following={following} onToggleFollow={toggleFollow} />,
    earn: <Earn onOpenAsset={setAssetId} onDeposit={id => setTrade({ assetId: id, side: 'buy', yield: true })} />,
    profile: <Profile onOpenActor={setViewActor} />,
  }[tab]

  return (
    <div className="frame">
      {trade ? (
        <TradeScreen
          assetId={trade.assetId}
          side={trade.side}
          yieldMode={trade.yield}
          onClose={() => setTrade(null)}
          onDone={() => setTrade(null)}
        />
      ) : assetId ? (
        <AssetPage
          assetId={assetId}
          onBack={() => setAssetId(null)}
          onTrade={side => setTrade({ assetId, side })}
        />
      ) : viewActor ? (
        <ActorProfile
          actorId={viewActor}
          following={following}
          onToggleFollow={toggleFollow}
          onBack={() => setViewActor(null)}
          onOpenAsset={id => { setViewActor(null); setAssetId(id) }}
        />
      ) : money === 'add' ? (
        <AddMoney onClose={() => setMoney(null)} />
      ) : money === 'send' ? (
        <SendMoney onClose={() => setMoney(null)} />
      ) : money === 'receive' ? (
        <ReceiveMoney onClose={() => setMoney(null)} />
      ) : (
        screen
      )}

      {!overlay && (
        <nav className="tabbar">
          {TABS.map(t => (
            <button key={t.key} className={`tab ${t.key === tab ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <t.Icon color={t.key === tab ? 'var(--pine)' : 'var(--muted)'} />
              {t.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

export default function App() {
  return (
    <WalletProvider>
      <Shell>
        <AppInner />
      </Shell>
    </WalletProvider>
  )
}

export { IconSearch, IconBack }
