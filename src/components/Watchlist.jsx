function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export default function Watchlist({
  stocks,
  market,
  minute,
  selected,
  holdings,
  cash,
  locked,
  onSelect,
  onAllocate,
}) {
  const cashPercent = Math.max(0, Math.min(100, (cash / 10000) * 100))

  return (
    <section className="watchlist" aria-label="Today's three stocks">
      <div className="remaining-cash">
        <div><span>REMAINING CASH</span><strong>{money(cash)}</strong></div>
        <div
          className="budget-track"
          role="progressbar"
          aria-label="Cash remaining from $10,000 starting budget"
          aria-valuemin="0"
          aria-valuemax="10000"
          aria-valuenow={Math.min(10000, Math.max(0, Math.round(cash)))}
        >
          <i style={{ width: `${cashPercent}%` }} />
        </div>
      </div>
      {stocks.map((ticker) => {
        const stock = market.stocks[ticker.symbol]
        const price = stock.prices[Math.max(0, minute)]
        const change = ((price / stock.prices[0]) - 1) * 100
        const holding = holdings[ticker.symbol] || { shares: 0 }
        const holdingValue = holding.shares * price
        const maxAllocation = Math.max(0, cash + holdingValue)
        const presets = [
          ['SELL ALL', 0],
          ['25%', maxAllocation * 0.25],
          ['50%', maxAllocation * 0.5],
          ['MAX', maxAllocation],
        ]

        return (
          <article key={ticker.symbol} className={`watch-card${selected === ticker.symbol ? ' watch-selected' : ''}`}>
            <div className="watch-card-topline">
              <button
                type="button"
                className="watch-card-main"
                onClick={() => onSelect(ticker.symbol)}
                aria-pressed={selected === ticker.symbol}
                title={`Show ${ticker.symbol} chart`}
              >
                <strong>{ticker.symbol}</strong>
                <span className="watch-price">${price.toFixed(2)}</span>
              </button>
              <b className={`watch-change ${change >= 0 ? 'gain' : 'loss'}`}>
                {change >= 0 ? '+' : ''}{change.toFixed(1)}%
              </b>
            </div>
            <div className="watch-allocation">
              <span>ALLOCATED</span>
              <strong>{money(holdingValue)}</strong>
            </div>
            <div className="watch-allocation-actions" aria-label={`Set ${ticker.symbol} allocation`}>
              {presets.map(([label, amount]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onAllocate(ticker.symbol, amount)}
                  disabled={locked || (label === 'SELL ALL' ? holding.shares <= 0 : maxAllocation < 1)}
                >
                  {label}
                </button>
              ))}
            </div>
          </article>
        )
      })}
    </section>
  )
}
