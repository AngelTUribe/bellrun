export default function HowToPlayModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card how-modal" role="dialog" aria-modal="true" aria-labelledby="how-title">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog">×</button>
        <div className="modal-eyebrow">YOUR TWO-MINUTE MARKET</div>
        <h2 id="how-title">A tiny trading day.<br /><span>A real big decision.</span></h2>
        <p className="modal-intro">No finance knowledge needed. Your $10,000 is pretend; the goal is to learn by playing.</p>
        <ol className="how-steps">
          <li><span>01</span><p><b>Pick a stock.</b> Watch four familiar companies move through a full simulated day.</p></li>
          <li><span>02</span><p><b>Choose a side.</b> Go long if you think the price rises, or short if you think it falls.</p></li>
          <li><span>03</span><p><b>Set your size.</b> Invest a quarter, half, or all your available cash. 2× leverage doubles gains and losses.</p></li>
          <li><span>04</span><p><b>Protect your trade.</b> Stop-loss and take-profit orders run automatically, even on other stocks.</p></li>
          <li><span>05</span><p><b>Beat the simple plan.</b> At the closing bell, compare your result with an equal split of all four stocks.</p></li>
        </ol>
        <div className="how-shortcuts"><span><kbd>1</kbd>–<kbd>4</kbd> switch stocks</span><span><kbd>SPACE</kbd> close position</span></div>
        <button className="primary-button modal-action" onClick={onClose}>Got it <span>→</span></button>
      </section>
    </div>
  )
}
