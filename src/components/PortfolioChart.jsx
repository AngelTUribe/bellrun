import { useState } from 'react'
import StockChart from './StockChart.jsx'
import { benchmarkValue, SESSION_MINUTES, STARTING_BALANCE, marketTime } from '../utils/marketData.js'

const PLOT = { left: 74, right: 870, top: 28, bottom: 268 }

function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

function PortfolioValueChart({ session }) {
  const [hoverMinute, setHoverMinute] = useState(null)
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
  const changePct = (currentValue / STARTING_BALANCE - 1) * 100
  const color = changePct >= 0 ? '#34c77b' : '#e05252'
  const area = `${path} L${PLOT.left + session.minute / (SESSION_MINUTES - 1) * (PLOT.right - PLOT.left)},${PLOT.bottom} L${PLOT.left},${PLOT.bottom} Z`
  const hovered = hoverMinute === null
    ? null
    : history.reduce((closest, entry) => (
      Math.abs(entry.minute - hoverMinute) < Math.abs(closest.minute - hoverMinute) ? entry : closest
    ), history[0])
  const hoveredX = hovered
    ? PLOT.left + hovered.minute / (SESSION_MINUTES - 1) * (PLOT.right - PLOT.left)
    : 0
  const hoveredY = hovered ? y(hovered.portfolio) : 0

  function updateHover(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const svgX = ((event.clientX - bounds.left) / bounds.width) * 900
    const progress = Math.max(0, Math.min(1, (svgX - PLOT.left) / (PLOT.right - PLOT.left)))
    setHoverMinute(progress * (SESSION_MINUTES - 1))
  }

  return (
    <section className="chart-card portfolio-chart-card" aria-label="Total portfolio chart">
      <header className="chart-heading">
        <span className="chart-ticker">PORTFOLIO</span>
        <div className="chart-current"><strong>{money(currentValue)}</strong><span className={changePct >= 0 ? 'gain' : 'loss'}>{changePct >= 0 ? '+' : ''}{changePct.toFixed(1)}%</span></div>
      </header>
      <div className="chart-svg-wrap portfolio-chart-svg-wrap">
        <svg
          className="price-chart portfolio-price-chart"
          viewBox="0 0 900 320"
          role="img"
          aria-label={`Portfolio value through ${marketTime(session.minute)}`}
          onPointerMove={updateHover}
          onPointerLeave={() => setHoverMinute(null)}
        >
          <line x1={PLOT.left} x2={PLOT.right} y1={y(STARTING_BALANCE)} y2={y(STARTING_BALANCE)} className="chart-baseline" />
          <text x={PLOT.left} y={y(STARTING_BALANCE) - 9} className="baseline-label">$10,000 · FLOOR 0</text>
          <path d={area} fill={color} fillOpacity=".1" />
          <path d={path} fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          {hovered && (
            <g className="chart-hover-mark">
              <line x1={hoveredX} x2={hoveredX} y1={PLOT.top} y2={PLOT.bottom} />
              <circle cx={hoveredX} cy={hoveredY} r="6" />
            </g>
          )}
          <text x={PLOT.left} y="303" textAnchor="start" className="axis-label">9:30 AM</text>
          <text x={PLOT.right} y="303" textAnchor="end" className="axis-label">4:00 PM</text>
        </svg>
        {hovered && (
          <div
            className="chart-hover-tooltip"
            style={{ left: `${Math.max(12, Math.min(88, (hoveredX / 900) * 100))}%` }}
          >
            <strong>{marketTime(hovered.minute)}</strong>
            <span>{money(hovered.portfolio)}</span>
            <b className={hovered.portfolio >= STARTING_BALANCE ? 'gain' : 'loss'}>
              {((hovered.portfolio / STARTING_BALANCE - 1) * 100) >= 0 ? '+' : ''}
              {((hovered.portfolio / STARTING_BALANCE - 1) * 100).toFixed(1)}%
            </b>
          </div>
        )}
      </div>
    </section>
  )
}

export default function PortfolioChart({
  session,
  onSelectTicker,
  onSelectView,
  initialTab = 'average',
  activeTab: controlledTab,
  hideTabs = false,
}) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const visibleTab = controlledTab ?? activeTab
  const market = session.market
  const selectedStock = market.stocks[visibleTab]
  const averageChanges = visibleTab === 'average'
    ? Array.from({ length: session.minute + 1 }, (_, minute) => (
      (benchmarkValue(market, minute) / STARTING_BALANCE - 1) * 100
    ))
    : []
  const averageStock = {
    symbol: 'MARKET AVG',
    prices: averageChanges.map((change) => 100 + change),
  }

  function selectView(view) {
    setActiveTab(view)
    onSelectView?.(view)
    if (market.stocks[view]) onSelectTicker?.(view)
  }

  return (
    <div className="portfolio-chart-shell">
      {!hideTabs && (
        <div className="portfolio-chart-tabs" role="tablist" aria-label="Chart selection">
          <button
            type="button"
            role="tab"
            aria-selected={visibleTab === 'average'}
            className={visibleTab === 'average' ? 'active' : ''}
            onClick={() => selectView('average')}
          >
            AVG
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={visibleTab === 'portfolio'}
            className={visibleTab === 'portfolio' ? 'active' : ''}
            onClick={() => selectView('portfolio')}
          >
            PORTFOLIO
          </button>
          {market.tickers.map((ticker) => (
            <button
              key={ticker.symbol}
              type="button"
              role="tab"
              aria-selected={visibleTab === ticker.symbol}
              className={visibleTab === ticker.symbol ? 'active' : ''}
              onClick={() => selectView(ticker.symbol)}
            >
              {ticker.symbol}
            </button>
          ))}
        </div>
      )}
      {visibleTab === 'average'
        ? <StockChart
          stock={averageStock}
          minute={session.minute}
          title="3-STOCK AVERAGE"
          changePercents={averageChanges}
          hidePrice
        />
        : visibleTab === 'portfolio'
          ? <PortfolioValueChart session={session} />
          : <StockChart
          stock={selectedStock}
          minute={session.minute}
        />}
    </div>
  )
}
