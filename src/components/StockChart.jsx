import { useState } from 'react'
import { SESSION_MINUTES, marketTime } from '../utils/marketData.js'

function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function StockChart({ stock, minute, title = stock.symbol, changePercents, hidePrice = false }) {
  const [hoverMinute, setHoverMinute] = useState(null)
  const prices = stock.prices.slice(0, Math.max(1, minute + 1))
  const currentPrice = prices[prices.length - 1]
  const change = changePercents?.[minute] ?? ((currentPrice / stock.prices[0]) - 1) * 100
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const padding = Math.max((high - low) * .16, high * .003)
  const min = low - padding
  const max = high + padding
  const plot = { left: 30, right: 770, top: 22, bottom: 220 }
  const x = (index) => plot.left + index / (SESSION_MINUTES - 1) * (plot.right - plot.left)
  const y = (price) => plot.bottom - (price - min) / (max - min) * (plot.bottom - plot.top)
  const path = prices.map((price, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(price).toFixed(1)}`).join(' ')
  const area = `${path} L${x(prices.length - 1)},${plot.bottom} L${plot.left},${plot.bottom} Z`
  const color = change >= 0 ? '#34c77b' : '#e05252'
  const hoveredMinute = hoverMinute === null ? null : Math.min(minute, hoverMinute)
  const hoveredPrice = hoveredMinute === null ? 0 : stock.prices[hoveredMinute]
  const hoveredChange = hoveredMinute === null
    ? 0
    : changePercents?.[hoveredMinute] ?? ((hoveredPrice / stock.prices[0]) - 1) * 100
  const hoveredX = hoveredMinute === null ? 0 : x(hoveredMinute)
  const hoveredY = hoveredMinute === null ? 0 : y(hoveredPrice)

  function updateHover(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const svgX = ((event.clientX - bounds.left) / bounds.width) * 800
    const progress = Math.max(0, Math.min(1, (svgX - plot.left) / (plot.right - plot.left)))
    setHoverMinute(Math.round(progress * (SESSION_MINUTES - 1)))
  }

  return (
    <section className="chart-card" aria-label={`${title} price chart`}>
      <header className="chart-heading">
        <span className="chart-ticker">{title}</span>
        <div className="chart-current">
          {!hidePrice && <strong>{money(currentPrice)}</strong>}
          <span className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</span>
        </div>
      </header>
      <div className="chart-svg-wrap">
        <svg
          className="price-chart"
          viewBox="0 0 800 258"
          role="img"
          aria-label={`${title} performance through ${marketTime(minute)}`}
          onPointerMove={updateHover}
          onPointerLeave={() => setHoverMinute(null)}
        >
          {[0, 1, 2].map((step) => {
            const price = max - (max - min) * step / 2
            return <line key={step} x1={plot.left} x2={plot.right} y1={y(price)} y2={y(price)} className="chart-gridline" />
          })}
          <path d={area} fill={color} fillOpacity=".1" />
          <path d={path} fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          {hoverMinute !== null && (
            <g className="chart-hover-mark">
              <line x1={hoveredX} x2={hoveredX} y1={plot.top} y2={plot.bottom} />
              <circle cx={hoveredX} cy={hoveredY} r="6" />
            </g>
          )}
          <text x={plot.left} y="246" textAnchor="start" className="axis-label">9:30 AM</text>
          <text x={plot.right} y="246" textAnchor="end" className="axis-label">4:00 PM</text>
        </svg>
        {hoverMinute !== null && (
          <div
            className="chart-hover-tooltip"
            style={{ left: `${Math.max(12, Math.min(88, (hoveredX / 800) * 100))}%` }}
          >
            <strong>{marketTime(hoveredMinute)}</strong>
            {!hidePrice && <span>{money(hoveredPrice)}</span>}
            <b className={hoveredChange >= 0 ? 'gain' : 'loss'}>
              {hoveredChange >= 0 ? '+' : ''}
              {hoveredChange.toFixed(1)}%
            </b>
          </div>
        )}
      </div>
    </section>
  )
}
