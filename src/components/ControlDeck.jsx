function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function ControlDeck({ ticker, price, cash, shares, averagePrice, onBuy, onSell, disabled }) {
  const holdingValue = shares * price
  return (
    <section className="trade-bar" aria-label="Trade controls">
      <div className="trade-stat cash-stat">
        <span>AVAILABLE CASH</span>
        <strong>{money(cash)}</strong>
      </div>
      <div className="trade-stat holding-stat">
        <span>{ticker} HOLDING</span>
        <strong>{shares ? money(holdingValue) : 'No shares yet'}</strong>
        {shares > 0 && <small>{shares.toFixed(4)} shares · avg {money(averagePrice)}</small>}
      </div>
      <div className="trade-actions buy-actions">
        <span>BUY {ticker}</span>
        <div>
          <button onClick={() => onBuy(.25)} disabled={disabled || cash < 1}>Buy 25%</button>
          <button onClick={() => onBuy(.5)} disabled={disabled || cash < 1}>Buy 50%</button>
          <button className="max-action" onClick={() => onBuy(1)} disabled={disabled || cash < 1}>Buy Max</button>
        </div>
      </div>
      <div className="trade-actions sell-actions">
        <span>SELL {ticker}</span>
        <div>
          <button onClick={() => onSell(.5)} disabled={disabled || shares <= 0}>Sell 50%</button>
          <button className="sell-all-action" onClick={() => onSell(1)} disabled={disabled || shares <= 0}>Sell All</button>
        </div>
      </div>
    </section>
  )
}
