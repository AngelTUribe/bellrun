import { useState } from 'react'
import StockChart from './StockChart.jsx'
import { SESSION_MINUTES, STARTING_BALANCE, marketTime } from '../utils/marketData.js'

const PLOT = { left: 74, right: 870, top: 28, bottom: 268 }

function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

function PortfolioValueChart({ session }) {
  const history = session.history?.length
    ? session.history.slice(0, session.minute + 1)
    : [{ minute: 0, portfolio: STARTING_BALANCE }]
  const values = history.map((entry) => entry.portfolio)
  const low = Math.min(...values, STARTING_BALANCE)
  const high = Math.max(...values, STARTING_BALANCE)
  const padding = Math.max((high - low) * .16, 10)
  const min = low - padding
  const max = high + padding
  const y = (value) => PLOT.bottom - ((value - min) / (max - min)) * (PLOT.bottom - PLOT.top)
  const path = history.map((entry, index) => {
    const x = PLOT.left + entry.minute / (SESSION_MINUTES - 1) * (PLOT.right - PLOT.left)
    return `${index ? 'L' : 'M'}${x.toFixed(1)},${y(entry.portfolio).toFixed(1)}`
  }).join(' ')
  const currentValue = values[values.length - 1]
  const change = currentValue - STARTING_BALANCE
  const color = change >= 0 ? '#34c77b' : '#e05252'
  const area = `${path} L${PLOT.left + session.minute / (SESSION_MINUTES - 1) * (PLOT.right - PLOT.left)},${PLOT.bottom} L${PLOT.left},${PLOT.bottom} Z`

  return (
    <section className="chart-card portfolio-chart-card" aria-label="Total portfolio chart">
      <header className="chart-heading">
        <div><span className="chart-ticker">TOTAL PORTFOLIO</span><span className="chart-subtitle">Account value · market day</span></div>
        <div className="chart-current"><strong>{money(currentValue)}</strong><span className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : '−'}{money(Math.abs(change))}</span></div>
      </header>
      <div className="chart-svg-wrap portfolio-chart-svg-wrap">
        <svg className="price-chart portfolio-price-chart" viewBox="0 0 900 320" role="img" aria-label={`Portfolio value through ${marketTime(session.minute)}`}>
          {[0, 1, 2, 3, 4].map((step) => {
            const value = max - (max - min) * step / 4
            return (
              <g key={step}>
                <line x1={PLOT.left} x2={PLOT.right} y1={y(value)} y2={y(value)} className="chart-gridline" />
                <text x={PLOT.left - 8} y={y(value) + 5} textAnchor="end" className="axis-label">{money(value)}</text>
              </g>
            )
          })}
          <path d={area} fill={color} fillOpacity=".12" />
          <path d={path} fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          {[0, 97, 194, 291, 389].map((minute) => {
            const x = PLOT.left + minute / (SESSION_MINUTES - 1) * (PLOT.right - PLOT.left)
            return <text key={minute} x={x} y="303" textAnchor={minute === 0 ? 'start' : minute === 389 ? 'end' : 'middle'} className="axis-label">{minute === 389 ? '4:00 PM' : marketTime(minute)}</text>
          })}
        </svg>
      </div>
    </section>
  )
}

export default function PortfolioChart({ session, selectedTicker, onSelectTicker }) {
  const [activeTab, setActiveTab] = useState(selectedTicker)
  const market = session.market
  const selectedStock = market.stocks[activeTab]
  const holding = session.holdings[activeTab] || { shares: 0, averagePrice: 0 }

  return (
    <div className="portfolio-chart-shell">
      <div className="portfolio-chart-tabs" role="tablist" aria-label="Chart selection">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'portfolio'}
          className={activeTab === 'portfolio' ? 'active' : ''}
          onClick={() => setActiveTab('portfolio')}
        >
          Total portfolio
        </button>
        {market.tickers.map((ticker) => (
          <button
            key={ticker.symbol}
            type="button"
            role="tab"
            aria-selected={activeTab === ticker.symbol}
            className={activeTab === ticker.symbol ? 'active' : ''}
            onClick={() => {
              setActiveTab(ticker.symbol)
              onSelectTicker(ticker.symbol)
            }}
          >
            {ticker.symbol}
          </button>
        ))}
      </div>
      {activeTab === 'portfolio'
        ? <PortfolioValueChart session={session} />
        : <StockChart
          stock={selectedStock}
          minute={session.minute}
          shares={holding.shares}
          averagePrice={holding.averagePrice}
          trades={session.trades}
        />}
    </div>
  )
}
