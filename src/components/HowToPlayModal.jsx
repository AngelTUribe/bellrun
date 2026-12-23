export default function HowToPlayModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card how-modal" role="dialog" aria-modal="true" aria-labelledby="how-title">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog">×</button>
        <div className="modal-eyebrow">HOW TO PLAY</div>
        <h2 id="how-title">Trade the day.<br /><span>Ride every floor.</span></h2>
        <p className="modal-intro">No finance knowledge required. Every market day starts with $10,000 in pretend money.</p>
        <ol className="how-steps">
          <li><span>01</span><p><b>Quick Replay:</b> replay the previous trading day in two minutes. Play instantly as a guest.</p></li>
          <li><span>02</span><p><b>Live Market:</b> follow the 9:30 AM–4:00 PM ET session. When closed, review your portfolio and group standings.</p></li>
          <li><span>03</span><p><b>Allocate across three stocks.</b> Use the dollar shortcuts, slider, or even split. You can adjust trades until you lock them.</p></li>
          <li><span>04</span><p><b>Ride the elevator.</b> Every $10 gained or lost moves your floor. Use the chart tabs to compare the portfolio and each stock.</p></li>
          <li><span>05</span><p><b>Join friends on the skyline.</b> Sign in is optional for solo play and required only for group leagues.</p></li>
        </ol>
        <div className="how-shortcuts"><span><kbd>1</kbd>–<kbd>3</kbd> pick stocks</span><span>All portfolios are pretend money.</span></div>
        <button className="primary-button modal-action" onClick={onClose}>Let’s trade <span>→</span></button>
      </section>
    </div>
  )
}
