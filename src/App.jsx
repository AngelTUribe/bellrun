import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ControlDeck from './components/ControlDeck.jsx'
import CharacterModal from './components/CharacterModal.jsx'
import ElevatorWorld from './components/ElevatorWorld.jsx'
import Header from './components/Header.jsx'
import HowToPlayModal from './components/HowToPlayModal.jsx'
import PixelSkylineBg from './components/PixelSkylineBg.jsx'
import ResultsModal from './components/ResultsModal.jsx'
import StockChart from './components/StockChart.jsx'
import Watchlist from './components/Watchlist.jsx'
import {
  benchmarkValue,
  cacheMarketDay,
  dailyNumber,
  generateMarketDay,
  getCachedMarketDay,
  getDailyTickers,
  loadMarketDay,
  marketTime,
  SESSION_DURATION_MS,
  SESSION_MINUTES,
  STARTING_BALANCE,
} from './utils/marketData.js'
import { DEFAULT_AVATAR } from './utils/avatar.js'
import './App.css'

const API_KEY_STORAGE = 'wally-twelve-data-key'
const FAST_FORWARD_KEY = 'wally-fast-forward'
const PROFILE_STORAGE_KEY = 'wally-player-profile'
const PLAYERS_STORAGE_KEY = 'wally-players'
const SESSION_VERSION = 2
const FAST_SESSION_DURATION_MS = 15000

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function readStorage(key, fallback) {
  try {
    let stored = window.localStorage.getItem(key)
    if (stored == null) {
      const oldKey = legacyStorageKey(key)
      const legacy = oldKey ? window.localStorage.getItem(oldKey) : null
      if (legacy != null) {
        window.localStorage.setItem(key, legacy)
        window.localStorage.removeItem(oldKey)
        stored = legacy
      }
    }
    return stored ? JSON.parse(stored) : fallback
  } catch (error) {
    console.error(`Unable to read Wally storage key "${key}".`, error)
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Unable to save Wally storage key "${key}".`, error)
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key)
    const oldKey = legacyStorageKey(key)
    if (oldKey) window.localStorage.removeItem(oldKey)
  } catch (error) {
    console.error(`Unable to clear Wally storage key "${key}".`, error)
  }
}

function migrateLegacyStorage() {
  try {
    const oldKeys = Object.keys(window.localStorage).filter((key) => key.startsWith('bellrun-'))
    oldKeys.forEach((oldKey) => {
      const newKey = oldKey.replace(/^bellrun-/, 'wally-')
      const value = window.localStorage.getItem(oldKey)
      if (value == null) return
      if (window.localStorage.getItem(newKey) == null) {
        window.localStorage.setItem(newKey, value)
      }
      if (window.localStorage.getItem(newKey) != null) window.localStorage.removeItem(oldKey)
    })
  } catch (error) {
    console.error('Unable to migrate older Wally browser data.', error)
  }
}

if (typeof window !== 'undefined') migrateLegacyStorage()

function legacyStorageKey(key) {
  const directKeys = {
    'wally-twelve-data-key': 'bellrun-twelve-data-key',
    'wally-fast-forward': 'bellrun-fast-forward',
    'wally-player-profile': 'bellrun-player-profile',
    'wally-players': 'bellrun-players',
  }
  if (directKeys[key]) return directKeys[key]
  if (key.startsWith('wally-session-market-')) return key.replace('wally-session-market-', 'bellrun-session-market-')
  if (key.startsWith('wally-session-v2-')) return key.replace('wally-session-v2-', 'bellrun-session-v2-')
  if (key.startsWith('wally-result-')) return key.replace('wally-result-', 'bellrun-result-')
  return null
}

function readApiKey() {
  try {
    let apiKey = window.localStorage.getItem(API_KEY_STORAGE)
    const legacy = window.localStorage.getItem('bellrun-twelve-data-key')
    if (!apiKey && legacy) {
      window.localStorage.setItem(API_KEY_STORAGE, legacy)
      window.localStorage.removeItem('bellrun-twelve-data-key')
      apiKey = legacy
    }
    return apiKey || import.meta.env.VITE_TWELVE_DATA_KEY || ''
  } catch (error) {
    console.error('Unable to read the Wally Twelve Data key.', error)
    return import.meta.env.VITE_TWELVE_DATA_KEY || ''
  }
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function sessionStorageKey(dateKey) {
  return `wally-session-v2-${dateKey}`
}

function marketSnapshotKey(dateKey, symbols) {
  return `wally-session-market-${dateKey}-${[...symbols].sort().join('-')}`
}

function restoreSession(dateKey, market, profile) {
  const saved = readStorage(sessionStorageKey(dateKey), null)
  if (!saved || saved.version !== SESSION_VERSION || saved.dateKey !== dateKey || !saved.session) return null
  const symbols = market.tickers.map((ticker) => ticker.symbol)
  if (!Array.isArray(saved.symbols) || saved.symbols.length !== symbols.length || saved.symbols.some((symbol, index) => symbol !== symbols[index])) return null
  const savedMarket = readStorage(marketSnapshotKey(dateKey, symbols), null)
  const savedMarketSymbols = savedMarket?.tickers?.map((ticker) => ticker.symbol)
  const marketIsValid = Boolean(savedMarket?.stocks)
    && savedMarketSymbols?.length === symbols.length
    && savedMarketSymbols.every((symbol, index) => symbol === symbols[index])
    && symbols.every((symbol) => savedMarket.stocks[symbol]?.prices.length === SESSION_MINUTES)
  const restoredSession = {
    ...saved.session,
    market: marketIsValid ? savedMarket : market,
    player: saved.session.player || profile,
    trades: Array.isArray(saved.session.trades) ? saved.session.trades : [],
  }
  if (restoredSession.finished && !Array.isArray(restoredSession.result?.players)) {
    restoredSession.result = makeResult(
      restoredSession.market,
      restoredSession.cash,
      restoredSession.minute,
      restoredSession.history || [],
      restoredSession.tradesUsed || 0,
      restoredSession.player,
    )
  }
  return restoredSession
}

function getDailyResult(dateKey) {
  const result = readStorage(`wally-result-${dateKey}`, null)
  return result?.version === SESSION_VERSION && Array.isArray(result.players) ? result : null
}

function portfolioValue(cash, holdings, market, minute) {
  return market.tickers.reduce((total, ticker) => {
    const shares = holdings[ticker.symbol]?.shares || 0
    return total + shares * market.stocks[ticker.symbol].prices[minute]
  }, cash)
}

function makeEquityHistory(history) {
  let historyIndex = 0
  let lastValue = STARTING_BALANCE
  return Array.from({ length: SESSION_MINUTES }, (_, minute) => {
    while (historyIndex < history.length && history[historyIndex].minute <= minute) {
      lastValue = history[historyIndex].portfolio
      historyIndex += 1
    }
    return lastValue
  })
}

function makePlayerRecord(profile, history) {
  const savedProfile = profile || { id: 'local-player', name: 'YOU', avatarConfig: DEFAULT_AVATAR }
  const equityHistory = makeEquityHistory(history)
  const currentValue = history[history.length - 1]?.portfolio || STARTING_BALANCE
  return {
    id: savedProfile.id,
    name: savedProfile.name,
    avatarConfig: savedProfile.avatarConfig || DEFAULT_AVATAR,
    equityHistory,
    currentReturn: ((currentValue / STARTING_BALANCE) - 1) * 100,
  }
}

function upsertPlayer(players, player) {
  return [...players.filter((entry) => entry.id !== player.id), player]
}

function makeSession(market, fastForward, player) {
  const holdings = Object.fromEntries(market.tickers.map((ticker) => [ticker.symbol, { shares: 0, averagePrice: 0 }]))
  return {
    market,
    startedAt: Date.now(),
    durationMs: fastForward ? FAST_SESSION_DURATION_MS : SESSION_DURATION_MS,
    minute: 0,
    cash: STARTING_BALANCE,
    holdings,
    tradesUsed: 0,
    trades: [],
    player,
    history: [{ minute: 0, portfolio: STARTING_BALANCE, benchmark: STARTING_BALANCE }],
    finished: false,
    showResults: false,
    result: null,
  }
}

function makeResult(market, cash, minute, history, tradesUsed, player) {
  const finalBalance = cash
  const benchmarkBalance = benchmarkValue(market, minute)
  const returnPercent = ((finalBalance / STARTING_BALANCE) - 1) * 100
  const benchmarkReturnPercent = ((benchmarkBalance / STARTING_BALANCE) - 1) * 100
  return {
    version: SESSION_VERSION,
    finalBalance,
    benchmarkBalance,
    returnPercent,
    benchmarkReturnPercent,
    tradesUsed,
    history,
    players: [makePlayerRecord(player, history)],
    benchmarkHistory: Array.from({ length: SESSION_MINUTES }, (_, index) => benchmarkValue(market, index)),
    tickers: market.tickers.map((ticker) => ({ symbol: ticker.symbol, prices: market.stocks[ticker.symbol].prices })),
  }
}

function advanceSession(session, targetMinute, playerProfile) {
  if (!session || session.finished || targetMinute <= session.minute) return session

  const minute = Math.min(targetMinute, SESSION_MINUTES - 1)
  const history = [...session.history]
  let finalBalance = session.cash
  for (let current = session.minute + 1; current <= minute; current += 1) {
    const portfolio = portfolioValue(session.cash, session.holdings, session.market, current)
    history.push({
      minute: current,
      portfolio,
      benchmark: benchmarkValue(session.market, current),
    })
    finalBalance = portfolio
  }

  const finished = minute === SESSION_MINUTES - 1
  const updated = {
    ...session,
    minute,
    history,
    finished,
    cash: finished ? finalBalance : session.cash,
    holdings: finished
      ? Object.fromEntries(session.market.tickers.map((ticker) => [ticker.symbol, { shares: 0, averagePrice: 0 }]))
      : session.holdings,
  }
  if (finished) {
    updated.result = makeResult(session.market, finalBalance, minute, history, session.tradesUsed, session.player || playerProfile)
    updated.showResults = true
  }
  return updated
}

function SettingsModal({ apiValue, onApiChange, onApiSave, onClose, apiStatus, apiError, source, fastForward, onFastForward }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <button className="modal-close" onClick={onClose} aria-label="Close settings">×</button>
        <div className="modal-eyebrow">ARCADE SETTINGS</div>
        <h2 id="settings-title">Tune your<br /><span>trading day.</span></h2>
        <label className="setting-toggle">
          <input type="checkbox" checked={fastForward} onChange={(event) => onFastForward(event.target.checked)} />
          <span className="toggle-track" aria-hidden="true"><i /></span>
          <span><b>FAST-FORWARD / DEMO MODE</b><small>Play the full market day in 15 seconds.</small></span>
        </label>
        <label className="api-label" htmlFor="api-key">OPTIONAL TWELVE DATA API KEY</label>
        <input id="api-key" className="api-input" type="password" autoComplete="off" placeholder="Paste API key" value={apiValue} onChange={(event) => onApiChange(event.target.value)} />
        <div className="api-status"><span className={`status-dot ${apiStatus === 'loading' ? 'status-loading' : source === 'Twelve Data' ? 'status-live' : ''}`} />{apiStatus === 'loading' ? 'Fetching today’s 1-minute candles…' : source === 'Twelve Data' ? 'Using cached Twelve Data prices.' : 'Seeded market is ready to play.'}</div>
        {apiError && <p className="api-error" role="alert">{apiError}</p>}
        <button className="primary-button modal-action" onClick={onApiSave} disabled={apiStatus === 'loading'}>{apiStatus === 'loading' ? 'Fetching data…' : 'Save market data key'} <span>→</span></button>
        <button className="text-button" onClick={onClose}>Done</button>
        <p className="settings-note">Your API key stays in this browser. Requests go directly to Twelve Data.</p>
      </section>
    </div>
  )
}

function formatFloor(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

function NewsTicker({ session }) {
  const latest = [...session.market.news].reverse().find((item) => item.minute <= session.minute)
  return (
    <div className="floating-news">
      <span>WALLY WIRE</span>
      <b>{latest ? marketTime(latest.minute) : '9:30 AM'}</b>
      <p>{latest?.headline || 'The bell rings. Pick a stock and ride the elevator.'}</p>
    </div>
  )
}

function App() {
  const today = useMemo(() => new Date(), [])
  const dateKey = useMemo(() => localDateKey(today), [today])
  const puzzleNumber = useMemo(() => dailyNumber(dateKey), [dateKey])
  const dailyTickers = useMemo(() => getDailyTickers(dateKey, 3), [dateKey])
  const fallbackMarket = useMemo(
    () => getCachedMarketDay(dateKey, dailyTickers) || generateMarketDay(dateKey, dailyTickers),
    [dateKey, dailyTickers],
  )
  const [market, setMarket] = useState(fallbackMarket)
  const [apiKey, setApiKey] = useState(readApiKey)
  const [apiDraft, setApiDraft] = useState(readApiKey)
  const [apiStatus, setApiStatus] = useState(() => readApiKey() && fallbackMarket.source !== 'Twelve Data' ? 'loading' : 'idle')
  const [apiReload, setApiReload] = useState(0)
  const [apiError, setApiError] = useState('')
  const [fastForward, setFastForward] = useState(() => readStorage(FAST_FORWARD_KEY, false))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [howOpen, setHowOpen] = useState(false)
  const [chartOpen, setChartOpen] = useState(false)
  const [profile, setProfile] = useState(() => readStorage(PROFILE_STORAGE_KEY, null))
  const [players, setPlayers] = useState(() => readStorage(PLAYERS_STORAGE_KEY, []))
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [rideAfterCharacterSave, setRideAfterCharacterSave] = useState(false)
  const [isEntering, setIsEntering] = useState(false)
  const [handoffActive, setHandoffActive] = useState(false)
  const [session, setSession] = useState(() => restoreSession(dateKey, fallbackMarket, readStorage(PROFILE_STORAGE_KEY, null)))
  const [selectedTicker, setSelectedTicker] = useState(dailyTickers[0].symbol)
  const [showSavedResult, setShowSavedResult] = useState(false)
  const dailyResult = getDailyResult(dateKey)
  const sessionStartedAt = session?.startedAt
  const sessionDurationMs = session?.durationMs
  const sessionFinished = session?.finished

  useEffect(() => {
    writeStorage(FAST_FORWARD_KEY, fastForward)
  }, [fastForward])

  useEffect(() => {
    writeStorage(PLAYERS_STORAGE_KEY, players)
  }, [players])

  useEffect(() => {
    if (!apiKey || market.source === 'Twelve Data') return undefined
    let active = true
    loadMarketDay(dateKey, apiKey, dailyTickers)
      .then((data) => {
        if (!active) return
        setMarket(data)
        setApiStatus(data.source === 'Twelve Data' ? 'ready' : 'idle')
        setApiError('')
      })
      .catch((error) => {
        if (!active) return
        console.error('Unable to fetch Twelve Data market prices; using seeded simulation.', error)
        setApiStatus('error')
        setApiError(`${error.message} Wally is still playable with its seeded market.`)
      })
    return () => { active = false }
  }, [apiKey, apiReload, dateKey, dailyTickers, market.source])

  useEffect(() => {
    if (market.source === 'simulation') cacheMarketDay(dateKey, dailyTickers, market)
  }, [dateKey, dailyTickers, market])

  useEffect(() => {
    if (sessionStartedAt == null || sessionFinished) return undefined
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - sessionStartedAt
      const target = Math.min(SESSION_MINUTES - 1, Math.floor(elapsed / sessionDurationMs * (SESSION_MINUTES - 1)))
      setSession((current) => advanceSession(current, target, profile))
    }, 100)
    return () => window.clearInterval(timer)
  }, [sessionStartedAt, sessionDurationMs, sessionFinished, profile])

  useEffect(() => {
    const key = sessionStorageKey(dateKey)
    if (!session) {
      removeStorage(key)
      return
    }
    const snapshot = {
      startedAt: session.startedAt,
      durationMs: session.durationMs,
      minute: session.minute,
      cash: session.cash,
      holdings: session.holdings,
      tradesUsed: session.tradesUsed,
      trades: session.trades,
      player: session.player || profile,
      history: session.history,
      finished: session.finished,
      showResults: session.showResults,
      result: session.result,
    }
    writeStorage(key, {
      version: SESSION_VERSION,
      dateKey,
      symbols: session.market.tickers.map((ticker) => ticker.symbol),
      session: snapshot,
    })
    if (session.finished && session.result) writeStorage(`wally-result-${dateKey}`, session.result)
  }, [session, dateKey, profile])

  useEffect(() => {
    if (!session || settingsOpen || howOpen || session.finished) return undefined
    const onKeyDown = (event) => {
      if (/^[1-3]$/.test(event.key)) {
        event.preventDefault()
        const ticker = session.market.tickers[Number(event.key) - 1]
        if (ticker) setSelectedTicker(ticker.symbol)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [session, settingsOpen, howOpen])

  const startDaily = useCallback(() => {
    if (!profile) {
      setCreatorOpen(true)
      return
    }
    if (getDailyResult(dateKey)) {
      setShowSavedResult(true)
      return
    }
    setSelectedTicker(market.tickers[0].symbol)
    setChartOpen(false)
    writeStorage(marketSnapshotKey(dateKey, market.tickers.map((ticker) => ticker.symbol)), market)
    setSession(makeSession(market, fastForward, profile))
  }, [dateKey, fastForward, market, profile])
  const startDailyRef = useRef(null)

  useEffect(() => {
    startDailyRef.current = startDaily
  }, [startDaily])

  useEffect(() => {
    if (!isEntering) return undefined
    const timer = window.setTimeout(() => {
      startDailyRef.current?.()
      setIsEntering(false)
      setHandoffActive(true)
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [isEntering])

  useEffect(() => {
    if (!handoffActive) return undefined
    const timer = window.setTimeout(() => setHandoffActive(false), 450)
    return () => window.clearTimeout(timer)
  }, [handoffActive])

  function beginTrading() {
    if (isEntering) return
    if (!profile) {
      setRideAfterCharacterSave(true)
      setCreatorOpen(true)
      return
    }
    if (getDailyResult(dateKey)) {
      startDaily()
      return
    }
    setIsEntering(true)
  }

  function saveCharacter(nextProfile) {
    setProfile(nextProfile)
    writeStorage(PROFILE_STORAGE_KEY, nextProfile)
    setPlayers((current) => upsertPlayer(current, makePlayerRecord(nextProfile, session?.history || [{ minute: 0, portfolio: STARTING_BALANCE }])))
    setSession((current) => current ? { ...current, player: nextProfile } : current)
    setCreatorOpen(false)
    if (rideAfterCharacterSave) {
      setRideAfterCharacterSave(false)
      setIsEntering(true)
    }
  }

  function buyStock(fraction) {
    setSession((current) => {
      if (!current || current.finished || current.cash <= 0) return current
      const price = current.market.stocks[selectedTicker].prices[current.minute]
      const spend = current.cash * fraction
      const boughtShares = spend / price
      const holding = current.holdings[selectedTicker]
      const shares = holding.shares + boughtShares
      const averagePrice = (holding.shares * holding.averagePrice + spend) / shares
      const trade = { ticker: selectedTicker, action: 'buy', minute: current.minute, price, shares: boughtShares, averagePrice }
      return {
        ...current,
        cash: Math.max(0, current.cash - spend),
        holdings: { ...current.holdings, [selectedTicker]: { shares, averagePrice } },
        tradesUsed: current.tradesUsed + 1,
        trades: [...current.trades, trade],
      }
    })
  }

  function sellStock(fraction) {
    setSession((current) => {
      const holding = current?.holdings[selectedTicker]
      if (!current || current.finished || !holding?.shares) return current
      const sharesSold = holding.shares * fraction
      const price = current.market.stocks[selectedTicker].prices[current.minute]
      const shares = Math.max(0, holding.shares - sharesSold)
      const trade = { ticker: selectedTicker, action: 'sell', minute: current.minute, price, shares: sharesSold, averagePrice: holding.averagePrice }
      return {
        ...current,
        cash: current.cash + sharesSold * price,
        holdings: {
          ...current.holdings,
          [selectedTicker]: { shares, averagePrice: shares ? holding.averagePrice : 0 },
        },
        tradesUsed: current.tradesUsed + 1,
        trades: [...current.trades, trade],
      }
    })
  }

  function updateFastForward(value) {
    setFastForward(value)
    const durationMs = value ? FAST_SESSION_DURATION_MS : SESSION_DURATION_MS
    setSession((current) => {
      if (!current || current.finished) return current
      const progress = Math.min(1, (Date.now() - current.startedAt) / current.durationMs)
      return { ...current, durationMs, startedAt: Date.now() - progress * durationMs }
    })
  }

  function saveApiKey() {
    const trimmed = apiDraft.trim()
    try {
      if (trimmed) window.localStorage.setItem(API_KEY_STORAGE, trimmed)
      else window.localStorage.removeItem(API_KEY_STORAGE)
    } catch (error) {
      console.error('Unable to save the Wally Twelve Data API key.', error)
      setApiError('Could not save your API key in this browser.')
      return
    }
    setApiKey(trimmed || import.meta.env.VITE_TWELVE_DATA_KEY || '')
    setApiError('')
    if (!trimmed) {
      setMarket(generateMarketDay(dateKey, dailyTickers))
      setApiStatus('idle')
      setApiReload((value) => value + 1)
      return
    }
    setApiStatus('loading')
    setApiReload((value) => value + 1)
  }

  const activeMarket = session?.market || market
  const minute = session?.minute || 0
  const currentHolding = session?.holdings[selectedTicker] || { shares: 0, averagePrice: 0 }
  const currentPrice = activeMarket.stocks[selectedTicker].prices[minute]
  const portfolio = session ? portfolioValue(session.cash, session.holdings, session.market, session.minute) : STARTING_BALANCE
  const returnPercent = ((portfolio / STARTING_BALANCE) - 1) * 100
  const floor = Math.round((portfolio - STARTING_BALANCE) / 10)
  const currentPlayer = useMemo(() => {
    if (!profile) return null
    return makePlayerRecord(session?.player || profile, session?.history || [{ minute: 0, portfolio: STARTING_BALANCE }])
  }, [profile, session?.player, session?.history])
  const currentPlayers = useMemo(() => currentPlayer ? upsertPlayer(players, currentPlayer) : players, [currentPlayer, players])
  useEffect(() => {
    if (currentPlayer) writeStorage(PLAYERS_STORAGE_KEY, upsertPlayer(players, currentPlayer))
  }, [currentPlayer, players])
  const clock = session ? marketTime(session.finished ? SESSION_MINUTES : session.minute) : 'READY'

  function toggleStockChart(symbol) {
    if (selectedTicker === symbol && chartOpen) {
      setChartOpen(false)
      return
    }
    setSelectedTicker(symbol)
    setChartOpen(true)
  }

  return (
    <main className={`wally-app${session ? '' : ' wally-app-landing'}${isEntering ? ' wally-app-entering' : ''}`}>
      {session ? <ElevatorWorld portfolioValue={portfolio} player={currentPlayer || profile} players={currentPlayers} /> : <PixelSkylineBg isEntering={isEntering} />}
      <Header
        dateLabel={formatLongDate(today).toUpperCase()}
        puzzleNumber={puzzleNumber}
        portfolioValue={portfolio}
        returnPercent={returnPercent}
        floorLabel={formatFloor(floor)}
        clock={clock}
        onEditCharacter={() => setCreatorOpen(true)}
        onSettings={() => { setApiDraft(apiKey); setSettingsOpen(true) }}
        onHelp={() => setHowOpen(true)}
        landing={!session}
      />

      {!session && (
        <>
          <section className="landing-hero" aria-labelledby="landing-title">
            <h1 id="landing-title">WALLY</h1>
            <p className="landing-subtitle">THE DAILY MARKET</p>
            <p className="landing-microline">3 stocks <i /> $10,000 <i /> 9:30 AM – 4:00 PM</p>
          </section>
          <div className="landing-dock-scrim" aria-hidden="true" />
          <section className="landing-dock" aria-label="Start today's market">
            <button className="landing-how" onClick={() => setHowOpen(true)}>▸ HOW TO PLAY</button>
            <button className="landing-start" onClick={beginTrading} disabled={isEntering}>
              ▲ {dailyResult ? 'REPLAY TODAY' : 'BEGIN TRADING'} ▲
            </button>
            <footer className="landing-footer">
              <span>DAY #{puzzleNumber}</span>
              <div>
                <button onClick={() => setCreatorOpen(true)}>EDIT CHARACTER</button>
                <button onClick={() => { setApiDraft(apiKey); setSettingsOpen(true) }}>SETTINGS</button>
              </div>
            </footer>
          </section>
        </>
      )}
      {(isEntering || handoffActive) && <div className="tower-dive-overlay" aria-hidden="true" />}

      {session && (
        <>
          <NewsTicker session={session} />
          <section className="trading-dock-wrap" aria-label="Trading dock">
            {chartOpen && <div className="stock-chart-drawer">
              <button className="drawer-close" onClick={() => setChartOpen(false)} aria-label="Collapse chart">×</button>
              <StockChart stock={activeMarket.stocks[selectedTicker]} minute={minute} shares={currentHolding.shares} averagePrice={currentHolding.averagePrice} trades={session.trades || []} />
            </div>}
            <div className="trading-dock">
              <div className="dock-title-row"><span>YOUR DAILY STOCKS</span><div>{session.finished ? <b>MARKET CLOSED</b> : <b>{fastForward ? 'DEMO · 15 SEC' : 'FULL DAY · 2 MIN'}</b>}</div></div>
              <Watchlist
                stocks={session.market.tickers}
                market={session.market}
                minute={session.minute}
                selected={selectedTicker}
                holdings={session.holdings}
                onSelect={toggleStockChart}
              />
              <ControlDeck
                ticker={selectedTicker}
                price={currentPrice}
                cash={session.cash}
                shares={currentHolding.shares}
                averagePrice={currentHolding.averagePrice}
                onBuy={buyStock}
                onSell={sellStock}
                disabled={session.finished}
              />
              <div className="dock-footer">
                <span>SIMULATED PRICES · NO REAL MONEY</span>
                <div>
                  <button onClick={() => setHowOpen(true)}>How to play</button>
                  {session.finished && <button onClick={() => setSession((current) => ({ ...current, showResults: true }))}>Watch day replay</button>}
                  {session.finished && <button onClick={() => setSession(null)}>Lobby</button>}
                  {!session.finished && <button onClick={() => setSession((current) => advanceSession(current, SESSION_MINUTES - 1, profile))}>Ride to close ↗</button>}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {howOpen && <HowToPlayModal onClose={() => setHowOpen(false)} />}
      {creatorOpen && <CharacterModal
        initialProfile={profile}
        onSave={saveCharacter}
        onClose={() => {
          setCreatorOpen(false)
          setRideAfterCharacterSave(false)
        }}
      />}
      {settingsOpen && <SettingsModal
        apiValue={apiDraft}
        onApiChange={setApiDraft}
        onApiSave={saveApiKey}
        onClose={() => setSettingsOpen(false)}
        apiStatus={apiStatus}
        apiError={apiError}
        source={market.source}
        fastForward={fastForward}
        onFastForward={updateFastForward}
      />}
      {session?.finished && session.showResults && <ResultsModal result={session.result} dailyNumber={puzzleNumber} onClose={() => setSession((current) => ({ ...current, showResults: false }))} />}
      {!session && dailyResult && showSavedResult && <ResultsModal result={dailyResult} dailyNumber={puzzleNumber} onClose={() => setShowSavedResult(false)} />}
    </main>
  )
}

export default App
