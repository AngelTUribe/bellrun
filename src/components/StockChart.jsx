import { SESSION_MINUTES, marketTime } from '../utils/marketData.js'

export default function StockChart({ stock, minute, shares, averagePrice }) {
  const prices = stock.prices.slice(0, Math.max(1, minute + 1))
  const currentPrice = prices[prices.length - 1]
  const change = ((currentPrice / stock.prices[0]) - 1) * 100
  const values = averagePrice ? [...prices, averagePrice] : prices
  const low = Math.min(...values)
  const high = Math.max(...values)
  const padding = Math.max((high - low) * .16, high * .003)
  const min = low - padding
  const max = high + padding
  const plot = { left: 48, right: 750, top: 24, bottom: 220 }
  const x = (index) => plot.left + index / (SESSION_MINUTES - 1) * (plot.right - plot.left)
  const y = (price) => plot.bottom - (price - min) / (max - min) * (plot.bottom - plot.top)
  const path = prices.map((price, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(price).toFixed(1)}`).join(' ')
  const area = `${path} L${x(prices.length - 1)},${plot.bottom} L${plot.left},${plot.bottom} Z`
  const samples = [0, 1, 2, 3].map((step) => max - (max - min) * step / 3)
  const color = change >= 0 ? '#38ef7d' : '#ff4d6d'

  return (
    <section className="chart-card" aria-label={`${stock.symbol} price chart`}>
      <header className="chart-heading">
        <div><span className="chart-ticker">{stock.symbol}</span><span className="chart-subtitle">{stock.name} · DAILY PRICE</span></div>
        <div className="chart-current"><strong>${currentPrice.toFixed(2)}</strong><span className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</span></div>
      </header>
      <div className="chart-svg-wrap">
        <svg className="price-chart" viewBox="0 0 800 258" role="img" aria-label={`${stock.symbol} price chart through ${marketTime(minute)}`}>
          <defs><pattern id="chart-dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#657092" /></pattern></defs>
          <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} fill="url(#chart-dots)" opacity=".34" />
          {samples.map((price, index) => <g key={index}><line x1={plot.left} x2={plot.right} y1={y(price)} y2={y(price)} className="chart-gridline" /><text x="40" y={y(price) + 4} textAnchor="end" className="axis-label">${price.toFixed(2)}</text></g>)}
          <path d={area} fill={color} fillOpacity=".08" />
          {shares > 0 && <g><line x1={plot.left} x2={plot.right} y1={y(averagePrice)} y2={y(averagePrice)} className="average-line" /><rect x={plot.right - 82} y={y(averagePrice) - 16} width="82" height="14" fill="#212641" /><text x={plot.right - 5} y={y(averagePrice) - 6} textAnchor="end" className="average-label">AVG ${averagePrice.toFixed(2)}</text></g>}
          <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="miter" strokeLinecap="square" />
          <rect x={x(prices.length - 1) - 3} y={y(currentPrice) - 3} width="6" height="6" fill={color} />
          {[0, 97, 194, 291, 389].map((index) => <text key={index} x={x(index)} y="246" textAnchor={index === 0 ? 'start' : index === 389 ? 'end' : 'middle'} className="axis-label">{index === 389 ? '4:00 PM' : marketTime(index)}</text>)}
        </svg>
      </div>
    </section>
  )
}
