function Sparkline({ values, positive, id }) {
  if (!values.length) return null
  const width = 100
  const height = 32
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map((value, index) => {
    const x = (index / Math.max(1, values.length - 1)) * width
    const y = height - ((value - min) / range) * (height - 4) - 2
    return `${x},${y}`
  }).join(' ')
  const color = positive ? '#22c55e' : '#ef4444'
  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs><linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".24" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={`0,${height} ${points} ${width},${height}`} fill={`url(#spark-${id})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export default function Watchlist({ stocks, market, minute, selected, positions, onSelect }) {
  return (
    <section className="watchlist" aria-label="Stock watchlist">
      {stocks.map((ticker) => {
        const stock = market.stocks[ticker.symbol]
        const index = Math.max(0, minute)
        const price = stock.prices[index]
        const change = ((price / stock.prices[0]) - 1) * 100
        const position = positions[ticker.symbol]
        const values = stock.prices.slice(Math.max(0, index - 45), index + 1)
        return (
          <button key={ticker.symbol} className={`watch-card${selected === ticker.symbol ? ' watch-selected' : ''}`} onClick={() => onSelect(ticker.symbol)} aria-pressed={selected === ticker.symbol}>
            <div className="watch-top"><strong>{ticker.symbol}</strong>{position && <span className={`position-badge ${position.direction}`}>{position.direction === 'long' ? 'LONG' : 'SHORT'}</span>}</div>
            <div className="watch-name">{ticker.name}</div>
            <Sparkline values={values} positive={change >= 0} id={ticker.symbol} />
            <div className="watch-price">${price.toFixed(2)}</div>
            <div className={`watch-change ${change >= 0 ? 'gain' : 'loss'}`}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</div>
            {position && (position.stop || position.target) && <div className="watch-protection">{position.stop && 'STOP'}{position.stop && position.target && ' · '}{position.target && 'TARGET'}</div>}
          </button>
        )
      })}
    </section>
  )
}
