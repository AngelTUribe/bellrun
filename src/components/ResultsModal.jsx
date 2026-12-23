import { useEffect, useMemo, useState } from 'react'
import CharacterAvatar from './CharacterAvatar.jsx'
import { DEFAULT_AVATAR } from '../utils/avatar.js'
import { SESSION_MINUTES, STARTING_BALANCE, marketTime } from '../utils/marketData.js'

const CHART = { left: 58, right: 620, top: 28, bottom: 210, width: 800, height: 270 }
const PLAYER_COLORS = ['#34c77b', '#d4a955', '#5a9e91', '#e05252', '#708a9a']

function formatCurrency(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function makeDenseHistory(history) {
  if (!Array.isArray(history) || !history.length) return Array(SESSION_MINUTES).fill(STARTING_BALANCE)
  if (history.length === SESSION_MINUTES && typeof history[0] === 'number') return history
  const dense = []
  let historyIndex = 0
  let lastValue = STARTING_BALANCE
  for (let minute = 0; minute < SESSION_MINUTES; minute += 1) {
    while (historyIndex < history.length && history[historyIndex].minute <= minute) {
      lastValue = history[historyIndex].portfolio
      historyIndex += 1
    }
    dense.push(lastValue)
  }
  return dense
}

function pathFor(values, endMinute, y) {
  const last = Math.min(endMinute, values.length - 1)
  return values.slice(0, last + 1).map((value, minute) => {
    const x = CHART.left + minute / (SESSION_MINUTES - 1) * (CHART.right - CHART.left)
    return `${minute ? 'L' : 'M'}${x.toFixed(2)},${y(value).toFixed(2)}`
  }).join(' ')
}

function MoneyChart({ players, benchmarkHistory, progress }) {
  const series = useMemo(() => players.map((player, index) => ({
    ...player,
    values: makeDenseHistory(player.equityHistory),
    color: player.currentReturn < 0 ? '#e05252' : PLAYER_COLORS[index % PLAYER_COLORS.length],
  })), [players])
  const benchmark = useMemo(() => Array.isArray(benchmarkHistory) ? benchmarkHistory : Array(SESSION_MINUTES).fill(STARTING_BALANCE), [benchmarkHistory])
  const allValues = [...series.flatMap((player) => player.values), ...benchmark]
  const low = Math.min(...allValues)
  const high = Math.max(...allValues)
  const padding = Math.max((high - low) * .14, STARTING_BALANCE * .008)
  const min = low - padding
  const max = high + padding
  const y = (value) => CHART.bottom - ((value - min) / (max - min)) * (CHART.bottom - CHART.top)
  const endMinute = Math.floor(progress * (SESSION_MINUTES - 1))

  return (
    <div className="money-chart-wrap">
      <svg className="money-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label="Portfolio value over the market day compared with Equal Split">
        {[0, 1, 2, 3].map((step) => {
          const value = max - (max - min) * step / 3
          return <g key={step}><line x1={CHART.left} x2={CHART.right} y1={y(value)} y2={y(value)} className="money-gridline" /><text x="50" y={y(value) + 4} textAnchor="end" className="money-axis-label">{formatCurrency(value)}</text></g>
        })}
        <path d={pathFor(benchmark, SESSION_MINUTES - 1, y)} className="benchmark-chart-line" />
        {series.map((player) => {
          const finalValue = player.values[SESSION_MINUTES - 1]
          const change = ((finalValue / STARTING_BALANCE) - 1) * 100
          return (
            <g key={player.id}>
              <path d={pathFor(player.values, endMinute, y)} fill="none" stroke={player.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={CHART.left + endMinute / (SESSION_MINUTES - 1) * (CHART.right - CHART.left)} cy={y(player.values[endMinute])} r="4" fill={player.color} />
              {progress >= 1 && <text x={CHART.right + 10} y={y(finalValue) - 3} className="money-player-label" fill={player.color}>{`${player.name} ${formatCurrency(finalValue)} ${change >= 0 ? '+' : ''}${change.toFixed(1)}%`}</text>}
            </g>
          )
        })}
        <text x={CHART.left} y="246" textAnchor="start" className="money-axis-label">9:30 AM</text>
        <text x={(CHART.left + CHART.right) / 2} y="246" textAnchor="middle" className="money-axis-label">12:45 PM</text>
        <text x={CHART.right} y="246" textAnchor="end" className="money-axis-label">4:00 PM</text>
        <text x={CHART.right + 10} y="20" className="benchmark-label">EQUAL SPLIT</text>
      </svg>
      {series.map((player) => {
        const value = player.values[endMinute]
        const x = (CHART.left + endMinute / (SESSION_MINUTES - 1) * (CHART.right - CHART.left)) / CHART.width * 100
        const top = y(value) / CHART.height * 100
        return (
          <div className="money-avatar" key={player.id} style={{ left: `${x}%`, top: `${top}%` }} title={`${player.name}: ${formatCurrency(value)}`}>
            <span className="money-avatar-face"><CharacterAvatar avatarConfig={player.avatarConfig || DEFAULT_AVATAR} expression={player.currentReturn >= 3 ? 'ecstatic' : player.currentReturn < 0 ? 'sad' : 'happy'} size={34} decorative /></span>
          </div>
        )
      })}
      <div className="money-chart-legend"><span><i className="legend-player" />Your portfolio</span><span><i className="legend-benchmark" />Equal Split</span></div>
    </div>
  )
}

export default function ResultsModal({ result, dailyNumber, onClose }) {
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const [replayKey, setReplayKey] = useState(0)
  const [replay, setReplay] = useState({ progress: 0, playing: true })
  const players = useMemo(() => Array.isArray(result.players) ? result.players : [], [result.players])
  const player = players[0] || { name: 'YOU', avatarConfig: DEFAULT_AVATAR }
  const benchmarkHistory = result.benchmarkHistory || []
  const alpha = result.returnPercent - result.benchmarkReturnPercent
  const gameLabel = `#${dailyNumber}`
  const share = `Wally ${gameLabel} 🛗\n${player.name} · ${formatCurrency(result.finalBalance)} (${result.returnPercent >= 0 ? '+' : ''}${result.returnPercent.toFixed(1)}%)\n${alpha >= 0 ? `📈 Beat Equal Split by +${alpha.toFixed(1)}%` : `📉 Equal Split beat you by ${Math.abs(alpha).toFixed(1)}%`}`

  useEffect(() => {
    let active = true
    const startedAt = performance.now()
    const timer = window.setInterval(() => {
      if (!active) return
      const progress = Math.min(1, (performance.now() - startedAt) / 3000)
      setReplay({ progress, playing: progress < 1 })
      if (progress === 1) window.clearInterval(timer)
    }, 30)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [replayKey])

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(share)
      setCopied(true)
      setShareError('')
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      console.error('Unable to copy the Wally result to the clipboard.', error)
      setShareError('Could not copy the result. Check clipboard permissions and try again.')
    }
  }

  const replayMinute = Math.floor(replay.progress * (SESSION_MINUTES - 1))
  const replayClock = replay.progress >= 1 ? '4:00 PM' : marketTime(replayMinute)

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card results-modal" role="dialog" aria-modal="true" aria-labelledby="results-title">
        <button className="modal-close" onClick={onClose} aria-label="Close results">×</button>
        <div className="modal-eyebrow">THE CLOSING BELL · {replayClock}</div>
        <h2 id="results-title">Your money <span>day.</span></h2>
        <p className="results-subtitle">Watch your portfolio move from 9:30 AM to 4:00 PM.</p>
        <MoneyChart players={players} benchmarkHistory={benchmarkHistory} progress={replay.progress} />
        {replay.playing ? (
          <div className="replay-status"><span className="replay-spinner">◆</span>REPLAYING YOUR DAY <b>{Math.round(replay.progress * 100)}%</b></div>
        ) : (
          <>
            <div className="results-score">
              <div><span>YOUR CHARACTER</span><strong>{player.name}</strong></div>
              <div><span>FINAL BALANCE</span><strong>{formatCurrency(result.finalBalance)}</strong></div>
              <div><span>DAY RETURN</span><strong className={result.returnPercent >= 0 ? 'gain' : 'loss'}>{result.returnPercent >= 0 ? '+' : ''}{result.returnPercent.toFixed(2)}%</strong></div>
            </div>
            <div className={`alpha-badge ${alpha >= 0 ? 'alpha-positive' : 'alpha-negative'}`}>
              {alpha >= 0 ? `YOU BEAT EQUAL SPLIT BY +${alpha.toFixed(1)}%` : `EQUAL SPLIT BEAT YOU BY ${Math.abs(alpha).toFixed(1)}%`}
            </div>
            <div className="result-actions">
              <button className="primary-button share-button" onClick={handleShare}>{copied ? 'Copied!' : 'Share result'} <span>{copied ? '✓' : '↗'}</span></button>
              <button className="secondary-button replay-button" onClick={() => { setReplay({ progress: 0, playing: true }); setReplayKey((value) => value + 1) }}>Replay Day <span>↻</span></button>
            </div>
            {copied && <div className="copy-toast" role="status">COPIED TO CLIPBOARD!</div>}
            {shareError && <p className="share-error" role="alert">{shareError}</p>}
          </>
        )}
      </section>
    </div>
  )
}
