export default function Watchlist({ stocks, market, minute, selected, holdings, onSelect }) {
  return (
    <section className="watchlist" aria-label="Today's three locked stocks">
      {stocks.map((ticker, index) => {
        const stock = market.stocks[ticker.symbol]
        const price = stock.prices[Math.max(0, minute)]
        const change = ((price / stock.prices[0]) - 1) * 100
        const shares = holdings[ticker.symbol]?.shares || 0
        return (
          <button key={ticker.symbol} className={`watch-card${selected === ticker.symbol ? ' watch-selected' : ''}`} onClick={() => onSelect(ticker.symbol)} aria-pressed={selected === ticker.symbol}>
            <span className="stock-index">0{index + 1}</span>
            <span className="stock-names"><strong>{ticker.symbol}</strong><small>{ticker.name}</small></span>
            <span className="stock-quotes"><strong>${price.toFixed(2)}</strong><small className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</small></span>
            {shares > 0 && <span className="holding-dot" aria-label={`Holding ${shares.toFixed(4)} shares`} />}
          </button>
        )
      })}
    </section>
  )
}
