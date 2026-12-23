import { useEffect, useMemo, useRef, useState } from 'react'
import ControlDeck from './components/ControlDeck.jsx'
import CompanyPickerModal from './components/CompanyPickerModal.jsx'
import Header from './components/Header.jsx'
import HowToPlayModal from './components/HowToPlayModal.jsx'
import ResultsModal from './components/ResultsModal.jsx'
import StockChart from './components/StockChart.jsx'
import Watchlist from './components/Watchlist.jsx'
import {
  benchmarkValue,
  buildRank,
  COMPANY_UNIVERSE,
  computeMarketMove,
  createPracticeMarketDay,
  dailyNumber,
  generateMarketDay,
  getCompaniesForSymbols,
  getCachedMarketDay,
  loadMarketDay,
  marketTime,
  portfolioValue,
  positionValue,
  SESSION_DURATION_MS,
  SESSION_MINUTES,
  STARTING_BALANCE,
  TICKERS,
} from './utils/marketData.js'
import './App.css'

const STATS_KEY = 'bellrun-stats'
const API_KEY_STORAGE = 'bellrun-twelve-data-key'
const LINEUP_KEY = 'bellrun-lineup'
const MAX_TRADES = 10

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function readStorage(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch (error) {
    console.error(`Unable to read BellRun storage key "${key}".`, error)
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Unable to save BellRun storage key "${key}".`, error)
  }
}

function readApiKey() {
  try {
    return window.localStorage.getItem(API_KEY_STORAGE) || import.meta.env.VITE_TWELVE_DATA_KEY || ''
  } catch (error) {
    console.error('Unable to read the BellRun Twelve Data key.', error)
    return import.meta.env.VITE_TWELVE_DATA_KEY || ''
  }
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function createSession(market, practice) {
  return {
    market,
    practice,
    startedAt: Date.now(),
    minute: 0,
    cash: STARTING_BALANCE,
    positions: {},
    tradesUsed: 0,
    history: [{ minute: 0, portfolio: STARTING_BALANCE, benchmark: STARTING_BALANCE }],
    finished: false,
    showResults: false,
    result: null,
    notification: null,
    notificationUntil: 0,
    serial: 0,
  }
}

function calculateResult(session, cash, minute, history) {
  const finalBalance = cash
  const benchmarkBalance = benchmarkValue(session.market, minute)
  const returnPercent = ((finalBalance / STARTING_BALANCE) - 1) * 100
  const benchmarkReturnPercent = ((benchmarkBalance / STARTING_BALANCE) - 1) * 100
  return {
    finalBalance,
    benchmarkBalance,
    returnPercent,
    benchmarkReturnPercent,
    rank: buildRank(returnPercent),
    tradesUsed: session.tradesUsed,
    history,
    practice: session.practice,
  }
}

function closePositionInSession(current, ticker) {
  const position = current?.positions[ticker]
  if (!position || current.finished) return current
  const price = current.market.stocks[ticker].prices[current.minute]
  const proceeds = positionValue(position, price)
  const positions = { ...current.positions }
  delete positions[ticker]
  return { ...current, cash: current.cash + proceeds, positions }
}

function advanceSession(session, targetMinute) {
  if (!session || session.finished || targetMinute <= session.minute) return session

  let cash = session.cash
  let positions = { ...session.positions }
  const history = [...session.history]
  let notification = Date.now() >= session.notificationUntil ? null : session.notification
  let notificationUntil = session.notificationUntil
  let serial = session.serial
  let newsHeadline = null

  for (let minute = session.minute + 1; minute <= targetMinute; minute += 1) {
    const news = session.market.news.find((item) => item.minute === minute)
    if (news) newsHeadline = news

    for (const ticker of session.market.tickers) {
      const position = positions[ticker.symbol]
      if (!position) continue
      const price = session.market.stocks[ticker.symbol].prices[minute]
      const move = computeMarketMove(position, price)
      let reason = null
      if (position.stop && move <= -position.stop) reason = `Stop-Loss triggered on ${ticker.symbol}: ${formatMoney(position.margin * move)}`
      else if (position.target && move >= position.target) reason = `Take-Profit triggered on ${ticker.symbol}: +${formatMoney(position.margin * move)}`
      else if (move <= -1) reason = `Margin call on ${ticker.symbol}: position closed`

      if (reason) {
        cash += positionValue(position, price)
        delete positions[ticker.symbol]
        notification = reason
        notificationUntil = Date.now() + 2400
        serial += 1
      }
    }

    if (minute === SESSION_MINUTES - 1) {
      for (const ticker of session.market.tickers) {
        const position = positions[ticker.symbol]
        if (!position) continue
        cash += positionValue(position, session.market.stocks[ticker.symbol].prices[minute])
        delete positions[ticker.symbol]
      }
    }

    history.push({
      minute,
      portfolio: portfolioValue(cash, positions, session.market, minute),
      benchmark: benchmarkValue(session.market, minute),
    })
  }

  const minute = Math.min(targetMinute, SESSION_MINUTES - 1)
  const finished = minute === SESSION_MINUTES - 1
  const updated = {
    ...session,
    minute,
    cash,
    positions,
    history,
    finished,
    notification,
    notificationUntil,
    serial,
    lastNews: newsHeadline ? { ...newsHeadline, serial: (session.newsSerial || 0) + 1 } : session.lastNews,
    newsSerial: (session.newsSerial || 0) + (newsHeadline ? 1 : 0),
  }
  if (finished) {
    updated.result = calculateResult(session, cash, minute, history)
    updated.showResults = true
  }
  return updated
}

function formatMoney(value) {
  return `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

function getDailyResult(dateKey) {
  return readStorage(`bellrun-result-${dateKey}`, null)
}

function sanitizeLineup(value) {
  const valid = Array.isArray(value)
    ? [...new Set(value.filter((symbol) => COMPANY_UNIVERSE.some((company) => company.symbol === symbol)))]
    : []
  return [...valid, ...TICKERS.map((ticker) => ticker.symbol).filter((symbol) => !valid.includes(symbol))].slice(0, 4)
}

function ApiSettingsModal({ value, onChange, onSave, onClose, status, error, source }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <button className="modal-close" onClick={onClose} aria-label="Close settings">×</button>
        <div className="modal-eyebrow">OPTIONAL MARKET DATA</div>
        <h2 id="settings-title">Bring your own<br /><span>market feed.</span></h2>
        <p className="modal-intro">Paste a free Twelve Data API key to use real 1-minute prices. Without one, BellRun builds a fresh seeded market day automatically.</p>
        <label className="api-label" htmlFor="api-key">TWELVE DATA API KEY</label>
        <input id="api-key" className="api-input" type="password" autoComplete="off" placeholder="Paste API key" value={value} onChange={(event) => onChange(event.target.value)} />
        <div className="api-status"><span className={`status-dot ${status === 'loading' ? 'status-loading' : source === 'Twelve Data' ? 'status-live' : ''}`} />{status === 'loading' ? 'Fetching today’s 1-minute candles…' : source === 'Twelve Data' ? 'Using cached Twelve Data prices.' : 'Seeded simulation is ready to play.'}</div>
        {error && <p className="api-error" role="alert">{error}</p>}
        <button className="primary-button modal-action" onClick={onSave} disabled={status === 'loading'}>{status === 'loading' ? 'Fetching data…' : 'Save key & fetch today'} <span>→</span></button>
        <button className="text-button" onClick={onClose}>Cancel</button>
        <p className="settings-note">Your key stays in this browser. Market requests go directly to Twelve Data.</p>
      </section>
    </div>
  )
}

function MarketHud({ session, value, changePercent, onHelp }) {
  const time = marketTime(session.finished ? SESSION_MINUTES : session.minute)
  const progress = session.finished ? 100 : (session.minute / (SESSION_MINUTES - 1)) * 100
  return (
    <section className="market-hud">
      <div className="market-clock"><div className="clock-label"><span className="live-dot" />{session.finished ? 'MARKET CLOSED' : 'LIVE MARKET CLOCK'}</div><strong>{time}</strong><div className="market-progress"><span style={{ width: `${progress}%` }} /></div><div className="market-endpoints"><span>9:30 AM</span><span>4:00 PM</span></div></div>
      <div className="hud-value"><span>PORTFOLIO VALUE</span><strong>{formatMoney(value)}</strong><small className={changePercent >= 0 ? 'gain' : 'loss'}>{changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%</small></div>
      <div className="hud-detail"><div><span>CASH AVAILABLE</span><b>{formatMoney(session.cash)}</b></div><div><span>TRADES LEFT</span><b>{Math.max(0, MAX_TRADES - session.tradesUsed)}<small> / {MAX_TRADES}</small></b></div></div>
      <button className="hud-help" onClick={onHelp} aria-label="How to play">?</button>
    </section>
  )
}

function NewsTicker({ session }) {
  const latest = [...session.market.news].reverse().find((item) => item.minute <= session.minute)
  const isBreaking = session.lastNews && session.lastNews.minute === session.minute
  return <div className={`news-ticker${isBreaking ? ' news-breaking' : ''}`}><span className="news-badge">{isBreaking ? 'BREAKING' : 'MARKET NEWS'}</span><span className="news-time">{latest ? marketTime(latest.minute) : '9:30 AM'}</span><span className="news-headline">{latest?.headline || 'The opening bell rings. Markets are live.'}</span></div>
}

function App() {
  const today = useMemo(() => new Date(), [])
  const dateKey = useMemo(() => localDateKey(today), [today])
  const number = useMemo(() => dailyNumber(dateKey), [dateKey])
  const [selectedSymbols, setSelectedSymbols] = useState(() => sanitizeLineup(readStorage(LINEUP_KEY, TICKERS.map((ticker) => ticker.symbol))))
  const selectedTickers = useMemo(() => getCompaniesForSymbols(selectedSymbols), [selectedSymbols])
  const fallbackMarket = useMemo(() => getCachedMarketDay(dateKey, selectedTickers) || generateMarketDay(dateKey, selectedTickers), [dateKey, selectedTickers])
  const [market, setMarket] = useState(fallbackMarket)
  const [apiKey, setApiKey] = useState(readApiKey)
  const [apiDraft, setApiDraft] = useState(readApiKey)
  const [apiStatus, setApiStatus] = useState(() => readApiKey() && fallbackMarket.source !== 'Twelve Data' ? 'loading' : 'idle')
  const [apiReload, setApiReload] = useState(0)
  const [apiError, setApiError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [howOpen, setHowOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [companySearch, setCompanySearch] = useState('')
  const [session, setSession] = useState(null)
  const [selectedTicker, setSelectedTicker] = useState('NVDA')
  const [direction, setDirection] = useState('long')
  const [leverage, setLeverage] = useState(1)
  const [size, setSize] = useState(0.25)
  const [stats, setStats] = useState(() => readStorage(STATS_KEY, { daysPlayed: 0, bestReturnPct: null, beatEqualSplit: 0, currentStreak: 0, lastPlayedDate: null }))
  const [dailyResult, setDailyResult] = useState(() => getDailyResult(dateKey))
  const [showSavedResult, setShowSavedResult] = useState(false)
  const recordedToday = useRef(null)
  if (recordedToday.current === null) recordedToday.current = Boolean(readStorage(`bellrun-recorded-${dateKey}`, false))

  useEffect(() => {
    writeStorage(LINEUP_KEY, selectedSymbols)
  }, [selectedSymbols])

  useEffect(() => {
    if (!apiKey || market.source === 'Twelve Data') return undefined
    let active = true
    loadMarketDay(dateKey, apiKey, selectedTickers)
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
        setApiError(`${error.message} BellRun is still playable with its seeded market.`)
      })
    return () => { active = false }
  }, [apiKey, apiReload, dateKey, selectedTickers, market.source])

  useEffect(() => {
    const startedAt = session?.startedAt
    const finished = session?.finished
    if (startedAt == null || finished) return undefined
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt
      const target = Math.min(SESSION_MINUTES - 1, Math.floor((elapsed / SESSION_DURATION_MS) * (SESSION_MINUTES - 1)))
      setSession((current) => advanceSession(current, target))
    }, 170)
    return () => window.clearInterval(timer)
  }, [session?.startedAt, session?.finished])

  useEffect(() => {
    if (!session?.finished || session.practice || !session.result) return undefined
    const recordKey = `bellrun-recorded-${dateKey}`
    if (recordedToday.current || readStorage(recordKey, false)) return undefined
    recordedToday.current = true

    const [year, month, day] = dateKey.split('-').map(Number)
    const yesterday = new Date(year, month - 1, day - 1)
    const yesterdayKey = localDateKey(yesterday)
    const keepStreak = stats.lastPlayedDate === yesterdayKey
    const next = {
      daysPlayed: stats.daysPlayed + 1,
      bestReturnPct: stats.bestReturnPct === null ? session.result.returnPercent : Math.max(stats.bestReturnPct, session.result.returnPercent),
      beatEqualSplit: stats.beatEqualSplit + (session.result.returnPercent > session.result.benchmarkReturnPercent ? 1 : 0),
      currentStreak: session.result.returnPercent > session.result.benchmarkReturnPercent ? keepStreak ? stats.currentStreak + 1 : 1 : 0,
      lastPlayedDate: dateKey,
    }
    try {
      writeStorage(recordKey, true)
    } catch (error) {
      console.error('Unable to record BellRun daily completion.', error)
    }
    writeStorage(STATS_KEY, next)
    writeStorage(`bellrun-result-${dateKey}`, session.result)
    const timer = window.setTimeout(() => {
      setStats(next)
      setDailyResult(session.result)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [dateKey, session, stats])

  useEffect(() => {
    if (!session || settingsOpen || howOpen || pickerOpen || session.finished) return undefined
    const onKeyDown = (event) => {
      if (/^[1-4]$/.test(event.key)) {
        event.preventDefault()
        const ticker = session.market.tickers[Number(event.key) - 1]
        if (ticker) setSelectedTicker(ticker.symbol)
      } else if (event.code === 'Space') {
        event.preventDefault()
        if (session.positions[selectedTicker]) setSession((current) => closePositionInSession(current, selectedTicker))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [session, selectedTicker, settingsOpen, howOpen, pickerOpen])

  function startSession(data, practice = false) {
    setSelectedTicker(data.tickers[0].symbol)
    setDirection('long')
    setLeverage(1)
    setSize(0.25)
    setShowSavedResult(false)
    setSession(createSession(data, practice))
  }

  function startDaily() {
    if (dailyResult) {
      setShowSavedResult(true)
      return
    }
    startSession(market)
  }

  function startPractice() {
    const randomSeed = Math.floor(Math.random() * 4294967296)
    startSession(createPracticeMarketDay(randomSeed, selectedTickers), true)
  }

  function toggleCompany(symbol) {
    const next = selectedSymbols.includes(symbol)
      ? selectedSymbols.filter((item) => item !== symbol)
      : selectedSymbols.length < 4 ? [...selectedSymbols, symbol] : selectedSymbols
    if (next === selectedSymbols) return
    setSelectedSymbols(next)
    const tickers = getCompaniesForSymbols(next)
    if (tickers.length) {
      const nextMarket = getCachedMarketDay(dateKey, tickers) || generateMarketDay(dateKey, tickers)
      setSelectedTicker(tickers[0].symbol)
      setMarket(nextMarket)
      setApiStatus(nextMarket.source === 'Twelve Data' ? 'ready' : apiKey ? 'loading' : 'idle')
      setApiError('')
    }
  }

  function openPosition() {
    setSession((current) => {
      if (!current || current.finished || current.positions[selectedTicker] || current.tradesUsed >= MAX_TRADES || current.cash <= 0) return current
      const margin = current.cash * size
      const entryPrice = current.market.stocks[selectedTicker].prices[current.minute]
      const notional = margin * leverage
      const position = {
        ticker: selectedTicker,
        direction,
        leverage,
        margin,
        quantity: notional / entryPrice,
        entryPrice,
        stop: null,
        target: null,
      }
      return {
        ...current,
        cash: current.cash - margin,
        positions: { ...current.positions, [selectedTicker]: position },
        tradesUsed: current.tradesUsed + 1,
      }
    })
  }

  function closePosition(ticker = selectedTicker) {
    setSession((current) => closePositionInSession(current, ticker))
  }

  function updateSafety(key, value) {
    setSession((current) => {
      const position = current?.positions[selectedTicker]
      if (!position || current.finished) return current
      return {
        ...current,
        positions: { ...current.positions, [selectedTicker]: { ...position, [key]: value } },
      }
    })
  }

  function saveApiKey() {
    const trimmed = apiDraft.trim()
    try {
      if (trimmed) window.localStorage.setItem(API_KEY_STORAGE, trimmed)
      else window.localStorage.removeItem(API_KEY_STORAGE)
    } catch (error) {
      console.error('Unable to save the Twelve Data API key.', error)
      setApiError('Could not save your API key in this browser.')
      return
    }

    setApiKey(trimmed || import.meta.env.VITE_TWELVE_DATA_KEY || '')
    setApiError('')
    if (!trimmed) {
      setMarket(generateMarketDay(dateKey, selectedTickers))
      setApiStatus('idle')
      setApiReload((value) => value + 1)
      return
    }
    if (market.source === 'Twelve Data') {
      setApiStatus('ready')
      return
    }
    setApiStatus('loading')
    setApiReload((value) => value + 1)
  }

  const prices = session ? session.market.stocks[selectedTicker] : null
  const selectedPosition = session?.positions[selectedTicker]
  const portfolio = session ? portfolioValue(session.cash, session.positions, session.market, session.minute) : STARTING_BALANCE
  const returnPercent = ((portfolio / STARTING_BALANCE) - 1) * 100
  const finishedResult = session?.finished ? session.result : null

  return (
    <main className={`app-shell${session ? ' trading-shell' : ' briefing-shell'}`}>
      <Header dateLabel={session?.practice ? 'Random session' : formatLongDate(today)} puzzleNumber={number} marketLabel={session?.practice ? 'PRACTICE MARKET' : undefined} onSettings={!session ? () => { setApiDraft(apiKey); setSettingsOpen(true) } : undefined} />

      {!session && (
        <section className="briefing">
          <div className="brief-topline"><span className="brief-tag"><i /> MORNING BRIEFING</span><span className="source-label"><i className={market.source === 'Twelve Data' ? 'source-live' : ''} />{market.source === 'Twelve Data' ? 'TWELVE DATA' : 'SEEDED MARKET'}</span></div>
          <div className="brief-title-row"><div><div className="eyebrow">YOUR TWO-MINUTE MARKET OPENS IN</div><h1>Ring the <em>bell.</em></h1></div><div className="bell-illustration" aria-hidden="true"><span className="bell-halo" /><svg viewBox="0 0 64 64"><path d="M18 45h28l-4-5V28a10 10 0 0 0-20 0v12l-4 5Zm10 5a4 4 0 0 0 8 0" /><path d="M11 24c1-5 4-9 9-11M53 24c-1-5-4-9-9-11" /></svg><i className="bell-spark spark-a">✦</i><i className="bell-spark spark-b">·</i></div></div>
          <p className="brief-copy">Four familiar stocks. Ten trades. Two minutes to see if you can beat the market.</p>
          <div className="lineup-heading"><div><span>YOUR LINEUP <small>{selectedSymbols.length}/4</small></span><small>CHOOSE STOCKS YOU KNOW</small></div><button onClick={() => { setCompanySearch(''); setPickerOpen(true) }}>Search 100 companies <span>⌕</span></button></div>
          <div className="brief-prices">{market.tickers.map((ticker) => <div key={ticker.symbol}><span>{ticker.symbol}</span><b>${market.stocks[ticker.symbol].prices[0].toFixed(2)}</b><small>{ticker.name}</small></div>)}</div>
          <section className="premarket-card"><div className="section-heading"><span>BEFORE THE BELL</span><span>3 HEADLINES</span></div>{market.premarket.slice(0, 3).map((headline, index) => <div className="premarket-line" key={headline}><span className="headline-index">0{index + 1}</span><p>{headline}</p><span className="headline-arrow">↗</span></div>)}</section>
          <div className="brief-actions">
            <button className="primary-button ring-button" onClick={startDaily} disabled={!dailyResult && selectedSymbols.length !== 4}>{dailyResult ? 'View today’s results' : selectedSymbols.length === 4 ? 'Ring the bell' : `Choose ${4 - selectedSymbols.length} more stocks`}<span>{dailyResult ? '↗' : '2:00'}</span></button>
            <button className="secondary-button" onClick={() => setHowOpen(true)}>How to play <span>?</span></button>
            <button className="practice-button" onClick={startPractice} disabled={selectedSymbols.length !== 4}>Practice mode <span>↗</span></button>
          </div>
          <footer className="brief-footer"><div className="lifetime-stats"><div><strong>{stats.daysPlayed}</strong><span>DAYS PLAYED</span></div><div><strong>{stats.bestReturnPct === null ? '—' : `${stats.bestReturnPct >= 0 ? '+' : ''}${stats.bestReturnPct.toFixed(1)}%`}</strong><span>BEST RETURN</span></div><div><strong>{stats.beatEqualSplit}</strong><span>BEAT THE SPLIT</span></div><div><strong>{stats.currentStreak}</strong><span>DAY STREAK</span></div></div><div className="disclaimer">A SMALL MARKET SIMULATION · NO REAL MONEY INVOLVED</div></footer>
        </section>
      )}

      {session && (
        <section className="trading-app">
          <MarketHud session={session} value={portfolio} changePercent={returnPercent} onHelp={() => setHowOpen(true)} />
          <NewsTicker session={session} />
          <div className="market-content">
            <div className="section-heading watch-heading"><span>WATCHLIST <small>· SELECT A STOCK</small></span><span>1–4 TO SWITCH</span></div>
            <Watchlist stocks={session.market.tickers} market={session.market} minute={session.minute} selected={selectedTicker} positions={session.positions} onSelect={setSelectedTicker} />
            <StockChart stock={prices} minute={session.minute} position={selectedPosition} />
            <ControlDeck
              ticker={selectedTicker}
              position={selectedPosition}
              direction={direction}
              setDirection={setDirection}
              leverage={leverage}
              setLeverage={setLeverage}
              size={size}
              setSize={setSize}
              cash={session.cash}
              tradesRemaining={Math.max(0, MAX_TRADES - session.tradesUsed)}
              onOpen={openPosition}
              onClose={() => closePosition()}
              onSetStop={(value) => updateSafety('stop', value)}
              onSetTarget={(value) => updateSafety('target', value)}
              disabled={session.finished}
            />
            <footer className="trading-footer"><span>{session.market.source === 'Twelve Data' ? 'LIVE HISTORICAL PRICES' : session.practice ? 'RANDOM PRACTICE DAY' : 'SEEDED DAILY MARKET'}</span><button onClick={() => setHowOpen(true)}>New to this? <b>How to play</b></button></footer>
          </div>
          {session.notification && <div className="trade-toast" key={session.serial}>{session.notification}</div>}
          {finishedResult && session.practice && <button className="practice-again" onClick={startPractice}>Start another practice day <span>↻</span></button>}
          {finishedResult && !session.practice && <button className="practice-again" onClick={() => setSession(null)}>Back to briefing <span>↗</span></button>}
        </section>
      )}

      {pickerOpen && <CompanyPickerModal companies={COMPANY_UNIVERSE} selectedSymbols={selectedSymbols} search={companySearch} onSearch={setCompanySearch} onToggle={toggleCompany} onClose={() => setPickerOpen(false)} />}
      {howOpen && <HowToPlayModal onClose={() => setHowOpen(false)} />}
      {settingsOpen && <ApiSettingsModal value={apiDraft} onChange={setApiDraft} onSave={saveApiKey} onClose={() => setSettingsOpen(false)} status={apiStatus} error={apiError} source={market.source} />}
      {session?.finished && session.showResults && <ResultsModal result={session.result} dailyNumber={number} onClose={() => setSession((current) => ({ ...current, showResults: false }))} />}
      {!session && dailyResult && showSavedResult && <ResultsModal result={dailyResult} dailyNumber={number} onClose={() => setShowSavedResult(false)} />}
    </main>
  )
}

export default App
