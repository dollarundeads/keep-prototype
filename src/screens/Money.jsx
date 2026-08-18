import { useState } from 'react'
import { fmtMoney } from '../model.js'
import { useWallet } from '../wallet.jsx'
import { IconBack, IconCheck, IconSend, IconReceive } from '../icons.jsx'
import { ActorMark } from '../marks.jsx'

function Numpad({ onPress }) {
  return (
    <div className="numpad">
      {['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(k => (
        <button key={k} className="numpad-key" onClick={() => onPress(k)}>{k}</button>
      ))}
    </div>
  )
}

function useAmount() {
  const [input, setInput] = useState('')
  const amount = parseFloat(input) || 0
  const press = k => {
    if (k === '⌫') { setInput(s => s.slice(0, -1)); return }
    if (k === '.' && input.includes('.')) return
    if (input.replace('.', '').length >= 7) return
    setInput(s => (s === '' && k === '.') ? '0.' : s + k)
  }
  const fmt = () => {
    if (!input) return '$0'
    const [int, dec] = input.split('.')
    return `$${(parseInt(int || '0', 10)).toLocaleString('en-US')}${input.includes('.') ? '.' + (dec ?? '') : ''}`
  }
  return { input, setInput, amount, press, fmt }
}

export function AddMoney({ onClose }) {
  const { addCash } = useWallet()
  const { amount, press, fmt, setInput } = useAmount()
  const [method, setMethod] = useState('apple')
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <div className="screen success-screen">
        <div className="success-icon"><IconCheck color="var(--pine)" /></div>
        <div className="success-title">{fmtMoney(amount)} added to Cash</div>
        <div className="success-sub">Available to buy stocks, gold, crypto, and yield.</div>
        <button className="action-btn primary success-done" onClick={onClose}>Done</button>
      </div>
    )
  }

  return (
    <div className="screen trade-screen">
      <div className="nav-row">
        <button className="back-btn" onClick={onClose}><IconBack /></button>
        <div className="nav-title">Add money</div>
      </div>
      <div className="trade-center">
        <div className="trade-amount">
          <div className="trade-amount-value">{fmt()}</div>
          <div className="trade-amount-sub">Deposits are free</div>
        </div>
        <div className="preset-row">
          {[50, 100, 250].map(v => (
            <button key={v} className="chip" onClick={() => setInput(String(v))}>${v}</button>
          ))}
        </div>
        <div className="card" style={{ marginTop: 16 }}>
          <div className="method-row" onClick={() => setMethod('apple')}>
            <div className="method-icon"> </div>
            <div className="row-main">
              <div className="row-name">Apple Pay</div>
              <div className="row-detail">Instant</div>
            </div>
            {method === 'apple' && <span className="pair-check">✓</span>}
          </div>
          <div className="method-row" onClick={() => setMethod('bank')}>
            <div className="method-icon">Bank</div>
            <div className="row-main">
              <div className="row-name">Bank transfer</div>
              <div className="row-detail">1–2 business days</div>
            </div>
            {method === 'bank' && <span className="pair-check">✓</span>}
          </div>
        </div>
      </div>
      <Numpad onPress={press} />
      <div className="trade-bar">
        <button
          className="action-btn primary"
          disabled={amount <= 0}
          onClick={() => { addCash(amount); setDone(true) }}
        >
          Add {amount > 0 ? fmtMoney(amount) : ''}
        </button>
      </div>
    </div>
  )
}

export function SendMoney({ onClose }) {
  const { sendCash, cashBalance, user } = useWallet()
  const { amount, press, fmt, setInput } = useAmount()
  const [to, setTo] = useState('lena.eth')
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <div className="screen success-screen">
        <div className="success-icon"><IconSend color="var(--pine)" /></div>
        <div className="success-title">Sent {fmtMoney(amount)}</div>
        <div className="success-sub">To @{to} from @{user.handle}. Network fee included.</div>
        <button className="action-btn primary success-done" onClick={onClose}>Done</button>
      </div>
    )
  }

  return (
    <div className="screen trade-screen">
      <div className="nav-row">
        <button className="back-btn" onClick={onClose}><IconBack /></button>
        <div className="nav-title">Send</div>
      </div>
      <div className="trade-center">
        <div className="handle-input-wrap" style={{ maxWidth: '100%' }}>
          <span className="handle-at">@</span>
          <input className="handle-input" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <div className="trade-amount" style={{ marginTop: 20 }}>
          <div className="trade-amount-value">{fmt()}</div>
          <div className="trade-amount-sub">Cash available {fmtMoney(cashBalance)}</div>
        </div>
        <div className="preset-row">
          {[0.25, 0.5, 1].map(v => (
            <button key={v} className="chip" onClick={() => setInput(String(+(cashBalance * v).toFixed(2)))}>
              {v === 1 ? 'Max' : `${v * 100}%`}
            </button>
          ))}
        </div>
      </div>
      <Numpad onPress={press} />
      <div className="trade-bar">
        <button
          className="action-btn primary"
          disabled={amount <= 0 || amount > cashBalance + 0.001 || !to.trim()}
          onClick={() => { sendCash(amount); setDone(true) }}
        >
          {amount > cashBalance + 0.001 ? 'Not enough Cash' : `Send to @${to}`}
        </button>
      </div>
    </div>
  )
}

const QR = [1,0,1,1,0,0,1,1, 0,1,1,0,1,0,0,1, 1,1,0,0,1,1,0,0, 0,0,1,1,0,1,1,0, 1,0,0,1,1,0,1,1, 0,1,1,0,0,1,0,1, 1,0,1,0,1,0,1,0, 0,1,0,1,1,1,0,1]

export function ReceiveMoney({ onClose }) {
  const { user } = useWallet()
  return (
    <div className="screen">
      <div className="nav-row">
        <button className="back-btn" onClick={onClose}><IconBack /></button>
        <div className="nav-title">Receive</div>
      </div>
      <div className="ob-center">
        <ActorMark handle={user.handle} color="#5EE9A4" size={52} />
        <div className="ob-title" style={{ fontSize: 22 }}>@{user.handle}</div>
        <div className="ob-tagline">Anyone on Keep can send you Cash with your username.</div>
        <div className="qr-box" aria-hidden>
          {QR.map((on, i) => <div key={i} className={`qr-cell ${on ? '' : 'off'}`} />)}
        </div>
        <div className="card" style={{ width: '100%' }}>
          <div className="method-row">
            <div className="method-icon"><IconReceive size={18} /></div>
            <div className="row-main">
              <div className="row-name">Copy address</div>
              <div className="row-detail">keep:{user.handle}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
