import { useEffect, useId, useMemo, useState } from 'react'
import { dailyNumber as getDailyNumber, SESSION_MINUTES, STARTING_BALANCE } from '../utils/marketData.js'
import { hasCompletedQuickRun } from '../utils/groupRace.js'
import { playFloorDing } from '../utils/elevatorSound.js'

const CHART = { width: 700, height: 250, left: 16, right: 684, top: 28, bottom: 202 }
const RACE_COLORS = ['#5a9e91', '#d4a955', '#647b88', '#ad7855', '#718d62']
const REPLAY_MS = 5000

function numberOr(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function floorLabel(floor) {
  if (floor < 0) return `B${Math.abs(floor)}`
  return floor > 0 ? `FL +${floor}` : 'FL 0'
}

function expandHistory(history) {
  const entries = Array.isArray(history)
    ? history
      .filter((entry) => Number.isFinite(Number(entry.minute)) && Number.isFinite(Number(entry.portfolio)))
      .sort((left, right) => left.minute - right.minute)
    : []
  let historyIndex = 0
  let lastValue = STARTING_BALANCE
  return Array.from({ length: SESSION_MINUTES }, (_, minute) => {
    while (historyIndex < entries.length && entries[historyIndex].minute <= minute) {
      lastValue = Number(entries[historyIndex].portfolio)
      historyIndex += 1
    }
    return { progress: minute / (SESSION_MINUTES - 1), value: lastValue }
  })
}

function makeEqualSplitHistory(tickers) {
  const stocks = (Array.isArray(tickers) ? tickers : [])
    .filter((ticker) => Array.isArray(ticker.prices) && ticker.prices.length && Number(ticker.prices[0]) > 0)
  if (!stocks.length) {
    return Array.from({ length: SESSION_MINUTES }, (_, minute) => ({
      progress: minute / (SESSION_MINUTES - 1),
      value: STARTING_BALANCE,
    }))
  }
  return Array.from({ length: SESSION_MINUTES }, (_, minute) => ({
    progress: minute / (SESSION_MINUTES - 1),
    value: stocks.reduce((total, stock) => {
      const first = Number(stock.prices[0])
      const price = Number(stock.prices[Math.min(minute, stock.prices.length - 1)])
      return total + (STARTING_BALANCE / stocks.length) * (price / first)
    }, 0),
  }))
}

function runPoints(row) {
  const points = Array.isArray(row.timeline)
    ? row.timeline
      .filter((point) => Number.isFinite(Number(point.progress)))
      .map((point) => {
        const pnl = numberOr(point.pnlPct, numberOr(row.pnl_percent))
        const value = Number.isFinite(Number(point.value))
          ? Number(point.value)
          : STARTING_BALANCE * (1 + pnl / 100)
        return {
          progress: Math.max(0, Math.min(1, Number(point.progress))),
          value,
        }
      })
      .sort((left, right) => left.progress - right.progress)
    : []
  if (!points.length) {
    const finalValue = numberOr(
      row.current_value,
      STARTING_BALANCE * (1 + numberOr(row.pnl_percent) / 100),
    )
    return [
      { progress: 0, value: STARTING_BALANCE },
      { progress: 1, value: finalValue },
    ]
  }
  if (points[0].progress > 0) points.unshift({ progress: 0, value: STARTING_BALANCE })
  if (points[points.length - 1].progress < 1) {
    points.push({ progress: 1, value: points[points.length - 1].value })
  }
  return points
}

function valueAt(points, progress) {
  if (progress <= points[0].progress) return points[0].value
  for (let index = 1; index < points.length; index += 1) {
    const right = points[index]
    if (right.progress >= progress) {
      const left = points[index - 1]
      const span = right.progress - left.progress
      const amount = span > 0 ? (progress - left.progress) / span : 0
      return left.value + (right.value - left.value) * amount
    }
  }
  return points[points.length - 1].value
}

function makePath(points, y) {
  return points.map((point, index) => {
    const x = CHART.left + point.progress * (CHART.right - CHART.left)
    return `${index ? 'L' : 'M'}${x.toFixed(2)},${y(point.value).toFixed(2)}`
  }).join(' ')
}

function formatPct(value) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
}

