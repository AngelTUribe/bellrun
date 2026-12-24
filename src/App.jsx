import { useEffect, useMemo, useRef, useState } from 'react'
import AuthModal from './components/AuthModal.jsx'
import ElevatorWorld from './components/ElevatorWorld.jsx'
import GroupStandings from './components/GroupStandings.jsx'
import GroupsModal from './components/GroupsModal.jsx'
import Header from './components/Header.jsx'
import HowToPlayModal from './components/HowToPlayModal.jsx'
import PixelSkylineBg from './components/PixelSkylineBg.jsx'
import { createGroup, joinGroup, loadGroups, loadGroupStandings, loadProfile, saveProfile, upsertDailyRun } from './lib/groups.js'
import { supabase } from './lib/supabase.js'
import {
  benchmarkValue,
  cacheMarketDay,
  dailyNumber,
  generateMarketDay,
  getCachedMarketDay,
  getDailyTickers,
  LIVE_MARKET_REFRESH_MS,
  loadLiveMarketDay,
  loadMarketDay,
  marketTime,
  SESSION_DURATION_MS,
  SESSION_MINUTES,
  STARTING_BALANCE,
} from './utils/marketData.js'
import { setElevatorSoundMuted } from './utils/elevatorSound.js'
import { hasCompletedQuickRun, makeRunTimeline } from './utils/groupRace.js'
import { easternDateKey, marketClockState, millisecondsUntilMarketClose, previousTradingDate } from './utils/marketClock.js'
import './App.css'

const SOUND_MUTED_STORAGE = 'wally-elevator-sound-muted'
const DISPLAY_NAME_STORAGE = 'wally-display-name'
const ACTIVE_GROUP_STORAGE = 'wally-active-group'
const MODE_STORAGE = 'wally-play-mode'
const SESSION_VERSION = 3

const MARKET_DAY_CACHE = new Map()

function readStorage(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key)
    return stored == null ? fallback : JSON.parse(stored)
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

function formatLongDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  }).format(date)
}

