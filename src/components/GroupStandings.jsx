function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL +${floor}`
}

export default function GroupStandings({ groups, activeGroupId, rows, userId, onEnter, entering }) {
  const activeGroup = groups.find((group) => group.id === activeGroupId)
  if (!activeGroup) return null

  return (
    <div className="skyline-standings-overlay" aria-label={`${activeGroup.name} live standings`}>
      <div className="skyline-group-title">{activeGroup.name} · LIVE</div>
      {rows.map((row) => {
        const floor = Number(row.current_floor) || 0
        const offset = Math.max(-175, Math.min(165, floor * 13))
        const profit = Number(row.pnl_percent) || 0
        const sameFloor = rows.filter((candidate) => (Number(candidate.current_floor) || 0) === floor)
        const lane = (sameFloor.findIndex((candidate) => candidate.user_id === row.user_id) - (sameFloor.length - 1) / 2) * 44
        return (
          <div
            className={`skyline-player-marker${row.user_id === userId ? ' is-you' : ''}${profit < 0 ? ' is-down' : ''}`}
            key={row.user_id}
            style={{ '--marker-offset': `${offset}px`, '--marker-lane': `${lane}px` }}
            title={`${row.display_name} · ${floorLabel(floor)} · ${profit >= 0 ? '+' : ''}${profit.toFixed(2)}%`}
          >
            <span className="marker-name">{row.display_name}</span>
            <b>{floorLabel(floor)}</b>
            <small className={profit >= 0 ? 'gain' : 'loss'}>{profit >= 0 ? '+' : ''}{profit.toFixed(1)}%</small>
          </div>
        )
      })}
      {!rows.length && <span className="standings-empty">No live positions yet</span>}
      <button type="button" className="standings-enter-button" onClick={onEnter} disabled={entering}>▲ ENTER ELEVATOR ▲</button>
    </div>
  )
}
