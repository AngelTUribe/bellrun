export default function HowToPlayModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card how-modal" role="dialog" aria-modal="true" aria-labelledby="how-title">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog">×</button>
        <div className="modal-eyebrow">HOW TO PLAY</div>
        <h2 id="how-title">Buy, sell,<br /><span>and beat the bull.</span></h2>
        <p className="modal-intro">No finance knowledge required. Your wallet starts with $10,000 in make-believe money.</p>
        <ol className="how-steps">
          <li><span>01</span><p><b>Pick one of today’s three stocks.</b> Everyone gets the same daily lineup.</p></li>
          <li><span>02</span><p><b>Buy a slice or go all in.</b> Each buy spends 25%, 50%, or all of your available cash.</p></li>
          <li><span>03</span><p><b>Sell whenever you like.</b> Cash out half your shares or sell the whole holding.</p></li>
          <li><span>04</span><p><b>Watch your portfolio.</b> Your character tracks your live return; the dashed Equal Split line is a benchmark, not a rival.</p></li>
          <li><span>05</span><p><b>At 4:00 PM, review your money chart.</b> The dashed line shows what equal buys-and-holds would have earned.</p></li>
        </ol>
        <div className="how-shortcuts"><span><kbd>1</kbd>–<kbd>3</kbd> pick stocks</span><span>Open ⚙ for a 15-second demo</span></div>
        <button className="primary-button modal-action" onClick={onClose}>Let’s race <span>→</span></button>
      </section>
    </div>
  )
}
