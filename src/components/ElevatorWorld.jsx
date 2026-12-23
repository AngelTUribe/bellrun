import { useEffect, useRef, useState } from 'react'
import ControlDeck from './ControlDeck.jsx'
import ElevatorSummary from './ElevatorSummary.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import PortfolioChart from './PortfolioChart.jsx'
import Watchlist from './Watchlist.jsx'
import { playFloorDing, playMarketCloseDing } from '../utils/elevatorSound.js'

const ASSET_BASE = `${import.meta.env.BASE_URL}assets/elevator/`
const FLOOR_RUMBLE_MS = 250
const ARRIVAL_SUMMARY_DELAY_MS = 2000

function floorFromValue(value) {
  return Math.round((value - 10000) / 10)
}

function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

function performanceExpression(floor, direction, portfolioValue) {
  const profit = portfolioValue - 10000
  if (floor >= 3 || profit >= 500) return 'ecstatic'
  if (floor <= -3 || profit <= -500) return 'sad'
  if (direction > 0 || profit > 0) return 'happy'
  if (direction < 0 || profit < 0) return 'worried'
  return 'neutral'
}

export default function ElevatorWorld({
  portfolioValue = 10000,
  player,
  players = [],
  session,
  selectedTicker,
  chartOpen,
  onSelectStock,
  onCloseChart,
  onAllocate,
  onEvenSplit,
  onSell,
  onLockTrades,
  onSelectChartTicker,
  onReturnToSkyline,
  dailyNumber,
}) {
  const inputRef = useRef({ portfolioValue, player, players })
  const cameraFloorRef = useRef(floorFromValue(portfolioValue))
  const previousShownFloorRef = useRef(floorFromValue(portfolioValue))
  const rumbleTimerRef = useRef(0)
  const closeDingPlayedRef = useRef(false)
  const [displayFloor, setDisplayFloor] = useState(() => floorFromValue(portfolioValue))
  const [moving, setMoving] = useState(false)
  const [direction, setDirection] = useState(0)
  const [rumbling, setRumbling] = useState(false)
  const [summaryVisible, setSummaryVisible] = useState(false)
  const arriving = Boolean(session?.finished && session.result)

  useEffect(() => {
    inputRef.current = { portfolioValue, player, players }
  }, [portfolioValue, player, players])

  useEffect(() => {
    let active = true
    let frame = 0
    const animateFloor = () => {
      if (!active) return
      const targetFloor = floorFromValue(inputRef.current.portfolioValue)
      const difference = targetFloor - cameraFloorRef.current
      const nextFloor = Math.abs(difference) < 0.004
        ? targetFloor
        : cameraFloorRef.current + difference * 0.055
      cameraFloorRef.current = nextFloor
      const directionNow = Math.sign(difference)
      const shownFloor = Math.round(nextFloor)
      const movingNow = Math.abs(targetFloor - nextFloor) > 0.04

      setMoving((current) => current === movingNow ? current : movingNow)
      setDirection((current) => current === directionNow ? current : directionNow)
      if (shownFloor !== previousShownFloorRef.current) {
        playFloorDing(shownFloor > previousShownFloorRef.current ? 'up' : 'down')
        previousShownFloorRef.current = shownFloor
        setDisplayFloor(shownFloor)
        setRumbling(false)
        window.requestAnimationFrame(() => setRumbling(true))
        window.clearTimeout(rumbleTimerRef.current)
        rumbleTimerRef.current = window.setTimeout(() => setRumbling(false), FLOOR_RUMBLE_MS)
      }
      frame = window.requestAnimationFrame(animateFloor)
    }

    frame = window.requestAnimationFrame(animateFloor)
    return () => {
      active = false
      window.cancelAnimationFrame(frame)
      window.clearTimeout(rumbleTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!session?.finished || !session.result) {
      closeDingPlayedRef.current = false
      return undefined
    }

    if (!closeDingPlayedRef.current) {
      playMarketCloseDing()
      closeDingPlayedRef.current = true
    }
    const timer = window.setTimeout(() => setSummaryVisible(true), ARRIVAL_SUMMARY_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [session?.finished, session?.result])

  const otherPlayers = players.filter((entry) => entry.id !== player?.id)
  const avatarExpression = performanceExpression(displayFloor, direction, portfolioValue)
  const market = session?.market
  const ticker = market?.stocks?.[selectedTicker]
  const currentHolding = session?.holdings?.[selectedTicker] || { shares: 0, averagePrice: 0 }
  const currentPrice = ticker?.prices?.[session?.minute || 0] || 0

  return (
    <div className={`elevator-world${arriving ? ' is-arriving' : ''}${session?.finished ? ' is-finished' : ''}`}>
      <div className="elevator-stage-frame">
        <div className={`elevator-stage${rumbling && !arriving ? ' cabin-rumbling' : ''}`}>
          <div className={`elevator-camera${arriving ? ' arrival-zoom' : ''}`}>
            <div className="elevator-door-backdrop" />
            <img className={`elevator-door elevator-door-left${arriving ? ' door-open' : ''}`} src={`${ASSET_BASE}door-left.png`} alt="" draggable="false" />
            <img className={`elevator-door elevator-door-right${arriving ? ' door-open' : ''}`} src={`${ASSET_BASE}door-right.png`} alt="" draggable="false" />
            {player && (
              <div className={`elevator-passenger mood-${avatarExpression}`} role="img" aria-label={`${player.name}, ${avatarExpression}`} title={`${player.name} is ${avatarExpression}`}>
                <CharacterAvatar avatarConfig={player.avatarConfig} expression={avatarExpression} size={128} decorative />
                <span className="elevator-mood-caption">{avatarExpression}</span>
              </div>
            )}
            <img className="elevator-background-art" src={`${ASSET_BASE}elevator-bg.png`} alt="" draggable="false" />
          </div>

          <div className={`elevator-floor-sign${moving ? ' floor-sign-moving' : ''}${arriving ? ' floor-sign-arrival' : ''}`} aria-live="polite">
            <span>{floorLabel(displayFloor)}</span>
            <i className={direction > 0 ? 'floor-arrow-up' : direction < 0 ? 'floor-arrow-down' : ''}>
              {direction > 0 ? '▲' : direction < 0 ? '▼' : '◆'}
            </i>
          </div>
          <div className={`elevator-button-glow${direction > 0 ? ' button-going-up' : direction < 0 ? ' button-going-down' : ''}${moving ? ' button-active' : ''}`} />

          {otherPlayers.map((entry) => {
            const markerFloor = Math.round((entry.currentReturn || 0) * 10)
            return (
              <div className="elevator-real-player" key={entry.id} title={`${entry.name} · ${floorLabel(markerFloor)}`}>
                <CharacterAvatar avatarConfig={entry.avatarConfig} expression={performanceExpression(markerFloor, 0, 10000 + (entry.currentReturn || 0) * 100)} size={36} decorative />
                <span>{floorLabel(markerFloor)}</span>
              </div>
            )
          })}

          {market && !session?.finished && (
            <section className="elevator-left-panel" aria-label="Live trading controls">
              <div className="elevator-panel-heading"><span>MARKET BOARD</span><b>{session ? 'LIVE' : ''}</b></div>
              <Watchlist
                stocks={market.tickers}
                market={market}
                minute={session.minute}
                selected={selectedTicker}
                holdings={session.holdings}
                cash={session.cash}
                locked={session.tradingLocked || session.finished}
                onSelect={onSelectStock}
                onAllocate={onAllocate}
                onEvenSplit={onEvenSplit}
              />
              {chartOpen && ticker && (
                <div className="elevator-chart-drawer">
                  <button type="button" className="elevator-chart-close" onClick={onCloseChart} aria-label="Close price chart">×</button>
                  <PortfolioChart session={session} selectedTicker={selectedTicker} onSelectTicker={onSelectChartTicker} />
                </div>
              )}
              <ControlDeck
                ticker={selectedTicker}
                price={currentPrice}
                cash={session.cash}
                portfolioValue={portfolioValue}
                shares={currentHolding.shares}
                averagePrice={currentHolding.averagePrice}
                locked={session.tradingLocked || session.finished}
                disabled={session.finished}
                onAllocate={onAllocate}
                onSell={onSell}
                onLockTrades={onLockTrades}
              />
            </section>
          )}

          {session?.finished && <div className="elevator-arrival-flash" aria-hidden="true" />}
        </div>
      </div>
      <span className="elevator-world-status">{player ? `${player.name} · ${floorLabel(displayFloor)}` : `WALLY · ${floorLabel(displayFloor)}`}</span>
      {summaryVisible && session?.result && (
        <ElevatorSummary
          result={session.result}
          dailyNumber={dailyNumber}
          onReturnToSkyline={onReturnToSkyline}
        />
      )}
    </div>
  )
}