function formatQuickTimeLeft(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds} LEFT`
}

function formatLiveTimeLeft(milliseconds) {
  const totalMinutes = Math.ceil(Math.max(0, milliseconds) / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours ? `${hours}h ${minutes}m LEFT` : `${minutes}m LEFT`
}

function formatFloor(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

function sessionStorageKey(mode, tradeDate) {
  return `wally-session-v${SESSION_VERSION}-${mode}-${tradeDate}`
}

function marketSnapshotKey(tradeDate, symbols) {
  return `wally-session-market-${tradeDate}-${[...symbols].sort().join('-')}`
}

function marketDayForDate(dateKey, apiKey, kind = 'historical') {
  const source = apiKey ? 'Twelve Data' : 'simulation'
  const cacheId = `${dateKey}-${source}-${kind}`
  if (!MARKET_DAY_CACHE.has(cacheId)) {
    const tickers = getDailyTickers(dateKey, 3)
    const maxAgeMs = source === 'Twelve Data' && kind === 'live' ? LIVE_MARKET_REFRESH_MS : undefined
    MARKET_DAY_CACHE.set(cacheId, getCachedMarketDay(dateKey, tickers, { source, kind, maxAgeMs }) || generateMarketDay(dateKey, tickers))
  }
  return MARKET_DAY_CACHE.get(cacheId)
}

function portfolioValue(cash, holdings, market, minute) {
  return market.tickers.reduce((total, ticker) => (
    total + (holdings[ticker.symbol]?.shares || 0) * market.stocks[ticker.symbol].prices[minute]
  ), cash)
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

function makePlayerRecord(player, history) {
  const identity = player || { id: 'guest-player', name: 'GUEST' }
  const equityHistory = makeEquityHistory(history)
  const value = history[history.length - 1]?.portfolio || STARTING_BALANCE
  return {
    id: identity.id,
    name: identity.name,
    equityHistory,
    currentReturn: ((value / STARTING_BALANCE) - 1) * 100,
  }
}

function makeResult(session, finalBalance, history) {
  const minute = session.minute
  const benchmarkBalance = benchmarkValue(session.market, minute)
  const returnPercent = ((finalBalance / STARTING_BALANCE) - 1) * 100
  const benchmarkReturnPercent = ((benchmarkBalance / STARTING_BALANCE) - 1) * 100
  return {
    version: SESSION_VERSION,
    mode: session.mode,
    tradeDate: session.tradeDate,
    finalBalance,
    benchmarkBalance,
    returnPercent,
    benchmarkReturnPercent,
    tradesUsed: session.tradesUsed,
    history,
    players: [makePlayerRecord(session.player, history)],
    benchmarkHistory: Array.from({ length: SESSION_MINUTES }, (_, index) => benchmarkValue(session.market, index)),
    tickers: session.market.tickers.map((ticker) => ({
      symbol: ticker.symbol,
      prices: session.market.stocks[ticker.symbol].prices,
    })),
  }
}

function makeDailyRun(session, userId) {
  const value = portfolioValue(session.cash, session.holdings, session.market, session.minute)
  return {
    user_id: userId,
    mode: session.mode,
    trade_date: session.tradeDate,
    allocations: { holdings: session.holdings, cash: session.cash, trading_locked: session.tradingLocked },
    current_value: value,
    current_floor: Math.round((value - STARTING_BALANCE) / 10),
    pnl_percent: ((value / STARTING_BALANCE) - 1) * 100,
    timeline: makeRunTimeline(session.history),
    updated_at: new Date().toISOString(),
  }
}

function makeSession(market, mode, tradeDate, player, minute = 0, reviewOnly = false) {
  const holdings = Object.fromEntries(market.tickers.map(({ symbol }) => [symbol, { shares: 0, averagePrice: 0 }]))
  return {
    market,
    mode,
    tradeDate,
    liveReviewOnly: mode === 'live' && reviewOnly,
    startedAt: Date.now(),
    durationMs: mode === 'quick' ? SESSION_DURATION_MS : null,
    minute: Math.max(0, Math.min(SESSION_MINUTES - 1, minute)),
    cash: STARTING_BALANCE,
    holdings,
    tradesUsed: 0,
    trades: [],
    player,
    history: [{
      minute: Math.max(0, Math.min(SESSION_MINUTES - 1, minute)),
      portfolio: STARTING_BALANCE,
      benchmark: benchmarkValue(market, Math.max(0, Math.min(SESSION_MINUTES - 1, minute))),
    }],
    finished: false,
    tradingLocked: false,
    showResults: false,
    result: null,
  }
}

function advanceSession(session, targetMinute) {
  if (!session || session.finished || targetMinute <= session.minute) return session
  const minute = Math.min(targetMinute, SESSION_MINUTES - 1)
  const history = [...session.history]
  let finalBalance = session.cash
  for (let index = session.minute + 1; index <= minute; index += 1) {
    finalBalance = portfolioValue(session.cash, session.holdings, session.market, index)
    history.push({ minute: index, portfolio: finalBalance, benchmark: benchmarkValue(session.market, index) })
  }
  const finished = minute === SESSION_MINUTES - 1
  const next = {
    ...session,
    minute,
    history,
    finished,
    tradingLocked: session.tradingLocked || finished,
    cash: finished ? finalBalance : session.cash,
    holdings: finished
      ? Object.fromEntries(session.market.tickers.map(({ symbol }) => [symbol, { shares: 0, averagePrice: 0 }]))
      : session.holdings,
  }
  if (finished) {
    next.result = makeResult(session, finalBalance, history)
    next.showResults = true
  }
  return next
}

function restoreSession(mode, tradeDate, market, player) {
  const saved = readStorage(sessionStorageKey(mode, tradeDate), null)
  if (!saved || saved.version !== SESSION_VERSION || !saved.session || saved.dateKey !== tradeDate) return null
  const symbols = market.tickers.map(({ symbol }) => symbol)
  if (!Array.isArray(saved.symbols) || saved.symbols.some((symbol, index) => symbol !== symbols[index])) return null
  const marketSnapshot = readStorage(marketSnapshotKey(tradeDate, symbols), null)
  const snapshotValid = symbols.every((symbol) => marketSnapshot?.stocks?.[symbol]?.prices?.length === SESSION_MINUTES)
  const session = {
    ...saved.session,
    mode,
    tradeDate,
    market: snapshotValid ? marketSnapshot : market,
    player: saved.session.player || player,
    trades: Array.isArray(saved.session.trades) ? saved.session.trades : [],
    tradingLocked: Boolean(saved.session.tradingLocked),
  }
  if (session.finished && !session.result) session.result = makeResult(session, session.cash, session.history || [])
  return session
}

function SettingsModal({ onClose, onRetry, apiStatus, apiError, source, hasLiveFeed }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <button className="modal-close" onClick={onClose} aria-label="Close settings">×</button>
        <div className="modal-eyebrow">MARKET DATA</div>
        <h2 id="settings-title">Prices, ready<br /><span>to play.</span></h2>
        <p className="settings-note">Market prices load automatically. Wally works out of the box with built-in simulated data.</p>
        <div className="api-status">
          <span className={`status-dot ${apiStatus === 'loading' ? 'status-loading' : source === 'Twelve Data' ? 'status-live' : ''}`} />
          {apiStatus === 'loading'
            ? 'Refreshing market prices…'
            : source === 'Twelve Data'
              ? 'Configured live market data is connected.'
              : 'Built-in simulated prices are ready.'}
        </div>
        {apiError && <p className="api-error" role="alert">{apiError}</p>}
        {hasLiveFeed && <button className="primary-button modal-action" onClick={onRetry} disabled={apiStatus === 'loading'}>{apiStatus === 'loading' ? 'Refreshing…' : 'Refresh prices'} <span>↻</span></button>}
        <button className="text-button" onClick={onClose}>Done</button>
      </section>
    </div>
  )
}

function NewsTicker({ session }) {
  const latest = [...session.market.news].reverse().find((item) => item.minute <= session.minute)
  return (
    <div className="floating-news">
      <span>WALLY WIRE</span>
      <b>{session.liveReviewOnly || session.finished ? '4:00 PM' : marketTime(session.minute)}</b>
      <p>{latest?.headline || 'The bell rings. Choose a stock and ride the elevator.'}</p>
    </div>
  )
}

function App() {
  const [now, setNow] = useState(() => Date.now())
  const today = new Date(now)
  const apiKey = import.meta.env.VITE_STOCK_API_KEY?.trim() || ''
  const dateKey = easternDateKey(today)
  const quickTradeDate = previousTradingDate(dateKey)
  const puzzleNumber = dailyNumber(dateKey)
  const fallbackMarket = marketDayForDate(dateKey, apiKey, 'live')
  const fallbackQuickMarket = marketDayForDate(quickTradeDate, apiKey)
  const initialMode = readStorage(MODE_STORAGE, 'quick') === 'live' ? 'live' : 'quick'
  const [mode, setMode] = useState(initialMode)
  const initialDate = initialMode === 'quick' ? quickTradeDate : dateKey
  const initialMarket = initialMode === 'quick' ? fallbackQuickMarket : fallbackMarket
  const initialDisplayName = readStorage(DISPLAY_NAME_STORAGE, '')
  const initialPlayer = { id: 'guest-player', name: initialDisplayName || 'GUEST' }
  const [market, setMarket] = useState(fallbackMarket)
  const [quickMarket, setQuickMarket] = useState(fallbackQuickMarket)
  const [apiStatus, setApiStatus] = useState(() => apiKey ? 'loading' : 'idle')
  const [apiReload, setApiReload] = useState(0)
  const [apiError, setApiError] = useState('')
  const [soundMuted, setSoundMuted] = useState(() => readStorage(SOUND_MUTED_STORAGE, false))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [howOpen, setHowOpen] = useState(false)
  const [chartOpen, setChartOpen] = useState(true)
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [nameEditing, setNameEditing] = useState(false)
  const [authUser, setAuthUser] = useState(null)
  const [authReady, setAuthReady] = useState(() => !supabase)
  const [authOpen, setAuthOpen] = useState(false)
  const [authNotice, setAuthNotice] = useState('')
  const [groupsOpen, setGroupsOpen] = useState(false)
  const [standingsOpen, setStandingsOpen] = useState(false)
  const [groups, setGroups] = useState([])
  const [activeGroupId, setActiveGroupId] = useState(() => readStorage(ACTIVE_GROUP_STORAGE, ''))
  const [standingRows, setStandingRows] = useState([])
  const [groupError, setGroupError] = useState('')
  const [copiedGroupCodeId, setCopiedGroupCodeId] = useState('')
  const [isEntering, setIsEntering] = useState(false)
  const [handoffActive, setHandoffActive] = useState(false)
  const [nameRequired, setNameRequired] = useState(false)
  const [session, setSession] = useState(() => restoreSession(initialMode, initialDate, initialMarket, initialPlayer))
  const [selectedTicker, setSelectedTicker] = useState(initialMarket.tickers[0].symbol)
  const [chartView, setChartView] = useState(() => {
    if (!session) return 'average'
    return session.market.tickers.find(({ symbol }) => session.holdings?.[symbol]?.shares > 0)?.symbol || 'average'
  })
  const sessionRef = useRef(session)
  const entryTimeoutRef = useRef(null)
  const groupCodeCopyTimeoutRef = useRef(null)
  const activeGroup = groups.find((group) => group.id === activeGroupId)
  const activeGroupCode = String(activeGroup?.invite_code || '').trim().toUpperCase()
  const marketState = marketClockState(today)
  const hasSession = Boolean(session)
  const selectedLiveMarket = market.dateKey === dateKey ? market : fallbackMarket
  const selectedQuickMarket = quickMarket.dateKey === quickTradeDate ? quickMarket : fallbackQuickMarket
  const selectedMarket = mode === 'quick' ? selectedQuickMarket : selectedLiveMarket
  const selectedMarketPending = Boolean(apiKey && apiStatus === 'loading' && selectedMarket.source !== 'Twelve Data')
  const sessionMode = session?.mode
  const sessionStartedAt = session?.startedAt
  const sessionDuration = session?.durationMs
  const sessionReviewOnly = Boolean(session?.liveReviewOnly)
  const sessionFinished = Boolean(session?.finished)
  const liveSessionDate = session?.tradeDate
  const liveSessionTickers = session?.market?.tickers
  const sessionPlayer = session?.player
  const sessionHistory = session?.history
  const groupMode = sessionMode || mode
  const groupTradeDate = session?.tradeDate || (mode === 'quick' ? quickTradeDate : dateKey)
  const groupPollInterval = groupMode === 'quick' ? 5000 : 30000
  const markerRows = groupMode === 'quick'
    ? standingRows.filter(hasCompletedQuickRun)
    : standingRows

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  useEffect(() => () => {
    if (groupCodeCopyTimeoutRef.current !== null) window.clearTimeout(groupCodeCopyTimeoutRef.current)
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    writeStorage(SOUND_MUTED_STORAGE, soundMuted)
    setElevatorSoundMuted(soundMuted)
  }, [soundMuted])

  useEffect(() => {
    writeStorage(MODE_STORAGE, mode)
  }, [mode])

  useEffect(() => {
    if (displayName.trim()) writeStorage(DISPLAY_NAME_STORAGE, displayName.trim().slice(0, 24))
  }, [displayName])

  useEffect(() => {
    if (!supabase) {
      return undefined
    }
    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        console.error('Unable to restore the Wally sign-in session.', error)
        setGroupError(error.message)
      }
      setAuthUser(data.session?.user || null)
      setAuthReady(true)
    }).catch((error) => {
      if (!active) return
      console.error('Unable to restore the Wally sign-in session.', error)
      setGroupError(error.message)
      setAuthReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, authSession) => {
      setAuthUser(authSession?.user || null)
      setAuthReady(true)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!authUser) return undefined
    let active = true
    loadProfile(authUser.id).then((profile) => {
      if (active && profile?.display_name) setDisplayName(profile.display_name)
    }).catch((error) => {
      if (!active) return
      console.error('Unable to load the Wally display name.', error)
      setGroupError(error.message)
    })
    return () => { active = false }
  }, [authUser])

  useEffect(() => {
    if (!authUser || !displayName.trim()) return undefined
    const timer = window.setTimeout(() => {
      saveProfile(authUser.id, displayName).catch((error) => {
        console.error('Unable to sync the Wally display name.', error)
        setGroupError(error.message)
      })
    }, 700)
    return () => window.clearTimeout(timer)
  }, [authUser, displayName])

  useEffect(() => {
    if (!apiKey) return undefined
    let active = true
    Promise.allSettled([
      loadLiveMarketDay(dateKey, apiKey, getDailyTickers(dateKey, 3), { force: apiReload > 0 }),
      loadMarketDay(quickTradeDate, apiKey, getDailyTickers(quickTradeDate, 3)),
    ]).then(([liveResult, quickResult]) => {
      if (!active) return
      if (liveResult.status === 'fulfilled') setMarket(liveResult.value)
      else {
        console.error('Unable to refresh live Twelve Data prices; using simulated prices.', liveResult.reason)
        setApiError(`${liveResult.reason.message} Live play remains available with simulated prices.`)
      }
      if (quickResult.status === 'fulfilled') setQuickMarket(quickResult.value)
      else {
        console.error('Unable to fetch previous-session prices; using simulated prices.', quickResult.reason)
        setApiError((current) => current || `${quickResult.reason.message} Quick Replay remains available with simulated prices.`)
      }
      setApiStatus(liveResult.status === 'fulfilled' || quickResult.status === 'fulfilled' ? 'ready' : 'error')
      if (liveResult.status === 'fulfilled' && quickResult.status === 'fulfilled') setApiError('')
    })
    return () => { active = false }
  }, [apiKey, apiReload, dateKey, quickTradeDate])

  useEffect(() => {
    if (!apiKey || hasSession) return undefined
    let active = true
    const refresh = () => {
      loadLiveMarketDay(dateKey, apiKey, getDailyTickers(dateKey, 3)).then((freshMarket) => {
        if (active) setMarket(freshMarket)
      }).catch((error) => {
        if (!active) return
        console.error('Unable to refresh live market prices while on the skyline.', error)
        setApiError(`${error.message} The last available prices remain in use.`)
      })
    }
    const timer = window.setInterval(refresh, LIVE_MARKET_REFRESH_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [apiKey, dateKey, hasSession])

  useEffect(() => {
    if (market.dateKey === dateKey && market.source === 'simulation') {
      cacheMarketDay(dateKey, getDailyTickers(dateKey, 3), market)
    }
  }, [dateKey, market])

  useEffect(() => {
    if (quickMarket.dateKey === quickTradeDate && quickMarket.source === 'simulation') {
      cacheMarketDay(quickTradeDate, getDailyTickers(quickTradeDate, 3), quickMarket)
    }
  }, [quickTradeDate, quickMarket])

  useEffect(() => {
    if (sessionMode !== 'live' || sessionFinished || sessionReviewOnly || !apiKey || !liveSessionDate || !liveSessionTickers) return undefined
    let active = true
    const refresh = () => {
      if (!marketClockState(new Date()).isOpen) return
      loadLiveMarketDay(liveSessionDate, apiKey, liveSessionTickers).then((freshMarket) => {
        if (!active) return
        setSession((current) => (
          current?.mode === 'live' && current.tradeDate === liveSessionDate
            ? { ...current, market: freshMarket }
            : current
        ))
      }).catch((error) => {
        if (!active) return
        console.error('Unable to refresh live market quotes.', error)
        setApiError(`${error.message} The last available prices remain in use.`)
      })
    }
    refresh()
    const timer = window.setInterval(refresh, LIVE_MARKET_REFRESH_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [sessionMode, sessionFinished, sessionReviewOnly, liveSessionDate, liveSessionTickers, apiKey])

  useEffect(() => {
    if (!hasSession || sessionFinished || (sessionMode === 'live' && sessionReviewOnly)) return undefined
    const interval = sessionMode === 'quick' ? 100 : 1000
    const timer = window.setInterval(() => {
      if (sessionMode === 'quick') {
        const progress = Math.min(1, (Date.now() - sessionStartedAt) / sessionDuration)
        const target = Math.min(SESSION_MINUTES - 1, Math.floor(progress * (SESSION_MINUTES - 1)))
        setSession((current) => advanceSession(current, target))
        return
      }
      const clock = marketClockState(new Date())
      const target = clock.isOpen
        ? Math.min(SESSION_MINUTES - 2, clock.minute)
        : clock.isAfterClose ? SESSION_MINUTES - 1 : null
      if (target !== null) setSession((current) => advanceSession(current, target))
    }, interval)
    return () => window.clearInterval(timer)
  }, [hasSession, sessionMode, sessionStartedAt, sessionDuration, sessionFinished, sessionReviewOnly])

  useEffect(() => {
    if (!session) return
    const symbols = session.market.tickers.map(({ symbol }) => symbol)
    writeStorage(marketSnapshotKey(session.tradeDate, symbols), session.market)
    const snapshot = {
      mode: session.mode,
      tradeDate: session.tradeDate,
      startedAt: session.startedAt,
      durationMs: session.durationMs,
      liveReviewOnly: session.liveReviewOnly,
      minute: session.minute,
      cash: session.cash,
      holdings: session.holdings,
      tradesUsed: session.tradesUsed,
      trades: session.trades,
      player: session.player,
      history: session.history,
      finished: session.finished,
      tradingLocked: session.tradingLocked,
      showResults: session.showResults,
      result: session.result,
    }
    writeStorage(sessionStorageKey(session.mode, session.tradeDate), {
      version: SESSION_VERSION,
      dateKey: session.tradeDate,
      symbols,
      session: snapshot,
    })
    if (session.finished && session.result) {
      writeStorage(`wally-result-${session.mode}-${session.tradeDate}`, session.result)
    }
  }, [session])

  useEffect(() => {
    if (!sessionMode || !authUser || !supabase) return undefined

    let active = true
    const syncRun = async () => {
      const latestSession = sessionRef.current
      if (!latestSession) return
      await upsertDailyRun(makeDailyRun(latestSession, authUser.id))
      if (active && activeGroupId && (latestSession.mode === 'quick' || latestSession.finished)) {
        const rows = await loadGroupStandings(activeGroupId, latestSession.tradeDate, latestSession.mode)
        if (active) setStandingRows(rows)
      }
    }
    const handleError = (error) => {
      if (!active) return
      console.error(`Unable to sync this ${sessionMode} run to the group.`, error)
      setGroupError(error.message || `Could not sync your ${sessionMode} run.`)
    }

    if (sessionMode === 'live') {
      if (sessionFinished) {
        syncRun().catch(handleError)
        return () => { active = false }
      }
      const timer = window.setInterval(() => { syncRun().catch(handleError) }, 900)
      return () => {
        active = false
        window.clearInterval(timer)
      }
    }

    if (sessionFinished) {
      syncRun().catch(handleError)
      return () => { active = false }
    }

    const timer = window.setInterval(() => { syncRun().catch(handleError) }, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [authUser, activeGroupId, sessionMode, sessionStartedAt, sessionFinished])

  useEffect(() => {
    if (!authReady || !authUser || !supabase) return undefined
    let active = true
    loadGroups(authUser.id).then((loaded) => {
      if (!active) return
      setGroups(loaded)
      setActiveGroupId((selectedId) => loaded.some((group) => group.id === selectedId) ? selectedId : loaded[0]?.id || '')
    }).catch((error) => {
      if (!active) return
      console.error('Unable to load Wally groups.', error)
      setGroupError(error.message || 'Unable to load your groups.')
    })
    return () => { active = false }
  }, [authReady, authUser])

  useEffect(() => {
    writeStorage(ACTIVE_GROUP_STORAGE, activeGroupId)
  }, [activeGroupId])

  useEffect(() => {
    if (!authReady) return undefined
    const params = new URLSearchParams(window.location.search)
    const inviteFromUrl = params.get('group')
    if (inviteFromUrl) {
      try { window.sessionStorage.setItem('wally-pending-group-invite', inviteFromUrl) } catch (error) {
        console.error('Unable to save the pending group invite.', error)
      }
    }
    let inviteCode = ''
    try { inviteCode = window.sessionStorage.getItem('wally-pending-group-invite') || '' } catch (error) {
      console.error('Unable to read the pending group invite.', error)
    }
    if (!inviteCode) return undefined
    if (!authUser) {
      const prompt = window.setTimeout(() => {
        setAuthNotice('Sign in or create an account to join your friend’s group.')
        setAuthOpen(true)
      }, 0)
      return () => window.clearTimeout(prompt)
    }
    let active = true
    joinGroup(inviteCode).then(async (groupId) => {
      const loaded = await loadGroups(authUser.id)
      if (!active) return
      const id = typeof groupId === 'string' ? groupId : groupId?.id
      setGroups(loaded)
      setActiveGroupId(loaded.find((group) => group.id === id)?.id || loaded[0]?.id || '')
      window.sessionStorage.removeItem('wally-pending-group-invite')
      const cleanUrl = new URL(window.location.href)
      cleanUrl.searchParams.delete('group')
      window.history.replaceState({}, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`)
      setGroupError('')
    }).catch((error) => {
      if (!active) return
      console.error('Unable to join the invited Wally group.', error)
      setGroupError(error.message || 'Unable to join that group.')
      setGroupsOpen(true)
    })
    return () => { active = false }
  }, [authReady, authUser])

  useEffect(() => {
    if (!authUser || !activeGroupId || !supabase) return undefined
    let active = true
    const refresh = () => {
      loadGroupStandings(activeGroupId, groupTradeDate, groupMode).then((rows) => {
        if (!active) return
        setStandingRows(rows)
        setGroupError('')
      }).catch((error) => {
        if (!active) return
        console.error('Unable to refresh live group standings.', error)
        setGroupError(error.message || 'Unable to refresh group standings.')
      })
    }
    refresh()
    const timer = window.setInterval(refresh, groupPollInterval)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [authUser, activeGroupId, groupMode, groupTradeDate, groupPollInterval])

  useEffect(() => {
    if (!handoffActive) return undefined
    const timer = window.setTimeout(() => setHandoffActive(false), 450)
    return () => window.clearTimeout(timer)
  }, [handoffActive])

  useEffect(() => {
    if (!session || settingsOpen || howOpen || authOpen || groupsOpen || session.finished) return undefined
    const onKeyDown = (event) => {
      if (!/^[1-3]$/.test(event.key)) return
      const ticker = session.market.tickers[Number(event.key) - 1]
      if (!ticker) return
      event.preventDefault()
      setSelectedTicker(ticker.symbol)
      setChartView(ticker.symbol)
      setChartOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [session, settingsOpen, howOpen, authOpen, groupsOpen])

  function handleReturnHome() {
    const activeSession = sessionRef.current || session
    if (entryTimeoutRef.current !== null) {
      window.clearTimeout(entryTimeoutRef.current)
      entryTimeoutRef.current = null
    }
    if (activeSession) {
      try {
        window.localStorage.removeItem(sessionStorageKey(activeSession.mode, activeSession.tradeDate))
      } catch (error) {
        console.error('Unable to clear the saved Wally session.', error)
      }
    }

    sessionRef.current = null
    setSession(null)
    setChartOpen(false)
    setChartView('average')
    setSelectedTicker((mode === 'quick' ? selectedQuickMarket : selectedLiveMarket).tickers[0].symbol)
    setIsEntering(false)
    setHandoffActive(false)
    setNameRequired(false)
  }

  function beginTrading() {
    if (isEntering || session || selectedMarketPending) return
    if (!displayName.trim()) {
      setNameRequired(true)
      document.getElementById('guest-display-name')?.focus()
      return
    }
    setIsEntering(true)
    entryTimeoutRef.current = window.setTimeout(() => {
      entryTimeoutRef.current = null
      startGame()
      setIsEntering(false)
      setHandoffActive(true)
    }, 3200)
  }

  function startGame() {
    const selectedMarket = mode === 'quick' ? selectedQuickMarket : selectedLiveMarket
    const tradeDate = mode === 'quick' ? quickTradeDate : dateKey
    const clock = marketClockState(new Date())
    const reviewOnly = mode === 'live' && !clock.isOpen && !clock.isBeforeOpen
    const minute = mode === 'live' && clock.isOpen ? Math.min(SESSION_MINUTES - 2, clock.minute) : clock.minute
    const player = { id: authUser?.id || 'guest-player', name: displayName.trim().slice(0, 24) }
    const nextSession = makeSession(selectedMarket, mode, tradeDate, player, mode === 'live' ? minute : 0, reviewOnly)
    const symbols = selectedMarket.tickers.map(({ symbol }) => symbol)
    writeStorage(marketSnapshotKey(tradeDate, symbols), selectedMarket)
    setSelectedTicker(selectedMarket.tickers[0].symbol)
    setChartView('average')
    setChartOpen(true)
    setSession(nextSession)
  }

  async function handleAuthenticated(user, requestedName) {
    const existing = await loadProfile(user.id)
    const name = requestedName.trim() || existing?.display_name || user.email?.split('@')[0] || 'Trader'
    const saved = await saveProfile(user.id, name)
    setAuthUser(user)
    setDisplayName(saved.display_name)
    setGroupError('')
  }

  async function handleSignOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Unable to sign out of Wally.', error)
      setGroupError(error.message)
      return
    }
    setAuthUser(null)
    setGroups([])
    setActiveGroupId('')
    setStandingRows([])
  }

  function openGroups() {
    if (!authUser) {
      setAuthNotice('Sign in to create or join a group. Solo play is always available as a guest.')
      setAuthOpen(true)
      return
    }
    setGroupsOpen(true)
  }

  async function copyActiveGroupCode() {
    if (!activeGroupCode || !activeGroup) return
    try {
      await navigator.clipboard.writeText(activeGroupCode)
      setCopiedGroupCodeId(activeGroup.id)
      if (groupCodeCopyTimeoutRef.current !== null) window.clearTimeout(groupCodeCopyTimeoutRef.current)
      groupCodeCopyTimeoutRef.current = window.setTimeout(() => {
        setCopiedGroupCodeId((current) => current === activeGroup.id ? '' : current)
        groupCodeCopyTimeoutRef.current = null
      }, 1600)
      setGroupError('')
    } catch (copyError) {
      console.error('Unable to copy the active Wally group invite code.', copyError)
      setGroupError('Could not copy the invite code. Check clipboard permissions.')
    }
  }

  async function handleCreateGroup(name) {
    if (!authUser) throw new Error('Sign in to create a group.')
    const created = await createGroup(name, authUser.id)
    setGroups((current) => [...current.filter((group) => group.id !== created.id), created])
    setActiveGroupId(created.id)
    setGroupError('')
  }

  async function handleJoinGroup(code) {
    if (!authUser) throw new Error('Sign in to join a group.')
    const groupId = await joinGroup(code)
    const loaded = await loadGroups(authUser.id)
    const id = typeof groupId === 'string' ? groupId : groupId?.id
    setGroups(loaded)
    setActiveGroupId(loaded.find((group) => group.id === id)?.id || loaded[0]?.id || '')
    setGroupError('')
  }

  function retryMarketData() {
    if (!apiKey) return
    setApiError('')
    setApiStatus('loading')
    setApiReload((value) => value + 1)
  }

  function allocateStock(symbol, targetValue) {
    const current = sessionRef.current
    if (current && !current.finished && !current.tradingLocked) {
      if (targetValue > 0) {
        setSelectedTicker(symbol)
        setChartView(symbol)
      } else if (current.holdings[symbol]?.shares) {
        selectRemainingPositionOrAverage(current, symbol)
      }
      setChartOpen(true)
    }

    setSession((current) => {
      if (!current || current.finished || current.tradingLocked) return current
      const price = current.market.stocks[symbol]?.prices[current.minute]
      const holding = current.holdings[symbol]
      if (!price || !holding) return current
      const value = holding.shares * price
      const target = Math.max(0, Math.min(targetValue, current.cash + value))
      const difference = target - value
      if (Math.abs(difference) < 1) return current

      let cash
      let nextHolding
      let trade
      if (difference > 0) {
        const spend = Math.min(difference, current.cash)
        if (spend < 1) return current
        const bought = spend / price
        const shares = holding.shares + bought
        cash = Math.max(0, current.cash - spend)
        nextHolding = { shares, averagePrice: (holding.shares * holding.averagePrice + spend) / shares }
        trade = { ticker: symbol, action: 'buy', minute: current.minute, price, shares: bought, averagePrice: nextHolding.averagePrice }
      } else {
        const sold = Math.min(holding.shares, -difference / price)
        const shares = Math.max(0, holding.shares - sold)
        cash = current.cash + sold * price
        nextHolding = { shares, averagePrice: shares ? holding.averagePrice : 0 }
        trade = { ticker: symbol, action: 'sell', minute: current.minute, price, shares: sold, averagePrice: holding.averagePrice }
      }
      return {
        ...current,
        cash,
        holdings: { ...current.holdings, [symbol]: nextHolding },
        tradesUsed: current.tradesUsed + 1,
        trades: [...current.trades, trade],
      }
    })
  }

  function evenSplit() {
    setChartView('portfolio')
    setChartOpen(true)
    setSession((current) => {
      if (!current || current.finished || current.tradingLocked) return current
      const tickers = current.market.tickers
      const targetValue = portfolioValue(current.cash, current.holdings, current.market, current.minute) / tickers.length
      const holdings = { ...current.holdings }
      const trades = [...current.trades]
      let cash = current.cash
      let tradesUsed = 0

      for (const ticker of tickers) {
        const price = current.market.stocks[ticker.symbol].prices[current.minute]
        const holding = current.holdings[ticker.symbol] || { shares: 0, averagePrice: 0 }
        if (!price) continue
        const targetShares = targetValue / price
        const shareChange = targetShares - holding.shares
        if (Math.abs(shareChange * price) < 1) continue

        if (shareChange > 0) {
          const shares = holding.shares + shareChange
          const averagePrice = (holding.shares * holding.averagePrice + shareChange * price) / shares
          cash -= shareChange * price
          holdings[ticker.symbol] = { shares, averagePrice }
          trades.push({
            ticker: ticker.symbol,
            action: 'buy',
            minute: current.minute,
            price,
            shares: shareChange,
            averagePrice,
          })
        } else {
          const sold = -shareChange
          const shares = Math.max(0, holding.shares - sold)
          cash += sold * price
          holdings[ticker.symbol] = { shares, averagePrice: shares ? holding.averagePrice : 0 }
          trades.push({
            ticker: ticker.symbol,
            action: 'sell',
            minute: current.minute,
            price,
            shares: sold,
            averagePrice: holding.averagePrice,
          })
        }
        tradesUsed += 1
      }

      if (!tradesUsed) return current
      return {
        ...current,
        cash: Math.max(0, cash),
        holdings,
        trades,
        tradesUsed: current.tradesUsed + tradesUsed,
      }
    })
  }

  function sellStock(symbol, fraction) {
    const current = sessionRef.current
    if (fraction >= 1 && current?.holdings[symbol]?.shares && !current.finished && !current.tradingLocked) {
      selectRemainingPositionOrAverage(current, symbol)
    }

    setSession((current) => {
      if (!current || current.finished || current.tradingLocked) return current
      const price = current.market.stocks[symbol]?.prices[current.minute]
      const holding = current.holdings[symbol]
      if (!price || !holding?.shares) return current
      const sold = holding.shares * Math.max(0, Math.min(1, fraction))
      if (sold < 0.000001) return current
      const shares = Math.max(0, holding.shares - sold)
      return {
        ...current,
        cash: current.cash + sold * price,
        holdings: {
          ...current.holdings,
          [symbol]: { shares, averagePrice: shares ? holding.averagePrice : 0 },
        },
        tradesUsed: current.tradesUsed + 1,
        trades: [...current.trades, {
          ticker: symbol,
          action: 'sell',
          minute: current.minute,
          price,
          shares: sold,
          averagePrice: holding.averagePrice,
        }],
      }
    })
  }

  function lockTrades() {
    setSession((current) => !current || current.finished || current.tradingLocked ? current : { ...current, tradingLocked: true })
  }

  function selectStockChart(symbol) {
    setSelectedTicker(symbol)
    setChartView(symbol)
    setChartOpen(true)
  }

  function selectRemainingPositionOrAverage(current, soldSymbol) {
    const remaining = current.market.tickers.find(({ symbol }) => (
      symbol !== soldSymbol && current.holdings[symbol]?.shares > 0
    ))
    if (remaining) {
      setSelectedTicker(remaining.symbol)
      setChartView(remaining.symbol)
    } else {
      setChartView('average')
    }
    setChartOpen(true)
  }

  function selectChartView(view) {
    setChartView(view)
    if (session?.market.stocks[view]) setSelectedTicker(view)
    setChartOpen(true)
  }

  const portfolio = session
    ? portfolioValue(session.cash, session.holdings, session.market, session.minute)
    : STARTING_BALANCE
  const returnPercent = ((portfolio / STARTING_BALANCE) - 1) * 100
  const floor = Math.round((portfolio - STARTING_BALANCE) / 10)
  const playerName = session?.player?.name || displayName.trim() || 'GUEST'
  const displayedMarket = session?.market || selectedMarket
  const dataSource = displayedMarket.source === 'Twelve Data'
    ? session?.mode === 'live' && !session.finished && marketState.isOpen ? 'LIVE DATA' : 'REAL DATA'
    : 'SIMULATED'
  const currentPlayer = useMemo(
    () => sessionPlayer && sessionHistory ? makePlayerRecord(sessionPlayer, sessionHistory) : null,
    [sessionPlayer, sessionHistory],
  )

  const clock = session
    ? session.finished || session.liveReviewOnly ? '4:00 PM' : marketTime(session.minute)
    : 'READY'
  const quickDurationMs = Number(session?.durationMs) || SESSION_DURATION_MS
  const quickTimeLeftMs = session?.mode === 'quick' && !session.finished
    ? Math.min(quickDurationMs, Math.max(0, session.startedAt + quickDurationMs - now))
    : null
  const liveTimeLeftMs = session?.mode === 'live' && !session.finished && !session.liveReviewOnly
    ? millisecondsUntilMarketClose(today)
    : null
  const timeLeft = !session
    ? ''
    : session.mode === 'quick'
      ? session.finished ? 'DONE' : formatQuickTimeLeft(quickTimeLeftMs)
      : liveTimeLeftMs === null || marketState.isAfterClose || marketState.isWeekend
        ? 'CLOSED'
        : formatLiveTimeLeft(liveTimeLeftMs)
  const timeLeftProgress = quickTimeLeftMs !== null
    ? Math.max(0, Math.min(100, (quickTimeLeftMs / quickDurationMs) * 100))
    : liveTimeLeftMs !== null
      ? Math.max(0, Math.min(100, (liveTimeLeftMs / (390 * 60000)) * 100))
      : 0
  const timeLeftSeconds = quickTimeLeftMs !== null
    ? Math.ceil(quickTimeLeftMs / 1000)
    : liveTimeLeftMs !== null ? Math.ceil(liveTimeLeftMs / 1000) : Infinity
  const timeLeftTone = timeLeftSeconds <= 5 ? 'critical' : timeLeftSeconds <= 15 ? 'urgent' : ''
  const hasGroupStandings = Boolean((authUser && activeGroup) || markerRows.length)

  return (
    <main className={`wally-app${session ? '' : ' wally-app-landing'}${isEntering ? ' wally-app-entering' : ''}${session?.finished ? ' is-session-finished' : ''}`}>
      {session ? (
        <ElevatorWorld
          portfolioValue={portfolio}
          player={currentPlayer || session.player}
          session={session}
          mode={session.mode}
          selectedTicker={selectedTicker}
          onSelectStock={selectStockChart}
          onAllocate={allocateStock}
          onSell={sellStock}
          onEvenSplit={evenSplit}
          onLockTrades={lockTrades}
          onSelectChartTicker={setSelectedTicker}
          chartView={chartView}
          onSelectChartView={selectChartView}
          dailyNumber={puzzleNumber}
          groupName={authUser ? activeGroup?.name || '' : ''}
          groupRows={standingRows}
          userId={authUser?.id || ''}
          onReturnToSkyline={handleReturnHome}
        />
      ) : <PixelSkylineBg isEntering={isEntering} />}

      <Header
        dateLabel={formatLongDate(today).toUpperCase()}
        puzzleNumber={puzzleNumber}
        portfolioValue={portfolio}
        returnPercent={returnPercent}
        floorLabel={formatFloor(floor)}
        clock={clock}
        onSettings={() => setSettingsOpen(true)}
        onHelp={() => setHowOpen(true)}
        onToggleSound={() => setSoundMuted((muted) => !muted)}
        soundMuted={soundMuted}
        landing={!session}
        playerName={playerName}
        signedIn={Boolean(authUser)}
        onSignOut={handleSignOut}
        onHome={session ? handleReturnHome : undefined}
        dataSource={dataSource}
        timeLeft={timeLeft}
        timeLeftProgress={timeLeftProgress}
        timeLeftTone={timeLeftTone}
      />

      {!session && (
        <>
          <nav className="landing-account-actions" aria-label="Groups and account">
            <div className="landing-group-control">
              <button
                type="button"
                className="landing-nav-button landing-groups-button"
                onClick={openGroups}
                title={activeGroup ? `Active group: ${activeGroup.name} · Code: ${activeGroupCode}` : 'Open groups'}
                aria-label={activeGroup ? `Groups, active group ${activeGroup.name}, code ${activeGroupCode}` : 'Groups'}
              >
                GROUPS <small>{activeGroup ? 'ACTIVE' : groups.length ? 'SELECT' : '+'}</small>
              </button>
              {activeGroup && (
                <button
                  type="button"
                  className="landing-active-group-code"
                  onClick={copyActiveGroupCode}
                  disabled={!activeGroupCode}
                  aria-label={`Copy invite code ${activeGroupCode} for ${activeGroup.name}`}
                  title={`Copy invite code for ${activeGroup.name}`}
                >
                  {copiedGroupCodeId === activeGroup.id ? 'COPIED!' : `CODE: ${activeGroupCode || 'UNAVAILABLE'}`}
                </button>
              )}
            </div>
            {authUser ? (
              <>
                <button type="button" className="landing-account-name" onClick={() => setNameEditing(true)} title="Edit display name">@{playerName}</button>
                <button type="button" className="landing-nav-button" onClick={handleSignOut}>SIGN OUT</button>
              </>
            ) : (
              <>
                {displayName.trim() && !nameEditing && (
                  <button type="button" className="landing-account-name" onClick={() => setNameEditing(true)} title="Edit display name">@{displayName}</button>
                )}
                <button type="button" className="landing-nav-button" onClick={() => {
                  setAuthNotice('Sign in to create or join a group. Solo play is always available as a guest.')
                  setAuthOpen(true)
                }}>SIGN IN</button>
              </>
            )}
            {nameEditing && (
              <form className="landing-name-editor" onSubmit={(event) => { event.preventDefault(); setNameEditing(false) }}>
                <input
                  aria-label="Display name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={24}
                  autoFocus
                />
                <button type="submit" className="landing-nav-button">DONE</button>
              </form>
            )}
          </nav>
          <section className="landing-hero" aria-labelledby="landing-title">
            <h1 id="landing-title">WALLY</h1>
            <p className="landing-subtitle">THE DAILY MARKET</p>
            <p className="landing-microline">3 STOCKS <i /> $10,000</p>
          </section>
          <div className="landing-dock-scrim" aria-hidden="true" />
          <section className="landing-dock" aria-label="Choose your trading mode">
            <div className="landing-mode-toggle" role="tablist" aria-label="Play mode">
              <button type="button" role="tab" aria-selected={mode === 'quick'} className={mode === 'quick' ? 'active' : ''} onClick={() => setMode('quick')}>
                <strong>QUICK REPLAY</strong><small>2 MIN</small>
              </button>
              <button type="button" role="tab" aria-selected={mode === 'live'} className={mode === 'live' ? 'active' : ''} onClick={() => setMode('live')}>
                <strong>LIVE MARKET</strong><small>REAL-TIME</small>
              </button>
            </div>
            <p className="landing-context" aria-live="polite">
                {mode === 'quick'
                  ? `DAY #${puzzleNumber} · QUICK REPLAY · ${selectedQuickMarket.source === 'Twelve Data' ? 'REAL HISTORICAL PRICES' : 'SIMULATED PRICES'}`
                  : `DAY #${puzzleNumber} · ${marketState.isOpen ? `MARKET OPEN · ${selectedLiveMarket.source === 'Twelve Data' ? 'LIVE DATA' : 'SIMULATED PRICES'}` : `MARKET CLOSED · ${selectedLiveMarket.source === 'Twelve Data' ? 'REAL MARKET DATA' : 'SIMULATED PRICES'} · NEXT OPEN 9:30 AM ET`}`}
            </p>
            {!displayName.trim() && (
              <label className={`guest-name-field${nameRequired ? ' needs-name' : ''}`} htmlFor="guest-display-name">
                <span>DISPLAY NAME</span>
                <input
                  id="guest-display-name"
                  value={displayName}
                  onChange={(event) => { setDisplayName(event.target.value); setNameRequired(false) }}
                  maxLength={24}
                  placeholder="Your name on the trading floor"
                  autoComplete="nickname"
                />
              </label>
            )}
            {nameRequired && <p className="name-required-note" role="alert">Add a display name to enter the market.</p>}
            <button className="landing-start" onClick={beginTrading} disabled={isEntering || selectedMarketPending}>
              ▲ {selectedMarketPending ? 'LOADING REAL PRICES…' : mode === 'live' && activeGroup ? 'ENTER ELEVATOR' : 'BEGIN TRADING'} ▲
            </button>
            {hasGroupStandings && (
              <button className="landing-standings-button" type="button" onClick={() => setStandingsOpen(true)}>
                STANDINGS
              </button>
            )}
          </section>
          {hasGroupStandings && (
            <GroupStandings
              groups={groups}
              activeGroupId={activeGroupId}
              rows={markerRows}
              userId={authUser?.id || ''}
              mode={mode}
              isOpen={standingsOpen}
              onClose={() => setStandingsOpen(false)}
            />
          )}
          {groupError && <div className="group-sync-alert" role="status">{groupError}</div>}
        </>
      )}

      {(isEntering || handoffActive) && <div className="tower-dive-overlay" aria-hidden="true" />}
      {session && !session.finished && !chartOpen && <NewsTicker session={session} />}
      {session?.mode === 'live' && session.liveReviewOnly && !session.finished && (
        <div className="live-review-banner">MARKET CLOSED · REVIEW PORTFOLIO OR STAGE TRADES</div>
      )}
      {howOpen && <HowToPlayModal onClose={() => setHowOpen(false)} />}
      {authOpen && (
        <AuthModal
          notice={authNotice}
          onAuthenticated={handleAuthenticated}
          onClose={() => { setAuthOpen(false); setAuthNotice('') }}
        />
      )}
      {groupsOpen && authUser && (
        <GroupsModal
          groups={groups}
          activeGroupId={activeGroupId}
          onSelect={setActiveGroupId}
          onCreate={handleCreateGroup}
          onJoin={handleJoinGroup}
          onClose={() => setGroupsOpen(false)}
          error={groupError}
        />
      )}
      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          onRetry={retryMarketData}
          apiStatus={apiStatus}
          apiError={apiError}
          source={selectedMarket.source}
          hasLiveFeed={Boolean(apiKey)}
        />
      )}
    </main>
  )
}

export default App
