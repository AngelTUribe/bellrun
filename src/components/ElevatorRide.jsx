import { useState } from 'react'

export default function ElevatorRide({ tickers = [], onExit }) {
  const [floor, setFloor] = useState(0)
  const tickerText = tickers.map((ticker) => {
    const price = ticker.price?.toFixed(2) || '—'
    return `${ticker.symbol}  $${price}`
  }).join('     ◆     ')

  return (
    <section className="elevator-ride" aria-label="Inside the WALLY building elevator">
      <div className="elevator-interior">
        <div className="elevator-ceiling" />
        <div className="elevator-back-wall">
          <div className="elevator-indicator">
            <div className="elevator-ticker" aria-label="Market ticker">
              <div className="elevator-ticker-track">
                <span>{tickerText || 'WALLY MARKET     ◆     WALL STREET'}</span>
                <span aria-hidden="true">{tickerText || 'WALLY MARKET     ◆     WALL STREET'}</span>
              </div>
            </div>
            <div className="elevator-direction" aria-label="Elevator direction">
              <span className="direction-arrow direction-down" aria-label="Down">↓</span>
              <span className="direction-arrow direction-up active" aria-label="Up">↑</span>
            </div>
          </div>
          <div className="elevator-trade-panel" aria-label="Trading controls">
            <button type="button" className="elevator-trade-button" disabled>BUY</button>
            <button type="button" className="elevator-trade-button" disabled>SELL</button>
          </div>
          <div className="elevator-door-frame">
            <div className="elevator-door-panel elevator-door-panel-left" />
            <div className="elevator-door-panel elevator-door-panel-right" />
            <div className="elevator-door-seam" />
            <div className="elevator-door-rail" />
          </div>
          <div className="elevator-control-panel" aria-label="Unnumbered floor buttons">
            <div className="elevator-floor-display" aria-live="polite">
              <span>CURRENT FLOOR</span><strong>{floor}</strong>
            </div>
            <div className="floor-buttons">
              {Array.from({ length: 8 }, (_, index) => (
                <button
                  type="button"
                  className={`floor-button${floor === index ? ' selected' : ''}`}
                  key={index}
                  aria-label={`Select floor ${index}`}
                  aria-pressed={floor === index}
                  onClick={() => setFloor(index)}
                />
              ))}
            </div>
            <button type="button" className="exit-button" onClick={onExit}>EXIT</button>
          </div>
          <div className="elevator-side-rail elevator-side-rail-left" />
          <div className="elevator-side-rail elevator-side-rail-right" />
        </div>
        <div className="elevator-flooring"><span /></div>
      </div>
    </section>
  )
}