function markerLabel(label, x, y, color, index = 0) {
  const width = Math.min(190, label.length * 7.2 + 14)
  const labelX = Math.max(CHART.left, Math.min(CHART.right - width, x + 9))
  const labelY = Math.max(CHART.top + 2, Math.min(CHART.bottom - 22, y - 20 - (index % 2) * 15))
  return (
    <g className="race-dot-label" key={`${label}-${index}`}>
      <title>{label}</title>
      <rect x={labelX} y={labelY} width={width} height="20" rx="2" />
      <text x={labelX + 6} y={labelY + 14} fill={color}>{label}</text>
    </g>
  )
}

function TowerLandingReveal({ finalFloor, animatedFloor, finalValue, animatedValue, playerName, otherPlayers, landed, profitSign }) {
  const maxFloor = Math.max(5, Math.abs(finalFloor), ...otherPlayers.map((player) => Math.abs(player.floor)))
  const zeroY = 132
  const floorY = (floor) => zeroY - (floor / maxFloor) * 105
  const tickStep = Math.max(1, Math.ceil(maxFloor / 5))
  const tickFloors = Array.from({ length: Math.floor(maxFloor / tickStep) * 2 + 1 }, (_, index) => (
    (Math.floor(maxFloor / tickStep) - index) * tickStep
  ))
  if (!tickFloors.includes(0)) tickFloors.push(0)
  const userY = floorY(animatedFloor)
  const userLabelY = Math.max(3, Math.min(228, userY - 16))
  const landingTone = profitSign > 0 ? 'is-positive' : profitSign < 0 ? 'is-negative' : 'is-neutral'
  const userColor = '#d4a955'

  return (
    <aside className="summary-tower" aria-label={`Tower landing at ${floorLabel(finalFloor)}`}>
      <div className="summary-tower-heading">
        <strong>YOUR FLOOR</strong>
        <span>{floorLabel(finalFloor)}</span>
      </div>
      <svg className="summary-tower-art" viewBox="0 0 250 264" role="img" aria-label={`Climbing from floor zero to ${floorLabel(finalFloor)}`}>
        <path d="M48 24 75 4l27 20" className="summary-tower-spire" />
        <rect x="48" y="24" width="54" height="220" className="summary-tower-building" />
        {Array.from({ length: 9 }, (_, index) => (
          <g key={index} className="summary-tower-window-row">
            <rect x="56" y={35 + index * 22} width="11" height="13" />
            <rect x="82" y={35 + index * 22} width="11" height="13" />
          </g>
        ))}
        {tickFloors.map((floor) => {
          const y = floorY(floor)
          return (
            <g key={floor} className={floor === 0 ? 'summary-tower-tick is-zero' : 'summary-tower-tick'}>
              <line x1="39" x2="110" y1={y} y2={y} />
              <text x="34" y={y + 3} textAnchor="end">{floor === 0 ? '0' : floor > 0 ? `+${floor}` : `${floor}`}</text>
            </g>
          )
        })}
        <text x="75" y={zeroY - 4} textAnchor="middle" className="summary-tower-zero-label">FL 0 · $0</text>
        <path d="M48 24 75 4l27 20" className="summary-tower-spire-cap" />
        {otherPlayers.slice(0, 5).map((player, index) => {
          const y = floorY(player.floor)
          const name = player.name.length > 8 ? `${player.name.slice(0, 7)}…` : player.name
          return (
            <g className="summary-other-marker" key={player.id}>
              <title>{`${player.name}: ${money(player.finalValue)} · ${floorLabel(player.floor)}`}</title>
              <line x1="102" x2="111" y1={y} y2={y} stroke={player.color} />
              <circle cx="112" cy={y} r="3.5" fill={player.color} />
              <text x="120" y={Math.max(11, Math.min(251, y + (index % 2 ? 11 : -4)))} fill={player.color}>{name}</text>
            </g>
          )
        })}
        <line x1="102" x2="111" y1={userY} y2={userY} className={`summary-user-marker-line${landed ? ` is-landed ${landingTone}` : ''}`} />
        <circle cx="112" cy={userY} r="5" fill={userColor} className={`summary-user-marker-dot${landed ? ` is-landed ${landingTone}` : ''}`} />
        <g className={`summary-user-marker-label${landed ? ` is-landed ${landingTone}` : ''}`} transform={`translate(119 ${userLabelY})`}>
          <rect width="126" height="34" rx="2" />
          <text x="5" y="12" className="summary-user-marker-name">{playerName.length > 15 ? `${playerName.slice(0, 14)}…` : playerName}</text>
          <text x="5" y="27" className="summary-user-marker-value">{money(animatedValue)} · {floorLabel(Math.round(animatedFloor))}</text>
        </g>
      </svg>
      <span className="summary-tower-base">{money(finalValue)} FINAL VALUE</span>
    </aside>
  )
}

