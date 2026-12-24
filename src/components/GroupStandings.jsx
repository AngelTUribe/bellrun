import { useEffect, useMemo, useRef, useState } from 'react'

const FLOOR_STEP = 72
const REPLAY_DURATION = 4800
const PLAYER_COLORS = ['#5a9e91', '#34c77b', '#e05252', '#8b79bc', '#d4a955', '#6d9ec5', '#d08357']

function floorLabel(floor) {
  if (floor > 0) return `FL +${floor}`
  if (floor < 0) return `B${Math.abs(floor)}`
  return 'FL 0'
}

function money(value) {
  return `$${Math.round(Number(value) || 0).toLocaleString('en-US')}`
}

function percent(value) {
  const amount = Number(value) || 0
  return `${amount > 0 ? '+' : ''}${amount.toFixed(1)}%`
}

function pointsFor(row) {
  const timeline = Array.isArray(row.timeline)
    ? row.timeline
      .filter((point) => Number.isFinite(Number(point?.progress)))
      .map((point) => ({
        progress: Math.max(0, Math.min(1, Number(point.progress))),
        floor: Number(point.floor) || 0,
        pnlPct: Number(point.pnlPct) || 0,
      }))
      .sort((a, b) => a.progress - b.progress)
    : []
  if (!timeline.length) {
    return [{ progress: 0, floor: 0, pnlPct: 0 }, {
      progress: 1,
      floor: Number(row.current_floor) || 0,
      pnlPct: Number(row.pnl_percent) || 0,
    }]
  }
  if (timeline[0].progress > 0) timeline.unshift({ progress: 0, floor: 0, pnlPct: 0 })
  if (timeline[timeline.length - 1].progress < 1) {
    timeline.push({
      progress: 1,
      floor: Number(row.current_floor) || 0,
      pnlPct: Number(row.pnl_percent) || 0,
    })
  }
  return timeline
}

function sample(points, progress) {
  let right = points.findIndex((point) => point.progress >= progress)
  if (right < 0) right = points.length - 1
  const after = points[right]
  const before = points[Math.max(0, right - 1)]
  const span = after.progress - before.progress
  const amount = span > 0 ? Math.max(0, Math.min(1, (progress - before.progress) / span)) : 0
  return {
    floor: before.floor + (after.floor - before.floor) * amount,
    pnlPct: before.pnlPct + (after.pnlPct - before.pnlPct) * amount,
  }
}

