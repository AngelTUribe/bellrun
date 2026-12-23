import { levelPrice } from '../utils/marketData.js'

function linePath(values, xFor, yFor) {
  return values.map((price, index) => `${index ? 'L' : 'M'}${xFor(index).toFixed(2)},${yFor(price).toFixed(2)}`).join(' ')
}

export default function StockChart({ stock, minute, position }) {
  const currentMinute = Math.max(0, minute)
  const prices = stock.prices.slice(0, currentMinute + 1)
  const vwap = stock.vwap.slice(0, currentMinute + 1)
  const positionPrices = position ? [
    position.entryPrice,
    position.stop ? levelPrice(position, -position.stop) : null,
    position.target ? levelPrice(position, position.target) : null,
  ].filter((price) => price !== null) : []
  const allValues = [...prices, ...vwap, ...positionPrices]
  const rawMin = Math.min(...allValues)
  const rawMax = Math.max(...allValues)
  const padding = Math.max((rawMax - rawMin) * 0.14, rawMax * 0.002)
  const low = rawMin - padding
  const high = rawMax + padding
  const plot = { left: 18, right: 724, top: 20, bottom: 242 }
  const xFor = (index) => plot.left + (index / Math.max(1, SESSION_END(currentMinute))) * (plot.right - plot.left)
  const yFor = (price) => plot.bottom - ((price - low) / (high - low)) * (plot.bottom - plot.top)
  const pricePath = linePath(prices, xFor, yFor)
  const vwapPath = linePath(vwap, xFor, yFor)
  const areaPath = prices.length ? `${pricePath} L${xFor(prices.length - 1)},${plot.bottom} L${plot.left},${plot.bottom} Z` : ''
  const currentPrice = prices[prices.length - 1]
  const change = currentPrice - stock.prices[0]
  const color = change >= 0 ? '#22c55e' : '#ef4444'
  const gradientId = `chart-fill-${stock.symbol}`
  const volumeMax = Math.max(1, ...stock.volumes.slice(0, currentMinute + 1))
  const volumeBars = stock.volumes.slice(0, currentMinute + 1).filter((_, index) => index % 4 === 0)
  const xLabel = (index) => {
    if (index >= 389) return '4:00'
    const total = 570 + Math.round(index / 389 * 389)
    const hour = Math.floor(total / 60) % 12 || 12
    const minutePart = String(total % 60).padStart(2, '0')
    return `${hour}:${minutePart}`
  }
  const tickIndexes = currentMinute < 4
    ? Array.from({ length: currentMinute + 1 }, (_, index) => index)
    : [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(currentMinute * fraction))
  const tradeLines = position ? [
    { label: 'ENTRY', price: position.entryPrice, color: '#91a4ff', dash: '4 4' },
    position.stop && { label: 'STOP', price: levelPrice(position, -position.stop), color: '#ef4444', dash: '5 4' },
    position.target && { label: 'TARGET', price: levelPrice(position, position.target), color: '#22c55e', dash: '5 4' },
  ].filter(Boolean) : []

  return (
    <section className="chart-card" aria-label={`${stock.symbol} live price chart`}>
      <div className="chart-heading">
        <div><span className="chart-ticker">{stock.symbol}</span><span className="chart-subtitle">TODAY’S PRICE</span></div>
        <div className="chart-current"><strong>${currentPrice.toFixed(2)}</strong><span className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{((change / stock.prices[0]) * 100).toFixed(2)}% today</span></div>
      </div>
      <div className="chart-svg-wrap">
        <svg className="price-chart" viewBox="0 0 800 306" role="img" aria-label={`${stock.symbol} price chart, current price ${currentPrice.toFixed(2)} dollars`}>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".24" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
          </defs>
          {[0, 1, 2, 3].map((step) => {
            const price = high - ((high - low) * step / 3)
            const y = yFor(price)
            return <g key={step}><line x1={plot.left} x2={plot.right} y1={y} y2={y} className="chart-gridline" /><text x="790" y={y + 3} textAnchor="end" className="axis-label">${price.toFixed(2)}</text></g>
          })}
          {volumeBars.map((volume, index) => {
            const originalIndex = index * 4
            const x = xFor(originalIndex)
            const barHeight = (volume / volumeMax) * 34
            return <rect key={originalIndex} x={x} y={280 - barHeight} width="2.4" height={barHeight} rx="1" className="volume-bar" />
          })}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={vwapPath} className="vwap-line" />
          {tradeLines.map((line) => {
            const y = yFor(line.price)
            return <g key={line.label}><line x1={plot.left} x2={plot.right} y1={y} y2={y} stroke={line.color} strokeWidth="1.3" strokeDasharray={line.dash} opacity=".9" /><text x={plot.right - 4} y={y - 5} textAnchor="end" fill={line.color} className="trade-line-label">{line.label} ${line.price.toFixed(2)}</text></g>
          })}
          <path d={pricePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={xFor(prices.length - 1)} cy={yFor(currentPrice)} r="4" fill={color} className="chart-current-dot" />
          {tickIndexes.map((index, tick) => {
            const fraction = tick / Math.max(1, tickIndexes.length - 1)
            return <text key={`${index}-${tick}`} x={plot.left + (plot.right - plot.left) * fraction} y="300" textAnchor={tick === 0 ? 'start' : tick === tickIndexes.length - 1 ? 'end' : 'middle'} className="axis-label">{xLabel(index)}</text>
          })}
        </svg>
      </div>
      <div className="chart-legend"><span><i className="legend-price" />PRICE</span><span><i className="legend-vwap" />VWAP</span><span><i className="legend-volume" />VOLUME</span>{position && <span><i className="legend-entry" />ENTRY / ORDERS</span>}</div>
    </section>
  )
}

function SESSION_END(minute) {
  return Math.max(1, minute)
}
