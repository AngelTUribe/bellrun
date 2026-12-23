import { useEffect, useMemo, useState } from 'react'
import PixelWallStreet from './PixelWallStreet.jsx'
import { SESSION_MINUTES, STARTING_BALANCE, marketTime } from '../utils/marketData.js'

function formatCurrency(value) {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function getRaceMinute(racer, minute) {
  return racer.history[Math.min(SESSION_MINUTES - 1, minute)] ?? STARTING_BALANCE
}

export default function ResultsModal({ result, dailyNumber, onClose }) {
  const [copied, setCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const [replayKey, setReplayKey] = useState(0)
  const [replay, setReplay] = useState({ progress: 0, playing: true })
  const racers = useMemo(() => Array.isArray(result.racers) ? result.racers : [], [result.racers])
  const finalOrder = useMemo(() => racers.map((racer) => {
    const balance = getRaceMinute(racer, SESSION_MINUTES - 1)
    return { ...racer, balance, returnPercent: ((balance / STARTING_BALANCE) - 1) * 100 }
  }).sort((a, b) => b.balance - a.balance), [racers])
  const playerRank = finalOrder.findIndex((racer) => racer.id === 'you') + 1
  const alpha = result.returnPercent - result.benchmarkReturnPercent
  const gameLabel = `#${dailyNumber}`
  const share = `BellRun ${gameLabel} 🏁\n🏆 Place ${playerRank}/${finalOrder.length} · ${result.returnPercent >= 0 ? '+' : ''}${result.returnPercent.toFixed(1)}% · ${formatCurrency(result.finalBalance)}\n${alpha >= 0 ? `📈 Beat Equal Split by +${alpha.toFixed(1)}%` : `📉 Equal Split beat you by ${Math.abs(alpha).toFixed(1)}%`}\n${finalOrder.map((racer) => racer.id === 'you' ? '🐱' : racer.id === 'split' ? '🤖' : '🏃').join(' | ')}`

  useEffect(() => {
    let active = true
    const startedAt = performance.now()
    const timer = window.setInterval(() => {
      if (!active) return
      const progress = Math.min(1, (performance.now() - startedAt) / 4000)
      setReplay({ progress, playing: progress < 1 })
      if (progress === 1) window.clearInterval(timer)
    }, 40)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [replayKey])

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(share)
      setCopied(true)
      setShareError('')
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      console.error('Unable to copy the BellRun result to the clipboard.', error)
      setShareError('Could not copy the result. Check clipboard permissions and try again.')
    }
  }

  const replayMinute = Math.floor(replay.progress * (SESSION_MINUTES - 1))
  const replayClock = replay.progress >= 1 ? '4:00 PM' : marketTime(replayMinute)
  const currentRacers = racers.map((racer) => ({ ...racer, value: getRaceMinute(racer, replayMinute) }))
  const podium = [1, 0, 2].map((index) => finalOrder[index]).filter(Boolean)

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card results-modal" role="dialog" aria-modal="true" aria-labelledby="results-title">
        <button className="modal-close" onClick={onClose} aria-label="Close results">×</button>
        <div className="modal-eyebrow">THE CLOSING BELL · {replayClock}</div>
        <h2 id="results-title">Wall Street <span>Dash!</span></h2>
        <p className="results-subtitle">A whole trading day. Six tiny egos. One glorious finish.</p>
        <PixelWallStreet racers={currentRacers} tickers={result.tickers || []} replayProgress={replay.progress} className="replay-canvas" />
        {replay.playing ? (
          <div className="replay-status"><span className="replay-spinner">◆</span>REPLAYING THE DAY <b>{Math.round(replay.progress * 100)}%</b></div>
        ) : (
          <>
            <section className="podium-section" aria-label="Final race podium">
              <div className="podium-confetti" aria-hidden="true">✦ ◆ ✧ ★ ◆ ✦</div>
              <div className="podium-row">
                {podium.map((racer, index) => {
                  const place = index === 0 ? 2 : index === 1 ? 1 : 3
                  const exact = racer.id === 'you'
                  return (
                    <div className={`podium-place podium-${place}${exact ? ' podium-player' : ''}`} key={racer.id}>
                      <strong>{place === 1 ? '1ST' : place === 2 ? '2ND' : '3RD'}</strong>
                      <span>{place === 1 ? '👑 ' : ''}{racer.id === 'you' ? '🐱 YOU' : racer.id === 'split' ? '🤖 SPLIT' : racer.name.split(' ')[0]}</span>
                      <small>{racer.returnPercent >= 0 ? '+' : ''}{racer.returnPercent.toFixed(1)}%</small>
                      <i />
                    </div>
                  )
                })}
              </div>
            </section>
            <div className="results-score">
              <div><span>YOUR FINISH</span><strong>#{playerRank} <small>OF {finalOrder.length}</small></strong></div>
              <div><span>FINAL BALANCE</span><strong>{formatCurrency(result.finalBalance)}</strong></div>
              <div><span>DAY RETURN</span><strong className={result.returnPercent >= 0 ? 'gain' : 'loss'}>{result.returnPercent >= 0 ? '+' : ''}{result.returnPercent.toFixed(2)}%</strong></div>
            </div>
            <div className={`alpha-badge ${alpha >= 0 ? 'alpha-positive' : 'alpha-negative'}`}>
              {alpha >= 0 ? `YOU BEAT EQUAL SPLIT BY +${alpha.toFixed(1)}%` : `EQUAL SPLIT BEAT YOU BY ${Math.abs(alpha).toFixed(1)}%`}
            </div>
            <div className="result-actions">
              <button className="primary-button share-button" onClick={handleShare}>{copied ? 'Copied!' : 'Share result'} <span>{copied ? '✓' : '↗'}</span></button>
              <button className="secondary-button replay-button" onClick={() => { setReplay({ progress: 0, playing: true }); setReplayKey((value) => value + 1) }}>Watch Day Replay <span>↻</span></button>
            </div>
            {copied && <div className="copy-toast" role="status">COPIED TO CLIPBOARD!</div>}
            {shareError && <p className="share-error" role="alert">{shareError}</p>}
          </>
        )}
      </section>
    </div>
  )
}