function GroupRaceReplay({ rows, userId }) {
  const [progress, setProgress] = useState(0)
  const [replayCount, setReplayCount] = useState(0)
  const frameRef = useRef(null)
  const raceRows = useMemo(() => rows.map((row, index) => ({
    row,
    points: pointsFor(row),
    color: row.user_id === userId ? '#d4a955' : PLAYER_COLORS[index % PLAYER_COLORS.length],
    isYou: row.user_id === userId,
  })), [rows, userId])
  const allValues = raceRows.flatMap(({ points }) => points.map((point) => point.pnlPct))
  const minValue = Math.min(-0.2, ...allValues)
  const maxValue = Math.max(0.2, ...allValues)
  const span = Math.max(0.4, maxValue - minValue)
  const svgWidth = 920
  const svgHeight = 370
  const chartLeft = 42
  const chartRight = 875
  const chartTop = 34
  const chartBottom = 310
  const zeroY = chartBottom - ((0 - minValue) / span) * (chartBottom - chartTop)

  useEffect(() => {
    let startedAt = 0
    const animate = (now) => {
      const next = Math.min(1, (now - startedAt) / REPLAY_DURATION)
      setProgress(next)
      if (next < 1) frameRef.current = requestAnimationFrame(animate)
    }
    frameRef.current = requestAnimationFrame((now) => {
      setProgress(0)
      startedAt = now
      frameRef.current = requestAnimationFrame(animate)
    })
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [replayCount])

  const yFor = (value) => chartBottom - ((value - minValue) / span) * (chartBottom - chartTop)
  const xFor = (amount) => chartLeft + amount * (chartRight - chartLeft)

  return (
    <section className="tower-replay" aria-label="Group live replay">
      <div className="tower-replay-heading">
        <div>
          <span className="tower-eyebrow">SAME-DAY RACE</span>
          <h3>9:30 AM <span>→</span> 4:00 PM</h3>
        </div>
        <button className="tower-replay-button" type="button" onClick={() => setReplayCount((count) => count + 1)}>
          ↻ REPLAY
        </button>
      </div>
      {!raceRows.length ? (
        <div className="tower-empty">No saved group runs are available for this day yet.</div>
      ) : (
        <>
          <div className="tower-chart-wrap">
            <svg className="tower-race-chart" viewBox={`0 0 ${svgWidth} ${svgHeight}`} role="img" aria-label="Animated group portfolio performance">
              <line x1={chartLeft} y1={zeroY} x2={chartRight} y2={zeroY} className="tower-chart-baseline" />
              <text x={chartLeft} y={chartTop - 10} className="tower-chart-caption">{percent(maxValue)}</text>
              <text x={chartLeft} y={chartBottom + 28} className="tower-chart-caption">9:30</text>
              <text x={chartRight} y={chartBottom + 28} textAnchor="end" className="tower-chart-caption">4:00</text>
              {raceRows.map(({ row, points, color, isYou }) => {
                const sampleCount = Math.max(2, Math.ceil(progress * 60) + 1)
                const visiblePoints = Array.from({ length: sampleCount }, (_, index) => {
                  const point = sample(points, progress * index / (sampleCount - 1))
                  return { progress: progress * index / (sampleCount - 1), ...point }
                })
                const path = visiblePoints.map((point, index) => (
                  `${index ? 'L' : 'M'} ${xFor(point.progress)} ${yFor(point.pnlPct)}`
                )).join(' ')
                const current = sample(points, progress)
                return (
                  <g key={row.user_id} className={isYou ? 'tower-race-player is-you' : 'tower-race-player'}>
                    <path d={path} fill="none" stroke={color} strokeWidth={isYou ? 4 : 2.5} strokeDasharray={isYou ? undefined : '7 5'} />
                    <circle cx={xFor(progress)} cy={yFor(current.pnlPct)} r={isYou ? 7 : 5.5} fill={color} className="tower-race-dot" />
                    {progress > 0.02 && (
                      <text x={xFor(progress)} y={yFor(current.pnlPct) - 12} textAnchor="middle" fill={color} className="tower-race-tag">
                        {row.user_id === userId ? 'YOU' : (row.display_name || 'PLAYER').slice(0, 11)}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="tower-race-legend">
            {raceRows.map(({ row, points, color, isYou }) => {
              const current = sample(points, progress)
              return (
                <div className={isYou ? 'tower-legend-row is-you' : 'tower-legend-row'} key={row.user_id}>
                  <span className="tower-legend-swatch" style={{ backgroundColor: color }} />
                  <strong>{isYou ? 'YOU' : row.display_name || 'PLAYER'}</strong>
                  <span>{floorLabel(Math.round(current.floor))}</span>
                  <b>{percent(current.pnlPct)}</b>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default function GroupStandings({ groups, activeGroupId, rows, userId, mode, isOpen, onClose }) {
  const scrollRef = useRef(null)
  const [scrollState, setScrollState] = useState({ top: 0, height: 0 })
  const [replayOpen, setReplayOpen] = useState(false)
  const activeGroup = groups.find((group) => group.id === activeGroupId)
  const players = useMemo(() => rows
    .map((row) => ({
      ...row,
      floor: Math.round(Number(row.current_floor) || 0),
      pnl: Number(row.pnl_percent) || 0,
      value: Number(row.current_value) || 10000 * (1 + (Number(row.pnl_percent) || 0) / 100),
    }))
    .sort((a, b) => b.floor - a.floor || b.pnl - a.pnl), [rows])
  const floorGroups = useMemo(() => {
    const grouped = new Map()
    for (const player of players) {
      const group = grouped.get(player.floor) || []
      group.push(player)
      grouped.set(player.floor, group)
    }
    return [...grouped.entries()]
  }, [players])
  const minFloor = Math.min(-8, ...players.map((row) => row.floor - 2))
  const maxFloor = Math.max(16, ...players.map((row) => row.floor + 2))
  const totalHeight = Math.max(960, (maxFloor - minFloor) * FLOOR_STEP + 160)
  const zeroY = maxFloor * FLOOR_STEP + 80
  const aboveFloor = Math.ceil((zeroY - scrollState.top) / FLOOR_STEP)
  const belowFloor = Math.floor((zeroY - scrollState.top - scrollState.height) / FLOOR_STEP)
  const aboveCount = players.filter((row) => row.floor > aboveFloor).length
  const belowCount = players.filter((row) => row.floor < belowFloor).length

  useEffect(() => {
    if (!isOpen || replayOpen) return undefined
    const frame = requestAnimationFrame(() => {
      const viewport = scrollRef.current
      if (!viewport) return
      viewport.scrollTop = Math.max(0, zeroY - viewport.clientHeight / 2)
      setScrollState({ top: viewport.scrollTop, height: viewport.clientHeight })
    })
    return () => cancelAnimationFrame(frame)
  }, [isOpen, replayOpen, zeroY])

  useEffect(() => {
    if (!isOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (replayOpen) setReplayOpen(false)
        else onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose, replayOpen])

  if (!isOpen) return null
  const closeStandings = () => {
    setReplayOpen(false)
    onClose()
  }

  const moveToFloor = (floor) => {
    const viewport = scrollRef.current
    if (!viewport) return
    viewport.scrollTo({ top: Math.max(0, zeroY - floor * FLOOR_STEP - viewport.clientHeight / 2), behavior: 'smooth' })
  }
  const rulerFloors = [aboveFloor, Math.round((aboveFloor + belowFloor) / 2), belowFloor]

  return (
    <div className="tower-standings-backdrop" role="presentation">
      <section className="tower-standings-dialog" role="dialog" aria-modal="true" aria-label="Group standings">
        <header className="tower-standings-header">
          <div className="tower-standings-title">
            <span className="tower-eyebrow">{mode === 'quick' ? 'QUICK REPLAY' : 'LIVE MARKET'} · GROUP STANDINGS</span>
            <h2>{activeGroup?.name || 'TRADING FLOOR'}</h2>
          </div>
          <div className="tower-standings-actions">
            {replayOpen ? (
              <button className="tower-replay-button" type="button" onClick={() => setReplayOpen(false)}>← TOWER</button>
            ) : (
              <button className="tower-replay-button" type="button" onClick={() => setReplayOpen(true)} disabled={!players.length}>▶ LIVE REPLAY</button>
            )}
            <button className="tower-back-button" type="button" onClick={closeStandings}>✕ BACK</button>
          </div>
        </header>
        {replayOpen ? (
          <GroupRaceReplay rows={players} userId={userId} />
        ) : (
          <div className="tower-view">
            <div
              className="tower-scroll-area"
              ref={scrollRef}
              onScroll={(event) => setScrollState({
                top: event.currentTarget.scrollTop,
                height: event.currentTarget.clientHeight,
              })}
            >
              <div className="tower-scroll-content" style={{ height: totalHeight }}>
                <div className="tower-facade" style={{ top: 0, height: totalHeight }}>
                  <div className="tower-facade-roof">WALL STREET</div>
                  {Array.from({ length: Math.ceil(totalHeight / 46) }, (_, index) => (
                    <span className="tower-window-row" key={index}>
                      <i /><i /><i /><i /><i />
                    </span>
                  ))}
                  <div className="tower-facade-entrance">GROUND FLOOR</div>
                </div>
                {Array.from({ length: maxFloor - minFloor + 1 }, (_, index) => maxFloor - index)
                  .filter((floor) => floor % 2 === 0 || floor === 0)
                  .map((floor) => {
                    const top = zeroY - floor * FLOOR_STEP
                    return (
                      <div className={floor === 0 ? 'tower-floor-line is-zero' : 'tower-floor-line'} key={floor} style={{ top }}>
                        <span>{floorLabel(floor)}</span>
                      </div>
                    )
                  })}
                {floorGroups.length ? (
                  floorGroups.map(([floor, floorPlayers]) => (
                    <div className="tower-player-level" key={floor} style={{ top: zeroY - floor * FLOOR_STEP }}>
                      {floorPlayers.map((player) => (
                        <div className={player.user_id === userId ? 'tower-player-marker is-you' : 'tower-player-marker'} key={player.user_id}>
                          <strong title={player.display_name || 'PLAYER'}>{player.display_name || 'PLAYER'}</strong>
                          <span className="tower-marker-floor">{floorLabel(player.floor)}</span>
                          <span className="tower-marker-value">{money(player.value)} <i>•</i> {percent(player.pnl)}</span>
                        </div>
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="tower-empty" style={{ top: zeroY - 42 }}>
                    No group runs are saved for this mode and day yet.
                  </div>
                )}
              </div>
            </div>
            <aside className="tower-floor-ruler" aria-label="Floor navigator">
              <button type="button" onClick={() => moveToFloor(Math.max(aboveFloor + 1, ...players.map((row) => row.floor)))} disabled={!aboveCount}>
                ▲ {aboveCount} ABOVE
              </button>
              <div className="tower-ruler-ticks">
                {rulerFloors.map((floor, index) => (
                  <span key={`${floor}-${index}`}>{floorLabel(floor)}<i /></span>
                ))}
              </div>
              <button type="button" onClick={() => moveToFloor(Math.min(belowFloor - 1, ...players.map((row) => row.floor)))} disabled={!belowCount}>
                ▼ {belowCount} BELOW
              </button>
            </aside>
          </div>
        )}
      </section>
    </div>
  )
}
