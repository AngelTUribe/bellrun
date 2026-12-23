export default function Header({ dateLabel, puzzleNumber, marketLabel, onSettings, onEditCharacter, settingsLabel = 'Arcade settings' }) {
  return (
    <header className="topbar">
      <a className="wordmark" href="#" onClick={(event) => event.preventDefault()} aria-label="BellRun home">
        <span className="bell-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17h10l-1.4-2.1V10a3.6 3.6 0 0 0-7.2 0v4.9L7 17Zm3.2 2a1.8 1.8 0 0 0 3.6 0M4.6 9a7.5 7.5 0 0 1 2.2-4.2m10.4 0A7.5 7.5 0 0 1 19.4 9" /></svg></span>
        <span>BELL<span>RUN</span></span>
      </a>
      <div className="topbar-meta"><span>{marketLabel || `DAILY MARKET #${puzzleNumber}`}</span><i />{dateLabel}</div>
      <div className="topbar-actions">
        {onEditCharacter && <button className="edit-character-button" onClick={onEditCharacter}>Edit Character</button>}
        {onSettings && <button className="icon-btn settings-btn" aria-label={settingsLabel} title={settingsLabel} onClick={onSettings}>⚙</button>}
      </div>
    </header>
  )
}
