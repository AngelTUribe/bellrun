function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

function sparkline(stock, minute, change) {
  const samples = stock.prices.slice(0, Math.max(1, minute + 1)).filter((_, sample) => (
    sample % Math.max(1, Math.floor((minute + 1) / 30)) === 0
  ))
  const low = Math.min(...samples)
  const high = Math.max(...samples)
  const points = samples.map((value, index) => (
    `${(index / Math.max(1, samples.length - 1)) * 92},${22 - ((value - low) / Math.max(.001, high - low)) * 18}`
  )).join(' ')

  return (
    <svg className={`mini-sparkline ${change >= 0 ? 'sparkline-up' : 'sparkline-down'}`} viewBox="0 0 92 24" aria-hidden="true">
      <polyline points={points} />
    </svg>
  )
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
  onEvenSplit,
}) {
  return (
    <section className="watchlist" aria-label="Today's three stocks">
      <div className="watchlist-heading">
        <span>THREE DAILY STOCKS</span>
        <button type="button" onClick={onEvenSplit} disabled={locked || cash < 1}>EVEN SPLIT</button>
      </div>
      {stocks.map((ticker) => {
        const stock = market.stocks[ticker.symbol]
        const price = stock.prices[Math.max(0, minute)]
        const change = ((price / stock.prices[0]) - 1) * 100
        const holding = holdings[ticker.symbol] || { shares: 0, averagePrice: 0 }
        const holdingValue = holding.shares * price
        const maxAllocation = cash + holdingValue

        return (
          <article key={ticker.symbol} className={`watch-card${selected === ticker.symbol ? ' watch-selected' : ''}`}>
            <button
              type="button"
              className="watch-card-main"
              onClick={() => onSelect(ticker.symbol)}
              aria-pressed={selected === ticker.symbol}
              title={`Open ${ticker.symbol} price chart`}
            >
              <span className="watch-card-heading">
                <span><strong>{ticker.symbol}</strong><small>{stock.name}</small></span>
                <b className={`watch-change ${change >= 0 ? 'gain' : 'loss'}`}>{change >= 0 ? '▲ +' : '▼ '}{Math.abs(change).toFixed(2)}%</b>
              </span>
              <span className="watch-card-bottom">
                <strong className="watch-price">${price.toFixed(2)}</strong>
                {sparkline(stock, minute, change)}
              </span>
              <span className="watch-position">
                {holding.shares > 0
                  ? `${holding.shares.toFixed(3)} shares · ${money(holdingValue)}`
                  : 'No position yet'}
              </span>
            </button>
            <div className="watch-allocation-actions" aria-label={`Allocate cash to ${ticker.symbol}`}>
              {[
                ['$0', 0],
                ['$2.5K', 2500],
                ['$5K', 5000],
                ['MAX', maxAllocation],
              ].map(([label, amount]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onAllocate(ticker.symbol, amount)}
                  disabled={locked || (amount > 0 && cash < 1) || (amount === 0 && holding.shares <= 0)}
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