export default function ElevatorSummary({
  result,
  dailyNumber,
  onReturnToSkyline,
  groupName = '',
  groupRows = [],
  userId = '',
}) {
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const [replayProgress, setReplayProgress] = useState(0)
  const [replayKey, setReplayKey] = useState(0)
  const [revealProgress, setRevealProgress] = useState(0)
  const clipId = `race-clip-${useId().replace(/:/g, '')}`
  const history = useMemo(() => expandHistory(result.history), [result.history])
  const equalSplit = useMemo(() => makeEqualSplitHistory(result.tickers), [result.tickers])
  const playerName = result.players?.[0]?.name || 'Trader'
  const resultDayNumber = result.tradeDate ? getDailyNumber(result.tradeDate) : dailyNumber
  const finalValue = numberOr(result.finalBalance, STARTING_BALANCE)
  const finalFloor = Math.round((finalValue - STARTING_BALANCE) / 10)
  const profit = finalValue - STARTING_BALANCE
  const finalPercent = (profit / STARTING_BALANCE) * 100
  const animatedProfit = profit * revealProgress
  const animatedFloor = finalFloor * revealProgress
  const animatedValue = STARTING_BALANCE + animatedProfit
  const landed = revealProgress >= 1
  const peakValue = Math.max(...history.map((point) => point.value), STARTING_BALANCE)
  const peakFloor = Math.round((peakValue - STARTING_BALANCE) / 10)
  const stockRows = (result.tickers || []).map((ticker) => {
    const first = numberOr(ticker.prices?.[0], 0)
    const last = numberOr(ticker.prices?.[SESSION_MINUTES - 1], numberOr(ticker.prices?.[ticker.prices.length - 1], first))
    return { ...ticker, first, last, change: first > 0 ? ((last / first) - 1) * 100 : 0 }
  })
  const raceRacers = useMemo(() => {
    if (!groupName || !Array.isArray(groupRows)) return []
    return groupRows
      .filter((row) => (
        row.user_id !== userId
        && (!row.mode || row.mode === result.mode)
        && (!row.trade_date || row.trade_date === result.tradeDate)
      ))
      .map((row, index) => {
        const finalValue = numberOr(row.current_value, STARTING_BALANCE * (1 + numberOr(row.pnl_percent) / 100))
        return {
          id: row.user_id || `group-${index}`,
          name: row.display_name || 'Trader',
          color: RACE_COLORS[index % RACE_COLORS.length],
          points: runPoints(row),
          floor: Math.round(numberOr(row.current_floor, (finalValue - STARTING_BALANCE) / 10)),
          finalValue,
        }
      })
  }, [groupName, groupRows, result.mode, result.tradeDate, userId])
  const allRaceValues = [
    ...history.map((point) => point.value),
    ...equalSplit.map((point) => point.value),
    ...raceRacers.flatMap((racer) => racer.points.map((point) => point.value)),
    STARTING_BALANCE,
  ]
  const low = Math.min(...allRaceValues)
  const high = Math.max(...allRaceValues)
  const padding = Math.max((high - low) * 0.14, 1)
  const min = low - padding
  const max = high + padding
  const y = (value) => CHART.bottom - ((value - min) / Math.max(1, max - min)) * (CHART.bottom - CHART.top)
  const youColor = finalValue >= STARTING_BALANCE ? '#34c77b' : '#e05252'
  const currentValue = valueAt(history, replayProgress)
  const currentPnl = ((currentValue / STARTING_BALANCE) - 1) * 100
  const currentEqualValue = valueAt(equalSplit, replayProgress)
  const currentEqualPnl = ((currentEqualValue / STARTING_BALANCE) - 1) * 100
  const standings = useMemo(() => {
    if (!groupName || !userId) return []
    const runs = groupRows.filter((row) => (
      row.user_id !== userId
      && (!row.mode || row.mode === result.mode)
      && (!row.trade_date || row.trade_date === result.tradeDate)
      && (!Array.isArray(row.timeline) || !row.timeline.length || hasCompletedQuickRun(row))
    ))
    runs.push({
      user_id: userId,
      display_name: playerName,
      current_floor: finalFloor,
      pnl_percent: result.returnPercent,
    })
    return runs.sort((left, right) => (
      numberOr(right.current_floor) - numberOr(left.current_floor)
      || numberOr(right.pnl_percent) - numberOr(left.pnl_percent)
    ))
  }, [groupName, groupRows, userId, result.mode, result.tradeDate, result.returnPercent, playerName, finalFloor])
  const shareText = [
    `Wally #${resultDayNumber} 🔔`,
    `${playerName} · ${result.mode === 'quick' ? 'Quick Replay' : 'Live Market'}`,
    `💰 ${money(finalValue)} (${result.returnPercent >= 0 ? '+' : ''}${result.returnPercent.toFixed(1)}%) · ${floorLabel(finalFloor)}`,
    `🏙️ Peak ${floorLabel(peakFloor)}`,
    stockRows.map((stock) => `${stock.change >= 0 ? '🟩' : '🟥'} ${stock.symbol}`).join(' '),
  ].join('\n')

  useEffect(() => {
    let frame = 0
    let start
    let dingPlayed = false
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1450
    const animate = (now) => {
      if (start === undefined) start = now
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - ((1 - progress) ** 3)
      setRevealProgress(eased)
      if (progress < 1) {
        frame = window.requestAnimationFrame(animate)
      } else if (!dingPlayed) {
        dingPlayed = true
        playFloorDing(finalFloor < 0 ? 'down' : 'up')
      }
    }
    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [finalFloor])

  useEffect(() => {
    let frame = 0
    let start
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 800 : REPLAY_MS
    const animate = (now) => {
      if (start === undefined) start = now
      const progress = Math.min(1, (now - start) / duration)
      setReplayProgress(progress)
      if (progress < 1) frame = window.requestAnimationFrame(animate)
    }
    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [replayKey])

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

  function replayRace() {
    setReplayProgress(0)
    setReplayKey((key) => key + 1)
  }

  const userX = CHART.left + replayProgress * (CHART.right - CHART.left)
  const userY = y(currentValue)
  const equalY = y(currentEqualValue)
  const userLabel = `YOU ${formatPct(currentPnl)}`
  const equalLabel = `EVEN ${formatPct(currentEqualPnl)}`
  const participantMarks = raceRacers.map((racer, index) => {
    const value = valueAt(racer.points, replayProgress)
    const pnl = ((value / STARTING_BALANCE) - 1) * 100
    const shortName = racer.name.length > 12 ? `${racer.name.slice(0, 11)}…` : racer.name
    return { ...racer, value, pnl, y: y(value), label: `${shortName} ${formatPct(pnl)}`, index }
  })

  return (
    <div className="elevator-summary-backdrop">
      <section className={`elevator-summary${landed ? ' is-landed' : ''}`} role="dialog" aria-modal="true" aria-labelledby="elevator-summary-title">
        <div className="summary-top-line">
          <div className="summary-hero">
            <div className="elevator-summary-kicker">{result.mode === 'quick' ? 'QUICK REPLAY · PREVIOUS MARKET DAY' : 'THE CLOSING BELL · 4:00 PM ET'}</div>
            <h2 id="elevator-summary-title">{playerName}’s market <span>ride.</span></h2>
            <div className={`summary-net-pnl ${profit > 0 ? 'is-positive' : profit < 0 ? 'is-negative' : 'is-neutral'}${landed ? ' is-landed' : ''}`} aria-label={`Net ${profit > 0 ? 'gain' : profit < 0 ? 'loss' : 'result'} ${money(Math.abs(profit))}`}>
              <span>{profit > 0 ? 'NET GAIN' : profit < 0 ? 'NET LOSS' : 'NET RESULT'}</span>
              <strong>{profit > 0 ? '+' : profit < 0 ? '-' : ''}{money(Math.abs(animatedProfit))}</strong>
            </div>
            <div className="summary-net-meta">
              <div><span>CHANGE</span><strong className={profit > 0 ? 'gain' : profit < 0 ? 'loss' : 'neutral'}>{finalPercent >= 0 ? '+' : ''}{finalPercent.toFixed(2)}%</strong></div>
              <div><span>FINAL FLOOR</span><strong>{floorLabel(finalFloor)}</strong></div>
              <div><span>PORTFOLIO</span><strong>{money(finalValue)}</strong></div>
            </div>
          </div>
          <TowerLandingReveal
            finalFloor={finalFloor}
            animatedFloor={animatedFloor}
            finalValue={finalValue}
            animatedValue={animatedValue}
            playerName={playerName}
            otherPlayers={raceRacers}
            landed={landed}
            profitSign={Math.sign(profit)}
          />
        </div>
        <div className="elevator-summary-chart">
          <div className="summary-chart-toolbar"><strong>MARKET RACE · YOU VS. EQUAL SPLIT{raceRacers.length ? ' + GROUP' : ''}</strong></div>
          <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label="Animated portfolio race from 9:30 AM to 4:00 PM">
            <defs>
              <clipPath id={clipId}>
                <rect
                  x={CHART.left}
                  y={CHART.top}
                  width={(CHART.right - CHART.left) * replayProgress}
                  height={CHART.bottom - CHART.top}
                />
              </clipPath>
            </defs>
            {[0, 1, 2, 3].map((step) => {
              const value = max - ((max - min) * step) / 3
              return <line key={step} x1={CHART.left} x2={CHART.right} y1={y(value)} y2={y(value)} className="elevator-summary-grid" />
            })}
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={y(STARTING_BALANCE)}
              y2={y(STARTING_BALANCE)}
              className="summary-baseline"
            />
            <g clipPath={`url(#${clipId})`}>
              {raceRacers.map((racer) => (
                <path key={racer.id} d={makePath(racer.points, y)} fill="none" stroke={racer.color} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" opacity=".85" />
              ))}
              <path d={makePath(equalSplit, y)} fill="none" stroke="#5a9e91" strokeWidth="2.5" strokeDasharray="7 5" strokeLinejoin="round" strokeLinecap="round" />
              <path d={makePath(history, y)} fill="none" stroke={youColor} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
            </g>
            {participantMarks.map((mark) => (
              <g key={mark.id}>
                <circle cx={userX} cy={mark.y} r="6" className="race-dot-halo" stroke={mark.color} />
                <circle cx={userX} cy={mark.y} r="3.3" fill={mark.color} />
              </g>
            ))}
            <circle cx={userX} cy={equalY} r="6" className="race-dot-halo" stroke="#5a9e91" />
            <circle cx={userX} cy={equalY} r="3.3" fill="#5a9e91" />
            <circle cx={userX} cy={userY} r="7" className="race-dot-halo" stroke={youColor} />
            <circle cx={userX} cy={userY} r="4.2" fill={youColor} />
            {participantMarks.map((mark) => markerLabel(mark.label, userX, mark.y, mark.color, mark.index))}
            {markerLabel(equalLabel, userX, equalY, '#315f56', 1)}
            {markerLabel(userLabel, userX, userY, youColor, 0)}
            <text x={CHART.left} y="236" className="elevator-summary-axis">9:30 AM</text>
            <text x={CHART.right} y="236" textAnchor="end" className="elevator-summary-axis">4:00 PM</text>
          </svg>
          <button type="button" className="summary-chart-replay" onClick={replayRace}>↻ Replay</button>
        </div>
        <div className="elevator-summary-stats">
          <div><span>FINAL FLOOR</span><strong>{floorLabel(finalFloor)}</strong></div>
          <div><span>ENDING VALUE</span><strong>{money(finalValue)}</strong></div>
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
        {standings.length > 0 && (
          <section className="summary-group-standings" aria-label={`${groupName} final standings`}>
            <h3>{groupName} · {result.mode === 'quick' ? 'QUICK REPLAY' : 'LIVE MARKET'} STANDINGS</h3>
            <div className="summary-group-heading"><span>RANK · TRADER</span><span>FINAL FLOOR</span><span>P&amp;L</span></div>
            <ol>
              {standings.map((row, index) => (
                <li className={row.user_id === userId ? 'is-you' : ''} key={row.user_id}>
                  <span><b>#{index + 1}</b> {row.display_name || 'Trader'}</span>
                  <strong>{floorLabel(numberOr(row.current_floor))}</strong>
                  <small className={numberOr(row.pnl_percent) >= 0 ? 'gain' : 'loss'}>
                    {numberOr(row.pnl_percent) >= 0 ? '+' : ''}{numberOr(row.pnl_percent).toFixed(1)}%
                  </small>
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className="elevator-summary-actions">
          <button className="primary-button" onClick={copyResult}>{copied ? 'Copied!' : 'Copy / Share Result'} <span>{copied ? '✓' : '↗'}</span></button>
          <button className="secondary-button" onClick={onReturnToSkyline}>Return to Skyline <span>↑</span></button>
        </div>
        {shareError && <p className="share-error" role="alert">{shareError}</p>}
      </section>
    </div>
  )
}
