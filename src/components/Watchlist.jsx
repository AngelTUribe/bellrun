export default function Watchlist({ stocks, market, minute, selected, holdings, onSelect }) {
  return (
    <section className="watchlist" aria-label="Today's three locked stocks">
      {stocks.map((ticker) => {
        const stock = market.stocks[ticker.symbol]
        const price = stock.prices[Math.max(0, minute)]
        const change = ((price / stock.prices[0]) - 1) * 100
        const shares = holdings[ticker.symbol]?.shares || 0
        const samples = stock.prices.slice(0, Math.max(1, minute + 1)).filter((_, sample) => sample % Math.max(1, Math.floor((minute + 1) / 22)) === 0)
        const low = Math.min(...samples)
        const high = Math.max(...samples)
        const points = samples.map((value, sample) => `${(sample / Math.max(1, samples.length - 1)) * 56},${16 - ((value - low) / Math.max(.001, high - low)) * 14}`).join(' ')
        return (
          <button key={ticker.symbol} className={`watch-card${selected === ticker.symbol ? ' watch-selected' : ''}`} onClick={() => onSelect(ticker.symbol)} aria-pressed={selected === ticker.symbol} title={`Open ${ticker.symbol} price chart`}>
            <span className="watch-card-heading"><strong>{ticker.symbol}</strong><small className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</small></span>
            <span className="watch-card-bottom">
              <span className="watch-price">${price.toFixed(2)}{shares > 0 && <i className="holding-dot" aria-label={`Holding ${shares.toFixed(4)} shares`} />}</span>
              <svg className={`mini-sparkline ${change >= 0 ? 'sparkline-up' : 'sparkline-down'}`} viewBox="0 0 56 18" aria-hidden="true"><polyline points={points} /></svg>
            </span>
          </button>
        )
      })}
    </section>
  )
}
