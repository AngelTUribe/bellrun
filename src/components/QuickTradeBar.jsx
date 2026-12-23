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
}) {
  const holdingValue = (holding?.shares || 0) * price
  const maximum = Math.max(0, cash + holdingValue)
  const [draft, setDraft] = useState(null)
  const allocation = Math.min(
    maximum,
    draft?.symbol === stock.symbol ? draft.value : holdingValue,
  )

  function applyPreset(fraction) {
    onAllocate(stock.symbol, maximum * fraction)
    setDraft(null)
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
        <label htmlFor={`quick-allocation-${stock.symbol}`}>
          <span>{stock.symbol} ALLOCATION</span>
          <strong>{money(allocation)}</strong>
        </label>
        <input
          id={`quick-allocation-${stock.symbol}`}
          type="range"
          min="0"
          max={Math.round(maximum)}
          step="100"
          value={Math.round(allocation)}
          disabled={locked || maximum < 1}
          onChange={(event) => setDraft({ symbol: stock.symbol, value: Number(event.target.value) })}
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
