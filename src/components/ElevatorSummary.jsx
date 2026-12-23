import { useMemo, useState } from 'react'
import { dailyNumber as getDailyNumber, SESSION_MINUTES, STARTING_BALANCE } from '../utils/marketData.js'

const CHART = { width: 700, height: 190, left: 8, right: 690, top: 18, bottom: 150 }

function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

function portfolioLine(history, y) {
  return history.map((entry, index) => {
    const x = CHART.left + index / Math.max(1, history.length - 1) * (CHART.right - CHART.left)
    return `${index ? 'L' : 'M'}${x.toFixed(2)},${y(entry.portfolio).toFixed(2)}`
  }).join(' ')
}

export default function ElevatorSummary({ result, dailyNumber, onReturnToSkyline }) {
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const history = useMemo(() => (
    Array.isArray(result.history) && result.history.length
      ? result.history
      : [{ minute: 0, portfolio: STARTING_BALANCE }]
  ), [result.history])
  const values = history.map((entry) => entry.portfolio)
  const low = Math.min(...values, STARTING_BALANCE)
  const high = Math.max(...values, STARTING_BALANCE)
  const padding = Math.max((high - low) * 0.14, 1)
  const min = low - padding
  const max = high + padding
  const y = (value) => CHART.bottom - ((value - min) / Math.max(1, max - min)) * (CHART.bottom - CHART.top)
  const line = portfolioLine(history, y)
  const area = `${line} L${CHART.right},${CHART.bottom} L${CHART.left},${CHART.bottom} Z`
  const peakValue = Math.max(...values)
  const finalFloor = Math.round((result.finalBalance - STARTING_BALANCE) / 10)
  const peakFloor = Math.round((peakValue - STARTING_BALANCE) / 10)
  const profit = result.finalBalance - STARTING_BALANCE
  const resultDayNumber = result.tradeDate ? getDailyNumber(result.tradeDate) : dailyNumber
  const playerName = result.players?.[0]?.name || 'Trader'
  const color = profit >= 0 ? '#34c77b' : '#e05252'
  const stockRows = (result.tickers || []).map((ticker) => {
    const first = ticker.prices[0]
    const last = ticker.prices[SESSION_MINUTES - 1] ?? ticker.prices[ticker.prices.length - 1]
    const change = ((last / first) - 1) * 100
    return { ...ticker, first, last, change }
  })
  const shareText = [
    `Wally #${resultDayNumber} 🔔`,
    `${playerName} · ${result.mode === 'quick' ? 'Quick Replay' : 'Live Market'}`,
    `💰 ${money(result.finalBalance)} (${result.returnPercent >= 0 ? '+' : ''}${result.returnPercent.toFixed(1)}%) · ${floorLabel(finalFloor)}`,
    `🏙️ Peak ${floorLabel(peakFloor)}`,
    stockRows.map((stock) => `${stock.change >= 0 ? '🟩' : '🟥'} ${stock.symbol}`).join(' '),
  ].join('\n')

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setShareError('')
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      console.error('Unable to copy the Wally closing result.', error)
      setShareError('Could not copy the result. Check clipboard permissions and try again.')
    }
  }

  return (
    <div className="elevator-summary-backdrop">
      <section className="elevator-summary" role="dialog" aria-modal="true" aria-labelledby="elevator-summary-title">
        <div className="elevator-summary-kicker">{result.mode === 'quick' ? 'QUICK REPLAY · PREVIOUS MARKET DAY' : 'THE CLOSING BELL · 4:00 PM ET'}</div>
        <h2 id="elevator-summary-title">{playerName}’s market <span>ride.</span></h2>
        <div className="elevator-summary-chart">
          <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label="Your portfolio value during today's market">
            {[0, 1, 2, 3].map((step) => {
              const value = max - ((max - min) * step) / 3
              return <line key={step} x1={CHART.left} x2={CHART.right} y1={y(value)} y2={y(value)} className="elevator-summary-grid" />
            })}
            <path d={area} fill={color} opacity="0.12" />
            <path d={line} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <text x={CHART.left} y="177" className="elevator-summary-axis">9:30 AM</text>
            <text x={CHART.right} y="177" textAnchor="end" className="elevator-summary-axis">4:00 PM</text>
          </svg>
        </div>
        <div className="elevator-summary-stats">
          <div><span>FINAL FLOOR</span><strong>{floorLabel(finalFloor)}</strong></div>
          <div><span>TOTAL P&amp;L</span><strong className={profit >= 0 ? 'gain' : 'loss'}>{profit >= 0 ? '+' : '−'}{money(Math.abs(profit))}<small> ({result.returnPercent >= 0 ? '+' : ''}{result.returnPercent.toFixed(2)}%)</small></strong></div>
          <div><span>PEAK FLOOR</span><strong>{floorLabel(peakFloor)}</strong></div>
        </div>
        <div className="elevator-summary-stocks" aria-label="Today's three stocks">
          {stockRows.map((stock) => (
            <div key={stock.symbol}>
              <strong>{stock.symbol}</strong>
              <span>${stock.first.toFixed(2)} → ${stock.last.toFixed(2)}</span>
              <b className={stock.change >= 0 ? 'gain' : 'loss'}>{stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)}%</b>
            </div>
          ))}
        </div>
        <div className="elevator-summary-actions">
          <button className="primary-button" onClick={copyResult}>{copied ? 'Copied!' : 'Copy / Share Result'} <span>{copied ? '✓' : '↗'}</span></button>
          <button className="secondary-button" onClick={onReturnToSkyline}>Return to Skyline <span>↑</span></button>
        </div>
        {shareError && <p className="share-error" role="alert">{shareError}</p>}
      </section>
    </div>
  )
}
