import { positionAtQuickProgress } from '../utils/groupRace.js'

function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL +${floor}`
}

export default function GroupRaceLeaderboard({
  rows,
  progress,
  player,
  playerId,
  currentFloor,
  pnlPct,
  groupName,
}) {
  const racers = rows
    .filter((row) => row.user_id !== playerId)
    .map((row) => ({ ...row, ...positionAtQuickProgress(row, progress) }))

  if (playerId) {
    racers.push({
      user_id: playerId,
      display_name: player?.name || 'You',
      current_floor: currentFloor,
      floor: currentFloor,
      pnlPct,
      isYou: true,
    })
  }

  racers.sort((left, right) => (
    right.floor - left.floor || right.pnlPct - left.pnlPct
  ))

  return (
    <section className="group-race-panel" aria-label={`${groupName} Quick Replay group race`}>
      <header><span>GROUP RACE</span><b>{groupName}</b></header>
      <ol>
        {racers.map((racer, index) => (
          <li className={racer.isYou ? 'is-you' : ''} key={racer.user_id}>
            <span className="race-rank">{index + 1}</span>
            <span className="race-name">{racer.display_name}</span>
            <b>{floorLabel(Math.round(racer.floor))}</b>
            <small className={racer.pnlPct >= 0 ? 'gain' : 'loss'}>
              {racer.pnlPct >= 0 ? '+' : ''}{racer.pnlPct.toFixed(1)}%
            </small>
          </li>
        ))}
      </ol>
    </section>
  )
}
