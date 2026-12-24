import { useState } from 'react'

function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export default function QuickTradeBar({
  stock,
  price,
  holding,
  cash,
  locked,
  onAllocate,
  onSell,
  onFocusStock,
  mobileLayout = false,
}) {
  const holdingValue = (holding?.shares || 0) * price
  const maximum = Math.max(0, cash + holdingValue)
  const [draft, setDraft] = useState(null)
  const inputId = `${mobileLayout ? 'mobile-' : ''}quick-allocation-${stock.symbol}`
  const allocation = Math.min(
    maximum,
    draft?.symbol === stock.symbol ? draft.value : holdingValue,
  )

  function applyPreset(fraction) {
    onAllocate(stock.symbol, maximum * fraction)
    setDraft(null)
  }

  function applyDraft() {
    if (draft?.symbol !== stock.symbol) return
    onAllocate(stock.symbol, allocation)
    setDraft(null)
  }

  if (mobileLayout) {
    return (
      <section className="quick-trade-bar mobile-quick-trade-bar" aria-label={`Quick trade ${stock.symbol}`}>
        <div className="mobile-position-readout">
          <span>{stock.symbol} POSITION: {holdingValue > 0 ? money(holdingValue) : 'No shares yet'}</span>
          <strong>TARGET {money(allocation)}</strong>
        </div>
        <div className="quick-trade-actions" aria-label="Allocation and sell actions">
          <button
            type="button"
            className="quick-trade-sell"
            disabled={locked || !holding?.shares}
            onClick={() => {
              onAllocate(stock.symbol, 0)
              setDraft(null)
            }}
          >
            SELL ALL
          </button>
          <button
            type="button"
            className="quick-trade-sell"
            disabled={locked || !holding?.shares}
            onClick={() => onSell(stock.symbol, 0.5)}
          >
            SELL ½
          </button>
          {[['25%', .25], ['50%', .5], ['MAX', 1]].map(([label, fraction]) => (
            <button
              key={label}
              type="button"
              disabled={locked || maximum < 1}
              onClick={() => applyPreset(fraction)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="quick-trade-slider mobile-quick-trade-slider">
          <input
            id={inputId}
            type="range"
            min="0"
            max={Math.round(maximum)}
            step="100"
            value={Math.round(allocation)}
            disabled={locked || maximum < 1}
            aria-label={`${stock.symbol} target allocation`}
            aria-valuetext={money(allocation)}
            onChange={(event) => setDraft({ symbol: stock.symbol, value: Number(event.target.value) })}
            onPointerUp={applyDraft}
            onKeyUp={applyDraft}
          />
        </div>
      </section>
    )
  }

  return (
    <section className="quick-trade-bar" aria-label={`Quick trade ${stock.symbol}`}>
      <div className="quick-trade-actions" aria-label="Allocation presets and sell actions">
        {[['25%', 0.25], ['50%', 0.5], ['MAX', 1]].map(([label, fraction]) => (
          <button
            key={label}
            type="button"
            disabled={locked || maximum < 1}
            onClick={() => applyPreset(fraction)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="quick-trade-sell"
          disabled={locked || !holding?.shares}
          onClick={() => onSell(stock.symbol, 0.5)}
        >
          SELL ½
        </button>
        <button
          type="button"
          className="quick-trade-sell"
          disabled={locked || !holding?.shares}
          onClick={() => onSell(stock.symbol, 1)}
        >
          SELL ALL
        </button>
      </div>
      <div className="quick-trade-slider">
        <label htmlFor={inputId}>
          <span>{stock.symbol} ALLOCATION</span>
          <strong>{money(allocation)}</strong>
        </label>
        <input
          id={inputId}
          type="range"
          min="0"
          max={Math.round(maximum)}
          step="100"
          value={Math.round(allocation)}
          disabled={locked || maximum < 1}
          onChange={(event) => {
            const value = Number(event.target.value)
            if (value > 0) onFocusStock?.(stock.symbol)
            setDraft({ symbol: stock.symbol, value })
          }}
        />
        <button
          type="button"
          className="quick-trade-apply"
          disabled={locked || Math.abs(allocation - holdingValue) < 1}
          onClick={() => {
            onAllocate(stock.symbol, allocation)
            setDraft(null)
          }}
        >
          BUY / UPDATE
        </button>
      </div>
    </section>
  )
}
