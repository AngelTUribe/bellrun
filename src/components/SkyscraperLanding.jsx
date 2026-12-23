export default function SkyscraperLanding({ onBegin, isEntering }) {
  return (
    <section className={`skyscraper-landing${isEntering ? ' is-entering' : ''}`} aria-label="WALLY trading lobby">
      <div className="tower-horizon" aria-hidden="true">
        <div className="tower tower-left">
          {Array.from({ length: 8 }, (_, floor) => (
            <div className="tower-floor" key={floor}>
              {Array.from({ length: 5 }, (_, windowIndex) => <i key={windowIndex} />)}
            </div>
          ))}
        </div>
        <div className="tower tower-main">
          <div className="tower-crown">WALLY</div>
          <div className="tower-window-grid">
            {Array.from({ length: 90 }, (_, windowIndex) => <i key={windowIndex} />)}
          </div>
        </div>
        <div className="tower tower-right">
          {Array.from({ length: 10 }, (_, floor) => (
            <div className="tower-floor" key={floor}>
              {Array.from({ length: 4 }, (_, windowIndex) => <i key={windowIndex} />)}
            </div>
          ))}
        </div>
      </div>
      <div className="lobby-panel">
        <span className="lobby-kicker">NEW YORK · MARKET FLOOR</span>
        <h1>WALL STREET</h1>
        <button className="begin-button" onClick={onBegin} disabled={isEntering}>
          <span>BEGIN TRADING</span>
          <b aria-hidden="true">→</b>
        </button>
      </div>
    </section>
  )
}
