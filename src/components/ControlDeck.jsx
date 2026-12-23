const tip = {
  long: 'Profit when the stock price rises.',
  short: 'Profit if this stock price falls.',
  leverage: 'Control twice the shares, double risk.',
  stop: 'Automatically close if losses reach this level.',
  target: 'Automatically close when gains reach this level.',
}

function TipButton({ children, className = '', title, onClick, active, disabled }) {
  return <button className={`${className}${active ? ' is-active' : ''}`} title={title} onClick={onClick} disabled={disabled} data-tip={title}>{children}<span className="tooltip-text" role="tooltip">{title}</span></button>
}

export default function ControlDeck({
  ticker, position, direction, setDirection, leverage, setLeverage, size, setSize,
  cash, tradesRemaining, onOpen, onClose, onSetStop, onSetTarget, disabled,
}) {
  const canOpen = !position && tradesRemaining > 0 && cash > 1 && !disabled
  if (position) {
    return (
      <section className="control-deck">
        <div className="position-info"><div><span className="deck-label">YOUR {position.direction.toUpperCase()} POSITION</span><strong>{ticker} · {position.leverage}×</strong></div><div className="position-margin"><span>CASH IN USE</span><b>${position.margin.toFixed(2)}</b></div></div>
        <div className="safety-row">
          <span className="deck-label">AUTOMATIC SAFETY</span>
          <div className="safety-pills">
            {[0.02, 0.05].map((value) => <TipButton key={value} className="safety-pill stop-pill" title={tip.stop} active={position.stop === value} onClick={() => onSetStop(position.stop === value ? null : value)} disabled={disabled}>Stop -{value * 100}%</TipButton>)}
            {[0.03, 0.06].map((value) => <TipButton key={value} className="safety-pill target-pill" title={tip.target} active={position.target === value} onClick={() => onSetTarget(position.target === value ? null : value)} disabled={disabled}>Target +{value * 100}%</TipButton>)}
          </div>
        </div>
        <button className="close-position" onClick={onClose} disabled={disabled}>CLOSE POSITION <span>Space</span></button>
      </section>
    )
  }

  return (
    <section className="control-deck">
      <div className="deck-top">
        <div><span className="deck-label">DIRECTION</span><div className="segmented-control">
          <TipButton className="segment long-segment" title={tip.long} active={direction === 'long'} onClick={() => setDirection('long')} disabled={disabled}>LONG</TipButton>
          <TipButton className="segment short-segment" title={tip.short} active={direction === 'short'} onClick={() => setDirection('short')} disabled={disabled}>SHORT</TipButton>
        </div></div>
        <div><span className="deck-label">LEVERAGE</span><div className="segmented-control leverage-toggle">
          <button className={`segment${leverage === 1 ? ' is-active' : ''}`} onClick={() => setLeverage(1)} disabled={disabled}>1×</button>
          <TipButton className="segment" title={tip.leverage} active={leverage === 2} onClick={() => setLeverage(2)} disabled={disabled}>2×</TipButton>
        </div></div>
        <div><span className="deck-label">USE AVAILABLE CASH</span><div className="size-toggle">
          {[{ label: '25%', value: 0.25 }, { label: '50%', value: 0.5 }, { label: 'ALL IN', value: 1 }].map((option) => <button key={option.value} className={`size-button${size === option.value ? ' size-active' : ''}`} onClick={() => setSize(option.value)} disabled={disabled}>{option.label}</button>)}
        </div></div>
        <button className={`trade-submit ${direction}`} onClick={onOpen} disabled={!canOpen}>{tradesRemaining <= 0 ? 'NO TRADES LEFT' : `OPEN ${direction.toUpperCase()}`} <span>{ticker}</span></button>
      </div>
      {tradesRemaining === 0 && <p className="deck-footnote">Trade limit reached. Your open positions remain protected.</p>}
      <div className="deck-disclaimer">SIMULATED MARKET · NO REAL MONEY INVOLVED</div>
    </section>
  )
}
