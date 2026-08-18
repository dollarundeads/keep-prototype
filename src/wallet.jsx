import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import seed from '../data/holdings.json'
import { assetById, buildPortfolio, priceOf } from './model.js'

const WalletCtx = createContext(null)

function clonePositions(list = seed.positions) {
  return list.map(p => ({
    ...p,
    token_ids: p.token_ids ? [...p.token_ids] : undefined,
  }))
}

function spendFrom(next, usd) {
  let left = usd
  const order = ['usdc', 'usdt', 'eurc']
  for (const id of order) {
    if (left <= 0) break
    const i = next.findIndex(p => p.asset_id === id)
    if (i < 0) continue
    const px = priceOf(id).price || 1
    const avail = next[i].quantity * px
    const take = Math.min(avail, left)
    const qty = next[i].quantity - take / px
    left -= take
    if (qty <= 1e-8) next.splice(i, 1)
    else next[i] = { ...next[i], quantity: qty }
  }
  return left
}

function addQty(next, assetId, delta, extra = {}) {
  const i = next.findIndex(p => p.asset_id === assetId && !p.token_ids)
  if (i === -1) {
    if (delta <= 0) return
    next.push({ asset_id: assetId, quantity: delta, ...extra })
    return
  }
  const q = (next[i].quantity || 0) + delta
  if (q <= 1e-8) next.splice(i, 1)
  else next[i] = { ...next[i], quantity: q, ...extra }
}

export function WalletProvider({ children }) {
  const [positions, setPositions] = useState(() => clonePositions())
  const [handle, setHandle] = useState(seed.user.handle)

  const reset = useCallback(() => {
    setPositions(clonePositions())
    setHandle(seed.user.handle)
  }, [])

  const cashBalance = useMemo(() => positions
    .filter(p => assetById[p.asset_id]?.category === 'cash')
    .reduce((s, p) => s + p.quantity * (priceOf(p.asset_id).price || 1), 0), [positions])

  const addCash = useCallback((usd) => {
    setPositions(prev => {
      const next = clonePositions(prev)
      addQty(next, 'usdc', usd)
      return next
    })
  }, [])

  const spendCash = useCallback((usd) => {
    setPositions(prev => {
      const next = clonePositions(prev)
      const left = spendFrom(next, usd)
      return left > 0.02 ? prev : next
    })
  }, [])

  const buy = useCallback(({ assetId, qty, cost }) => {
    setPositions(prev => {
      const next = clonePositions(prev)
      const left = spendFrom(next, cost)
      if (left > 0.02) return prev
      addQty(next, assetId, qty)
      return next
    })
  }, [])

  const sell = useCallback(({ assetId, usd, qty }) => {
    setPositions(prev => {
      const next = clonePositions(prev)
      addQty(next, assetId, -qty)
      addQty(next, 'usdc', usd)
      return next
    })
  }, [])

  const sendCash = useCallback((usd) => {
    setPositions(prev => {
      const next = clonePositions(prev)
      const left = spendFrom(next, usd)
      return left > 0.02 ? prev : next
    })
  }, [])

  const depositYield = useCallback(({ assetId, usd, apy }) => {
    const px = priceOf(assetId).price || 1
    setPositions(prev => {
      const next = clonePositions(prev)
      const left = spendFrom(next, usd)
      if (left > 0.02) return prev
      addQty(next, assetId, usd / px, { apy })
      return next
    })
  }, [])

  const portfolio = useMemo(() => buildPortfolio(positions, { ...seed.user, handle }), [positions, handle])

  const value = {
    user: { ...seed.user, handle },
    setHandle,
    positions,
    cashBalance,
    portfolio,
    addCash,
    spendCash,
    buy,
    sell,
    sendCash,
    depositYield,
    reset,
    region: seed.user.region,
  }

  return <WalletCtx.Provider value={value}>{children}</WalletCtx.Provider>
}

export function useWallet() {
  const ctx = useContext(WalletCtx)
  if (!ctx) throw new Error('useWallet outside provider')
  return ctx
}
