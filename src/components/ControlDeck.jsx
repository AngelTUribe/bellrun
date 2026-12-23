import { useState } from 'react'

function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function ControlDeck({
  ticker,
  price,
  cash,
  portfolioValue,
  shares,
  averagePrice,
  locked,
  disabled,
  onAllocate,
  onSell,
  onLockTrades,
}) {
  const holdingValue = shares * price
  const maxAllocation = Math.max(0, cash + holdingValue)
  const [allocationDraft, setAllocationDraft] = useState(holdingValue)
  const allocation = Math.min(allocationDraft, maxAllocation)
  const cashPercent = Math.max(0, Math.min(100, cash / 10000 * 100))

  return (
    <section className="trade-bar" aria-label="Trade controls">
      <div className="trade-budget">
        <div><span>AVAILABLE CASH</span><strong>{money(cash)}</strong></div>
        <div className="budget-track" role="progressbar" aria-label="Cash remaining" aria-valuemin="0" aria-valuemax="10000" aria-valuenow={Math.round(cash)}>
          <i style={{ width: `${cashPercent}%` }} />
        </div>
        <small>$10,000 DAY BUDGET · {money(portfolioValue)} PORTFOLIO</small>
      </div>

      <div className="trade-position">
        <div>
          <span>{ticker} POSITION</span>
          <strong>{shares ? money(holdingValue) : 'No shares yet'}</strong>
          {shares > 0 && <small>{shares.toFixed(4)} shares · avg {money(averagePrice)}</small>}
        </div>
        <div className="trade-actions sell-actions">
          <button onClick={() => onSell(.5)} disabled={disabled || locked || shares <= 0}>Sell ½</button>
          <button className="sell-all-action" onClick={() => onSell(1)} disabled={disabled || locked || shares <= 0}>Sell all</button>
        </div>
      </div>

      <div className="allocation-slider">
        <label htmlFor="allocation-slider"><span>SET {ticker} TARGET</span><strong>{money(allocation)}</strong></label>
        <input
          id="allocation-slider"
          type="range"
          min="0"
          max={Math.max(maxAllocation, 100)}
          step="100"
          value={allocation}
          onChange={(event) => setAllocationDraft(Number(event.target.value))}
          disabled={disabled || locked}
        />
        <button
          type="button"
          className="allocation-apply"
          onClick={() => onAllocate(ticker, allocation)}
          disabled={disabled || locked || Math.abs(allocation - holdingValue) < 1}
        >
          Apply allocation
        </button>
      </div>

      <button
        type="button"
        className={`lock-trades-button${locked ? ' is-locked' : ''}`}
        onClick={onLockTrades}
        disabled={disabled || locked}
      >
        {locked ? 'TRADES LOCKED · RIDING' : 'LOCK TRADES · RIDE ELEVATOR'}
      </button>
    </section>
  )
}
