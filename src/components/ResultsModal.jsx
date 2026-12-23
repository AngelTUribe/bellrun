import { useState } from 'react'

function formatCurrency(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

function EquityChart({ history, positive }) {
  const points = history.length ? history : [{ minute: 0, portfolio: 10000, benchmark: 10000 }]
  const width = 720
  const height = 170
  const values = points.flatMap((point) => [point.portfolio, point.benchmark])
  const min = Math.min(...values, 10000)
  const max = Math.max(...values, 10000)
  const padding = Math.max((max - min) * .14, 80)
  const low = min - padding
  const high = max + padding
  const xFor = (index) => 12 + index / Math.max(1, points.length - 1) * (width - 25)
  const yFor = (value) => height - 23 - ((value - low) / (high - low)) * (height - 35)
  const portfolioPath = points.map((point, index) => `${index ? 'L' : 'M'}${xFor(index)},${yFor(point.portfolio)}`).join(' ')
  const benchmarkPath = points.map((point, index) => `${index ? 'L' : 'M'}${xFor(index)},${yFor(point.benchmark)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="equity-chart" role="img" aria-label="Your portfolio compared with the equal split benchmark">
      <line x1="12" x2={width - 13} y1={yFor(10000)} y2={yFor(10000)} className="equity-zero" />
      <path d={benchmarkPath} className="equity-benchmark" />
      <path d={portfolioPath} className={`equity-portfolio${positive ? '' : ' equity-loss'}`} />
      <text x="12" y={height - 3} className="equity-axis">9:30 AM</text>
      <text x={width - 13} y={height - 3} textAnchor="end" className="equity-axis">4:00 PM</text>
    </svg>
  )
}

export default function ResultsModal({ result, dailyNumber, onClose, onShare }) {
  const [copied, setCopied] = useState(false)
  const alpha = result.returnPercent - result.benchmarkReturnPercent
  const gameLabel = result.practice ? 'Practice' : `#${dailyNumber}`
  const share = `BellRun ${gameLabel} 🔔\n💰 ${formatCurrency(result.finalBalance)} (${result.returnPercent >= 0 ? '+' : ''}${result.returnPercent.toFixed(1)}%) | Rank: ${result.rank}\n📊 ${alpha >= 0 ? `Beat Equal Split by +${alpha.toFixed(1)}%` : `Equal Split beat you by ${Math.abs(alpha).toFixed(1)}%`}\n⚡ ${result.tradesUsed}/10 Trades`

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(share)
      setCopied(true)
      onShare?.(share)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      console.error('Unable to copy the BellRun result to the clipboard.', error)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card results-modal" role="dialog" aria-modal="true" aria-labelledby="results-title">
        <button className="modal-close" onClick={onClose} aria-label="Close results">×</button>
        <div className="modal-eyebrow">THE CLOSING BELL</div>
        <div className="results-heading">
          <div><h2 id="results-title">Market closed.</h2><p>{result.practice ? 'Practice session' : `Daily Market #${dailyNumber}`} · final score</p></div>
          <div className={`rank-badge rank-${result.rank}`}>{result.rank}</div>
        </div>
        <div className="result-metrics">
          <div><span>FINAL BALANCE</span><strong>{formatCurrency(result.finalBalance)}</strong><small className={result.returnPercent >= 0 ? 'gain' : 'loss'}>{result.returnPercent >= 0 ? '+' : ''}{result.returnPercent.toFixed(2)}%</small></div>
          <div><span>EQUAL SPLIT</span><strong>{formatCurrency(result.benchmarkBalance)}</strong><small className={result.benchmarkReturnPercent >= 0 ? 'gain' : 'loss'}>{result.benchmarkReturnPercent >= 0 ? '+' : ''}{result.benchmarkReturnPercent.toFixed(2)}%</small></div>
          <div><span>TRADES MADE</span><strong>{result.tradesUsed}<small>/10</small></strong><small className="metric-label">TRADE LIMIT</small></div>
        </div>
        <div className={`alpha-badge ${alpha >= 0 ? 'alpha-positive' : 'alpha-negative'}`}>
          <span>{alpha >= 0 ? '↗' : '↘'}</span>
          {alpha >= 0 ? `You beat Equal Split by +${alpha.toFixed(1)}%!` : `Equal Split beat you by ${Math.abs(alpha).toFixed(1)}%.`}
        </div>
        <div className="equity-wrap"><div className="equity-legend"><span><i className={result.returnPercent >= 0 ? '' : 'legend-loss'} />YOUR PORTFOLIO</span><span><i />EQUAL SPLIT</span></div><EquityChart history={result.history} positive={result.returnPercent >= 0} /></div>
        <button className="primary-button share-button" onClick={handleShare}>{copied ? 'Copied!' : 'Share result'} <span>{copied ? '✓' : '↗'}</span></button>
        <button className="text-button" onClick={onClose}>Back to BellRun</button>
      </section>
    </div>
  )
}
