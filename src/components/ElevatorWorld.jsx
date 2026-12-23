import { useEffect, useRef, useState } from 'react'
import ControlDeck from './ControlDeck.jsx'
import ElevatorSummary from './ElevatorSummary.jsx'
import GroupRaceLeaderboard from './GroupRaceLeaderboard.jsx'
import PortfolioChart from './PortfolioChart.jsx'
import QuickTradeBar from './QuickTradeBar.jsx'
import Watchlist from './Watchlist.jsx'
import { playFloorDing, playMarketCloseDing } from '../utils/elevatorSound.js'
import { SESSION_MINUTES, STARTING_BALANCE } from '../utils/marketData.js'

const ASSET_BASE = `${import.meta.env.BASE_URL}assets/elevator/`
const FLOOR_RUMBLE_MS = 250
const ARRIVAL_SUMMARY_DELAY_MS = 2000

function floorFromValue(value) {
  return Math.round((value - 10000) / 10)
}

function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

export default function ElevatorWorld({
  portfolioValue = 10000,
  player,
  session,
  selectedTicker,
  chartOpen,
  onSelectStock,
  onCloseChart,
  onAllocate,
  onSell,
  onLockTrades,
  onSelectChartTicker,
  onReturnToSkyline,
  dailyNumber,
  groupName = '',
  groupRows = [],
  userId = '',
}) {
  const inputRef = useRef({ portfolioValue, player })
  const cameraFloorRef = useRef(floorFromValue(portfolioValue))
  const previousShownFloorRef = useRef(floorFromValue(portfolioValue))
  const rumbleTimerRef = useRef(0)
  const closeDingPlayedRef = useRef(false)
  const [displayFloor, setDisplayFloor] = useState(() => floorFromValue(portfolioValue))
  const [moving, setMoving] = useState(false)
  const [direction, setDirection] = useState(0)
  const [rumbling, setRumbling] = useState(false)
  const [summaryVisible, setSummaryVisible] = useState(false)
  const [mobilePanelTab, setMobilePanelTab] = useState('trade')
  const arriving = Boolean(session?.finished && session.result)

  useEffect(() => {
    inputRef.current = { portfolioValue, player }
  }, [portfolioValue, player])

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

  const market = session?.market
  const ticker = market?.stocks?.[selectedTicker]
  const quickProgress = session?.mode === 'quick'
    ? Math.max(0, Math.min(1, session.minute / (SESSION_MINUTES - 1)))
    : 0
  const currentPnlPct = ((portfolioValue - STARTING_BALANCE) / STARTING_BALANCE) * 100

  return (
    <div className={`elevator-world${arriving ? ' is-arriving' : ''}${session?.finished ? ' is-finished' : ''}`}>
      <div className="elevator-stage-frame">
        <div className="elevator-stage">
          <div className={`elevator-camera${arriving ? ' arrival-zoom' : ''}${rumbling && !arriving ? ' cabin-rumbling' : ''}`}>
            <div className="elevator-door-backdrop" />
            <img className={`elevator-door elevator-door-left${arriving ? ' door-open' : ''}`} src={`${ASSET_BASE}door-left.png`} alt="" draggable="false" />
            <img className={`elevator-door elevator-door-right${arriving ? ' door-open' : ''}`} src={`${ASSET_BASE}door-right.png`} alt="" draggable="false" />
            <img className="elevator-background-art" src={`${ASSET_BASE}elevator-bg.png`} alt="" draggable="false" />
          </div>

          <div className={`elevator-floor-sign${moving ? ' floor-sign-moving' : ''}${Math.abs(displayFloor) >= 10 ? ' floor-sign-multi-digit' : ''}${Math.abs(displayFloor) >= 100 ? ' floor-sign-three-digit' : ''}`} aria-live="polite">
            <span>{floorLabel(displayFloor)}</span>
            <i className={direction > 0 ? 'floor-arrow-up' : direction < 0 ? 'floor-arrow-down' : ''}>
              {direction > 0 ? '▲' : direction < 0 ? '▼' : '◆'}
            </i>
          </div>
          <div className={`elevator-button-glow${direction > 0 ? ' button-going-up' : direction < 0 ? ' button-going-down' : ''}${moving ? ' button-active' : ''}`} />

          {session?.mode === 'quick' && !session.finished && groupName && (
            <GroupRaceLeaderboard
              rows={groupRows}
              progress={quickProgress}
              player={player}
              playerId={userId}
              currentFloor={floorFromValue(portfolioValue)}
              pnlPct={currentPnlPct}
              groupName={groupName}
            />
          )}

          {session?.finished && <div className="elevator-arrival-flash" aria-hidden="true" />}
        </div>
      </div>
      <div className="elevator-interface">
        {market && !session?.finished && (
          <>
            <section className="elevator-left-panel" aria-label="Live trading controls">
              <div className="mobile-panel-tabs" role="tablist" aria-label="Elevator panel">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobilePanelTab === 'trade'}
                  className={mobilePanelTab === 'trade' ? 'active' : ''}
                  onClick={() => setMobilePanelTab('trade')}
                >
                  TRADE
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobilePanelTab === 'chart'}
                  className={mobilePanelTab === 'chart' ? 'active' : ''}
                  onClick={() => setMobilePanelTab('chart')}
                >
                  CHART
                </button>
              </div>
              <div className="mobile-panel-body">
                <div className={`mobile-trade-content${mobilePanelTab === 'trade' ? ' is-active' : ''}`}>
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
                  />
                  <ControlDeck
                    locked={session.tradingLocked || session.finished}
                    disabled={session.finished}
                    onLockTrades={onLockTrades}
                  />
                </div>
                <div className={`mobile-chart-content${mobilePanelTab === 'chart' ? ' is-active' : ''}`}>
                  {ticker && (
                    <>
                      <PortfolioChart
                        session={session}
                        selectedTicker={selectedTicker}
                        onSelectTicker={onSelectChartTicker}
                        initialTab="portfolio"
                      />
                      <QuickTradeBar
                        stock={ticker}
                        price={ticker.prices[Math.max(0, session.minute)]}
                        holding={session.holdings[selectedTicker]}
                        cash={session.cash}
                        locked={session.tradingLocked || session.finished}
                        onAllocate={onAllocate}
                        onSell={onSell}
                      />
                    </>
                  )}
                </div>
              </div>
            </section>
            {chartOpen && ticker && (
              <aside className="elevator-chart-drawer" aria-label={`${selectedTicker} chart and trading controls`}>
                <button type="button" className="elevator-chart-close" onClick={onCloseChart} aria-label="Close price chart">×</button>
                <PortfolioChart
                  session={session}
                  selectedTicker={selectedTicker}
                  onSelectTicker={onSelectChartTicker}
                  initialTab={selectedTicker}
                />
                <QuickTradeBar
                  stock={ticker}
                  price={ticker.prices[Math.max(0, session.minute)]}
                  holding={session.holdings[selectedTicker]}
                  cash={session.cash}
                  locked={session.tradingLocked || session.finished}
                  onAllocate={onAllocate}
                  onSell={onSell}
                />
              </aside>
            )}
          </>
        )}
      </div>
      <span className="elevator-world-status">{player ? `${player.name} · ${floorLabel(displayFloor)}` : `WALLY · ${floorLabel(displayFloor)}`}</span>
      {summaryVisible && session?.result && (
        <ElevatorSummary
          result={session.result}
          dailyNumber={dailyNumber}
          groupName={groupName}
          groupRows={groupRows}
          userId={userId}
          onReturnToSkyline={onReturnToSkyline}
        />
      )}
    </div>
  )
}
