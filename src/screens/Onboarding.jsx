import { useEffect, useState } from 'react'
import feed from '../../data/feed.json'
import { IconCheck } from '../icons.jsx'

const TAKEN = new Set(Object.values(feed.actors).map(a => a.handle.toLowerCase()))

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState('welcome')
  const [funded, setFunded] = useState(0)
  const [handle, setHandle] = useState('jordan')
  const [referral, setReferral] = useState('')

  const handleClean = handle.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')
  const handleOk = handleClean.length >= 3 && !TAKEN.has(handleClean)

  useEffect(() => {
    if (step === 'creating') {
      const t = setTimeout(() => setStep('handle'), 1400)
      return () => clearTimeout(t)
    }
  }, [step])

  if (step === 'welcome') {
    return (
      <div className="screen ob-screen">
        <div className="ob-center">
          <div className="ob-logo">K</div>
          <div className="ob-title">Keep</div>
          <div className="ob-tagline">
            Stocks, gold, crypto and yield — one app.<br />Your money, your keys.
          </div>
        </div>
        <div className="ob-actions">
          <button className="ob-btn ob-btn-apple" onClick={() => setStep('creating')}>Continue with Apple</button>
          <button className="ob-btn ob-btn-google" onClick={() => setStep('creating')}>Continue with Google</button>
          <p className="fee-note" style={{ textAlign: 'center' }}>
            No seed phrase. No ID needed to start.
          </p>
        </div>
      </div>
    )
  }

  if (step === 'creating') {
    return (
      <div className="screen ob-screen">
        <div className="ob-center">
          <div className="ob-spinner" />
          <div className="ob-title" style={{ fontSize: 21 }}>Creating your wallet…</div>
          <div className="ob-tagline">
            Keys are generated on this device — only you control them.<br />
            Region detected: Netherlands
          </div>
        </div>
      </div>
    )
  }

  if (step === 'handle') {
    return (
      <div className="screen ob-screen">
        <div className="ob-center">
          <div className="ob-title" style={{ fontSize: 22 }}>Choose your username</div>
          <div className="ob-tagline">This is how people find and follow you.</div>
          <div className="handle-input-wrap">
            <span className="handle-at">@</span>
            <input
              className="handle-input"
              value={handle}
              onChange={e => setHandle(e.target.value)}
              autoCapitalize="none"
              spellCheck="false"
            />
            <span className={`handle-status ${handleOk ? 'pos' : 'neg'}`}>
              {handle.trim() === '' ? '' : handleOk ? '✓' : handleClean.length < 3 ? 'too short' : 'taken'}
            </span>
          </div>
          <input
            className="search-input handle-referral"
            placeholder="Referral code (optional)"
            value={referral}
            onChange={e => setReferral(e.target.value)}
          />
        </div>
        <div className="ob-actions">
          <button
            className="ob-btn ob-btn-primary"
            disabled={!handleOk}
            onClick={() => setStep('fund')}
          >Continue</button>
        </div>
      </div>
    )
  }

  if (step === 'fund') {
    return (
      <div className="screen ob-screen">
        <div className="ob-center">
          <div className="success-icon"><IconCheck color="var(--pine)" size={26} /></div>
          <div className="ob-title" style={{ fontSize: 21 }}>Your wallet is ready</div>
          <div className="ob-tagline">Add money to make your first buy — it’s free.</div>
          <div className="preset-row" style={{ marginTop: 22 }}>
            {[20, 50, 100].map(v => (
              <button key={v} className={`chip ${funded === v ? 'active' : ''}`} onClick={() => setFunded(v)}>${v}</button>
            ))}
          </div>
        </div>
        <div className="ob-actions">
          <button
            className="ob-btn ob-btn-apple"
            disabled={!funded}
            onClick={() => setStep('ready')}
          >Add ${funded || '—'} with Apple Pay</button>
          <button className="ob-skip" onClick={() => { setFunded(0); setStep('ready') }}>I’ll do this later</button>
          <p className="fee-note" style={{ textAlign: 'center' }}>
            Cash-outs to a bank use partners that may ask for ID later — buying and holding never does.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="screen ob-screen">
      <div className="ob-center">
        <div className="success-icon"><IconCheck color="var(--pine)" /></div>
        <div className="ob-title" style={{ fontSize: 22 }}>
          {funded ? `$${funded} added to Cash` : 'You’re all set'}
        </div>
        <div className="ob-tagline">
          Your first buy is <b>fee-free</b>. Stocks, gold, crypto —<br />find anything by its real name.
        </div>
      </div>
      <div className="ob-actions">
        <button className="ob-btn ob-btn-primary" onClick={() => onComplete(funded, handleClean)}>Start exploring</button>
      </div>
    </div>
  )
}
