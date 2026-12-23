export default function ControlDeck({ locked, disabled, onLockTrades }) {
  return (
    <button
      type="button"
      className={`lock-trades-button${locked ? ' is-locked' : ''}`}
      onClick={onLockTrades}
      disabled={disabled || locked}
    >
      {locked ? 'TRADES LOCKED · RIDING' : 'LOCK TRADES & RIDE'}
    </button>
  )
}
