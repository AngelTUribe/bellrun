function money(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

export default function Header({ dateLabel, puzzleNumber, portfolioValue, returnPercent, floorLabel, clock, timeLeft = '', timeLeftProgress = 0, timeLeftTone = '', dataSource = 'SIMULATED', onSettings, onHelp, onToggleSound, soundMuted = false, landing = false, playerName, signedIn = false, onSignOut, onHome }) {
  if (landing) {
    return (
      <header className="wally-landing-corner">
        {onHelp && <button className="wally-icon-button help-button" aria-label="How to play" title="How to play" onClick={onHelp}>?</button>}
        {onSettings && <button className="wally-icon-button" aria-label="Settings" title="Settings" onClick={onSettings}>⚙</button>}
      </header>
    )
  }

  return (
    <header className="wally-topbar">
      <a className="wally-wordmark" href="#" onClick={(event) => { event.preventDefault(); onHome?.() }} aria-label="Return to skyline home">
        <span className="wally-logo-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>WALLY</span>
      </a>
      <div className="wally-day">DAY #{puzzleNumber}<i />{dateLabel}</div>
      <div className="wally-hud-value">
        <span className="wally-hud-label">PORTFOLIO <b className={`market-source-badge${dataSource === 'SIMULATED' ? '' : ' is-real'}`}>{dataSource}</b></span>
        <strong>{money(portfolioValue)} <small className={returnPercent >= 0 ? 'gain' : 'loss'}>{returnPercent >= 0 ? '+' : ''}{returnPercent.toFixed(1)}%</small></strong>
      </div>
      <div className="wally-floor-badge">{floorLabel}</div>
      <div className={`wally-clock${timeLeftTone ? ` is-${timeLeftTone}` : ''}`}>
        <span className="clock-current"><i className={clock === 'READY' ? '' : 'clock-live'} />{clock}</span>
        {timeLeft && (
          <span className="clock-countdown">
            <strong>{timeLeft}</strong>
            <i><b style={{ width: `${timeLeftProgress}%` }} /></i>
          </span>
        )}
      </div>
      <div className="wally-header-actions">
        {onHome && <button type="button" className="wally-home-button" onClick={onHome}>HOME</button>}
        {onHelp && <button className="wally-icon-button help-button" aria-label="How to play" title="How to play" onClick={onHelp}>?</button>}
        <span className="wally-player-name">{playerName}</span>
        {signedIn && onSignOut && <button className="wally-icon-button" onClick={onSignOut} title="Sign out" aria-label="Sign out">↪</button>}
        {onToggleSound && <button className="wally-icon-button sound-button" aria-label={soundMuted ? 'Unmute elevator sounds' : 'Mute elevator sounds'} title={soundMuted ? 'Unmute elevator sounds' : 'Mute elevator sounds'} onClick={onToggleSound}>{soundMuted ? '♪̸' : '♪'}</button>}
        {onSettings && <button className="wally-icon-button" aria-label="Settings" title="Settings" onClick={onSettings}>⚙</button>}
      </div>
    </header>
  )
}
