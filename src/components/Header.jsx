export default function Header({ marketLabel, onSettings, onEditCharacter, settingsLabel = 'Market settings' }) {
  return (
    <header className="topbar">
      <a className="wordmark" href="#" onClick={(event) => event.preventDefault()} aria-label="WALLY home">
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 5v14M7 5v14M17 5v14M21 5v14M3 8h18M3 16h18M9 7l3 10 3-10" /></svg></span>
        <span>WAL<span>LY</span></span>
      </a>
      <div className="topbar-meta"><span>{marketLabel || `DAILY WALL STREET DASH`}</span></div>
      <div className="topbar-actions">
        {onEditCharacter && <button className="edit-character-button" onClick={onEditCharacter}>Edit Character</button>}
        {onSettings && <button className="icon-btn settings-btn" aria-label={settingsLabel} title={settingsLabel} onClick={onSettings}>⚙</button>}
      </div>
    </header>
  )
}
