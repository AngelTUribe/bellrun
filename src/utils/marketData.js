const COMPANY_DATA = [
  ['NVDA', 'NVIDIA', 142.5, 'chips'],
  ['MSFT', 'Microsoft', 500, 'software'],
  ['AAPL', 'Apple', 250, 'hardware'],
  ['AMZN', 'Amazon', 220, 'retail'],
  ['GOOGL', 'Alphabet', 200, 'internet'],
  ['META', 'Meta Platforms', 638.4, 'social'],
  ['AVGO', 'Broadcom', 300, 'chips'],
  ['TSLA', 'Tesla', 428.6, 'auto'],
  ['BRK.B', 'Berkshire Hathaway', 500, 'finance'],
  ['JPM', 'JPMorgan Chase', 290, 'finance'],
  ['WMT', 'Walmart', 100, 'retail'],
  ['LLY', 'Eli Lilly', 800, 'healthcare'],
  ['ORCL', 'Oracle', 180, 'software'],
  ['XOM', 'Exxon Mobil', 110, 'energy'],
  ['V', 'Visa', 360, 'finance'],
  ['MA', 'Mastercard', 550, 'finance'],
  ['COST', 'Costco', 950, 'retail'],
  ['NFLX', 'Netflix', 1200, 'media'],
  ['JNJ', 'Johnson & Johnson', 165, 'healthcare'],
  ['PLTR', 'Palantir', 150, 'software'],
  ['ABBV', 'AbbVie', 190, 'healthcare'],
  ['HD', 'Home Depot', 400, 'retail'],
  ['PG', 'Procter & Gamble', 170, 'consumer'],
  ['BAC', 'Bank of America', 45, 'finance'],
  ['CVX', 'Chevron', 160, 'energy'],
  ['KO', 'Coca-Cola', 70, 'consumer'],
  ['GE', 'GE Aerospace', 200, 'industrial'],
  ['AMD', 'AMD', 221.3, 'chips'],
  ['CAT', 'Caterpillar', 380, 'industrial'],
  ['MRK', 'Merck', 100, 'healthcare'],
  ['CSCO', 'Cisco', 65, 'software'],
  ['PM', 'Philip Morris', 150, 'consumer'],
  ['IBM', 'IBM', 280, 'software'],
  ['CRM', 'Salesforce', 300, 'software'],
  ['UNH', 'UnitedHealth Group', 500, 'healthcare'],
  ['WFC', 'Wells Fargo', 80, 'finance'],
  ['GS', 'Goldman Sachs', 600, 'finance'],
  ['MS', 'Morgan Stanley', 140, 'finance'],
  ['LIN', 'Linde', 470, 'materials'],
  ['RTX', 'RTX Corporation', 130, 'industrial'],
  ['AMAT', 'Applied Materials', 190, 'chips'],
  ['MCD', "McDonald's", 310, 'consumer'],
  ['ABT', 'Abbott Laboratories', 130, 'healthcare'],
  ['DIS', 'Walt Disney', 120, 'media'],
  ['TXN', 'Texas Instruments', 200, 'chips'],
  ['QCOM', 'Qualcomm', 170, 'chips'],
  ['NOW', 'ServiceNow', 950, 'software'],
  ['AXP', 'American Express', 300, 'finance'],
  ['INTU', 'Intuit', 700, 'software'],
  ['TMO', 'Thermo Fisher', 500, 'healthcare'],
  ['ISRG', 'Intuitive Surgical', 500, 'healthcare'],
  ['NEE', 'NextEra Energy', 75, 'utilities'],
  ['AMGN', 'Amgen', 300, 'healthcare'],
  ['ACN', 'Accenture', 350, 'software'],
  ['UBER', 'Uber', 85, 'transport'],
  ['BKNG', 'Booking Holdings', 5000, 'travel'],
  ['LOW', "Lowe's", 250, 'retail'],
  ['COP', 'ConocoPhillips', 110, 'energy'],
  ['HON', 'Honeywell', 220, 'industrial'],
  ['UPS', 'UPS', 120, 'transport'],
  ['PEP', 'PepsiCo', 150, 'consumer'],
  ['T', 'AT&T', 25, 'telecom'],
  ['VZ', 'Verizon', 45, 'telecom'],
  ['SBUX', 'Starbucks', 100, 'consumer'],
  ['MDT', 'Medtronic', 100, 'healthcare'],
  ['SCHW', 'Charles Schwab', 80, 'finance'],
  ['BLK', 'BlackRock', 1000, 'finance'],
  ['SPGI', 'S&P Global', 550, 'finance'],
  ['SYK', 'Stryker', 400, 'healthcare'],
  ['DE', 'Deere & Company', 450, 'industrial'],
  ['ADI', 'Analog Devices', 230, 'chips'],
  ['LRCX', 'Lam Research', 100, 'chips'],
  ['ADP', 'Automatic Data Processing', 300, 'software'],
  ['GILD', 'Gilead Sciences', 110, 'healthcare'],
  ['BA', 'Boeing', 180, 'industrial'],
  ['PFE', 'Pfizer', 30, 'healthcare'],
  ['MU', 'Micron Technology', 110, 'chips'],
  ['BSX', 'Boston Scientific', 100, 'healthcare'],
  ['KLAC', 'KLA Corporation', 700, 'chips'],
  ['ANET', 'Arista Networks', 120, 'software'],
  ['DHR', 'Danaher', 250, 'healthcare'],
  ['REGN', 'Regeneron', 700, 'healthcare'],
  ['TJX', 'TJX Companies', 130, 'retail'],
  ['CMCSA', 'Comcast', 40, 'media'],
  ['FDX', 'FedEx', 250, 'transport'],
  ['CVS', 'CVS Health', 70, 'healthcare'],
  ['EQIX', 'Equinix', 900, 'real estate'],
  ['PLD', 'Prologis', 120, 'real estate'],
  ['SO', 'Southern Company', 90, 'utilities'],
  ['EOG', 'EOG Resources', 120, 'energy'],
  ['MAR', 'Marriott International', 300, 'travel'],
  ['TGT', 'Target', 140, 'retail'],
  ['FIS', 'FIS', 80, 'software'],
  ['SNPS', 'Synopsys', 600, 'software'],
  ['MSTR', 'Strategy', 400, 'finance'],
  ['PANW', 'Palo Alto Networks', 200, 'software'],
  ['CRWD', 'CrowdStrike', 400, 'software'],
  ['PDD', 'PDD Holdings', 120, 'retail'],
  ['INTC', 'Intel', 25, 'chips'],
  ['NKE', 'Nike', 75, 'consumer'],
]

const SECTOR_VOLATILITY = {
  chips: 0.003,
  software: 0.0027,
  hardware: 0.0024,
  retail: 0.002,
  internet: 0.0025,
  social: 0.0025,
  auto: 0.0038,
  finance: 0.002,
  healthcare: 0.0018,
  energy: 0.0025,
  consumer: 0.0018,
  industrial: 0.0022,
  media: 0.0023,
  materials: 0.0018,
  utilities: 0.0015,
  transport: 0.0025,
  travel: 0.0025,
  telecom: 0.0017,
  'real estate': 0.0018,
}

export const COMPANY_UNIVERSE = COMPANY_DATA.map(([symbol, name, open, sector], index) => ({
  symbol,
  name,
  open,
  sector,
  volatility: SECTOR_VOLATILITY[sector],
  listIndex: index,
}))

const DEFAULT_SYMBOLS = ['NVDA', 'TSLA', 'AMD', 'META']
const COMPANY_BY_SYMBOL = new Map(COMPANY_UNIVERSE.map((ticker) => [ticker.symbol, ticker]))
export const TICKERS = DEFAULT_SYMBOLS.map((symbol) => COMPANY_BY_SYMBOL.get(symbol))

export const SESSION_MINUTES = 390
export const STARTING_BALANCE = 10000
export const SESSION_DURATION_MS = 120000
export const LIVE_MARKET_REFRESH_MS = 5 * 60 * 1000
const CACHE_PREFIX = 'wally-market-'
const LEGACY_CACHE_PREFIX = 'bellrun-market-'
const CACHE_VERSION = 5

const NEWS = [
  { minute: 45, headline: 'New AI chip partnership lifts semiconductor shares', impacts: { NVDA: 0.005, AMD: 0.0015 }, sectorImpacts: { chips: 0.0012 } },
  { minute: 112, headline: 'Electric-car deliveries top analyst expectations', impacts: { TSLA: 0.006 }, sectorImpacts: { auto: 0.002 } },
  { minute: 190, headline: 'Chip sector outlook lifts semiconductor makers', impacts: { AMD: 0.0045, NVDA: 0.002 }, sectorImpacts: { chips: 0.003 } },
  { minute: 274, headline: 'Digital ad demand sets a fresh quarterly record', impacts: { META: 0.0045 }, sectorImpacts: { social: 0.002, internet: 0.001 } },
  { minute: 332, headline: 'Afternoon rate jitters weigh on large companies', impacts: {}, broadImpact: -0.0005, sectorImpacts: { chips: -0.001, social: -0.001, finance: -0.0006, auto: -0.0008 } },
]

const PREMARKET_HEADLINES = [
  'Chipmakers in focus as AI spending stays strong',
  'Investors watch for fresh auto delivery numbers',
  'Tech shares steady before the opening bell',
]

function createDailyNews(tickers) {
  const sectors = new Set(tickers.map((ticker) => ticker.sector))
  const headlines = [
    sectors.has('chips') ? NEWS[0].headline : 'Opening-hour buying lifts large-cap stocks',
    sectors.has('auto') ? NEWS[1].headline : 'Fresh consumer data gives investors a reason to cheer',
    sectors.has('chips') ? NEWS[2].headline : 'Earnings outlook nudges broad-market shares higher',
    sectors.has('social') || sectors.has('internet') ? NEWS[3].headline : 'Online spending sends a fresh signal to investors',
    NEWS[4].headline,
  ]
  return NEWS.map((event, index) => ({
    ...event,
    headline: headlines[index],
    broadImpact: event.broadImpact ?? (index < 4 ? 0.00025 : undefined),
  }))
}

export function hashSeed(value) {
  let hash = 1779033703 ^ value.length
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 3432918353)
    hash = (hash << 13) | (hash >>> 19)
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507)
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909)
  return (hash ^ (hash >>> 16)) >>> 0
}

export function mulberry32(seed) {
  return function random() {
    let value = (seed += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function getDailyTickers(dateKey, count = 3) {
  const random = mulberry32(hashSeed(`daily-stocks-${dateKey}`))
  const pool = [...COMPANY_UNIVERSE]
  const selected = []
  while (selected.length < count && pool.length) {
    const index = Math.floor(random() * pool.length)
    selected.push(pool.splice(index, 1)[0])
  }
  return selected
}

function buildStock(ticker, prices, volumes) {
  let totalValue = 0
  let totalVolume = 0
  const vwap = prices.map((price, index) => {
    totalValue += price * volumes[index]
    totalVolume += volumes[index]
    return totalValue / totalVolume
  })
  return { ...ticker, prices, volumes, vwap }
}

function cacheKey(dateKey, tickers, kind = 'market') {
  const selection = tickers.map((ticker) => ticker.symbol).sort().join('-')
  return `${CACHE_PREFIX}${dateKey}-${selection}-${kind}`
}

export function getCompaniesForSymbols(symbols) {
  return symbols.map((symbol) => COMPANY_BY_SYMBOL.get(symbol)).filter(Boolean)
}

export function generateMarketDay(dateKey, tickers = TICKERS) {
  const random = mulberry32(hashSeed(dateKey))
  const dailyNews = createDailyNews(tickers)
  const stocks = Object.fromEntries(tickers.map((ticker) => {
    const openingPrice = ticker.open * (1 + (random() - 0.5) * 0.018)
    return [ticker.symbol, { ticker, prices: [openingPrice], volumes: [Math.round(450000 + random() * 350000)] }]
  }))
  const news = dailyNews.map((event) => ({ minute: event.minute, headline: event.headline }))

  for (let minute = 1; minute < SESSION_MINUTES; minute += 1) {
    const broadMarketMove = (random() - 0.5) * 0.0022
    const chipSectorMove = (random() - 0.5) * 0.0015
    const event = dailyNews.find((item) => item.minute === minute)

    for (const ticker of tickers) {
      const stock = stocks[ticker.symbol]
      const previous = stock.prices[minute - 1]
      const sharedMove = broadMarketMove + (ticker.sector === 'chips' ? chipSectorMove : 0)
      const individualMove = (random() - 0.5) * ticker.volatility * 2
      const catalystMove = event?.impacts[ticker.symbol] ?? event?.sectorImpacts[ticker.sector] ?? event?.broadImpact ?? 0
      const drift = ticker.sector === 'chips' ? 0.000025 : 0.000012
      stock.prices.push(Math.max(0.5, previous * (1 + sharedMove + individualMove + catalystMove + drift)))

      const intradayShape = 1 + 0.45 * Math.sin((minute / SESSION_MINUTES) * Math.PI * 2)
      const spike = event ? 2.8 : random() < 0.025 ? 2.2 : 1
      stock.volumes.push(Math.round((350000 + random() * 550000) * intradayShape * spike))
    }
  }

  return {
    dateKey,
    source: 'simulation',
    tickers,
    news,
    premarket: PREMARKET_HEADLINES,
    stocks: Object.fromEntries(tickers.map((ticker) => {
      const stock = stocks[ticker.symbol]
      return [ticker.symbol, buildStock(ticker, stock.prices, stock.volumes)]
    })),
  }
}

function readCache(dateKey, tickers, { source, maxAgeMs, kind = 'market' } = {}) {
  try {
    const cacheKind = source === 'Twelve Data' ? kind : 'market'
    const key = cacheKey(dateKey, tickers, cacheKind)
    let raw = window.localStorage.getItem(key)
    let legacyKey = null
    if (!raw) {
      legacyKey = key.replace(CACHE_PREFIX, LEGACY_CACHE_PREFIX)
      raw = window.localStorage.getItem(legacyKey)
    }
    if (!raw) return null
    const cached = JSON.parse(raw)
    const symbols = cached.data.tickers.map((ticker) => ticker.symbol).sort()
    const expected = tickers.map((ticker) => ticker.symbol).sort()
    if (cached.version !== CACHE_VERSION || symbols.length !== expected.length || symbols.some((symbol, index) => symbol !== expected[index])) return null
    if (source && cached.data.source !== source) return null
    if (maxAgeMs !== undefined && (!Number.isFinite(Number(cached.cachedAt)) || Date.now() - Number(cached.cachedAt) > maxAgeMs)) return null
    if (!tickers.every((ticker) => cached.data.stocks[ticker.symbol]?.prices.length === SESSION_MINUTES)) return null
    if (legacyKey) {
      writeCache(dateKey, tickers, cached.data)
      if (window.localStorage.getItem(key)) window.localStorage.removeItem(legacyKey)
    }
    return { ...cached.data, tickers }
  } catch (error) {
    console.error('Unable to read cached Wally market data.', error)
    return null
  }
}

function writeCache(dateKey, tickers, data, kind = 'market') {
  try {
    const cacheKind = data.source === 'Twelve Data' ? kind : 'market'
    window.localStorage.setItem(cacheKey(dateKey, tickers, cacheKind), JSON.stringify({ version: CACHE_VERSION, cachedAt: Date.now(), data }))
  } catch (error) {
    console.error('Unable to cache Wally market data.', error)
  }
}

export function cacheMarketDay(dateKey, tickers, data) {
  writeCache(dateKey, tickers, data)
}

function normalizeTickerCandles(values, dateKey, ticker, allowPartial) {
  const candles = (Array.isArray(values) ? values : [])
    .filter((candle) => String(candle.datetime).startsWith(dateKey))
    .map((candle) => {
      const datetime = String(candle.datetime).replace('T', ' ')
      const [hour, minute] = datetime.slice(11, 16).split(':').map(Number)
      const minuteOfDay = hour * 60 + minute
      if (!Number.isFinite(minuteOfDay) || minuteOfDay < 570 || minuteOfDay >= 960) return null
      const price = Number(candle.close)
      if (!Number.isFinite(price) || price <= 0) {
        throw new Error(`Twelve Data returned invalid prices for ${ticker.symbol}.`)
      }
      return {
        minute: minuteOfDay,
        price,
        volume: Math.max(1, Number(candle.volume) || 1),
      }
    })
    .filter(Boolean)
    .sort((left, right) => left.minute - right.minute)

  if (!candles.length) throw new Error(`Twelve Data has no ${dateKey} candles for ${ticker.symbol}.`)
  if (!allowPartial && candles.length < SESSION_MINUTES) {
    throw new Error(`Twelve Data returned fewer than ${SESSION_MINUTES} candles for ${ticker.symbol}.`)
  }

  const prices = []
  const volumes = []
  let candleIndex = 0
  let lastPrice = candles[0].price
  let lastVolume = candles[0].volume
  for (let index = 0; index < SESSION_MINUTES; index += 1) {
    const minuteOfDay = 570 + index
    while (candleIndex < candles.length && candles[candleIndex].minute <= minuteOfDay) {
      lastPrice = candles[candleIndex].price
      lastVolume = candles[candleIndex].volume
      candleIndex += 1
    }
    prices.push(lastPrice)
    volumes.push(lastVolume)
  }
  return { prices, volumes }
}

function makeIntradayParams(ticker, dateKey, apiKey) {
  return new URLSearchParams({
    symbol: ticker.symbol,
    interval: '1min',
    outputsize: String(SESSION_MINUTES),
    order: 'ASC',
    timezone: 'America/New_York',
    start_date: `${dateKey} 09:30:00`,
    end_date: `${dateKey} 16:00:00`,
    apikey: apiKey,
  })
}

async function fetchTicker(ticker, dateKey, apiKey) {
  const params = makeIntradayParams(ticker, dateKey, apiKey)
  const response = await fetch(`https://api.twelvedata.com/time_series?${params}`)
  if (!response.ok) throw new Error(`Twelve Data request failed for ${ticker.symbol} (${response.status}).`)
  const result = await response.json()
  if (result.status === 'error') throw new Error(`Twelve Data: ${result.message || 'Market data request failed.'}`)
  return normalizeTickerCandles(result.values, dateKey, ticker, false)
}

export async function loadMarketDay(dateKey, apiKey, tickers = TICKERS) {
  const cached = readCache(dateKey, tickers, { source: apiKey ? 'Twelve Data' : 'simulation', kind: 'historical' })
  if (cached) return cached
  if (!apiKey) {
    const simulated = generateMarketDay(dateKey, tickers)
    writeCache(dateKey, tickers, simulated)
    return simulated
  }

  const records = await Promise.all(tickers.map((ticker) => fetchTicker(ticker, dateKey, apiKey)))
  const stocks = Object.fromEntries(tickers.map((ticker, index) => {
    const { prices, volumes } = records[index]
    return [ticker.symbol, buildStock(ticker, prices, volumes)]
  }))
  const data = {
    dateKey,
    source: 'Twelve Data',
    tickers,
    news: createDailyNews(tickers).map((event) => ({ minute: event.minute, headline: event.headline })),
    premarket: PREMARKET_HEADLINES,
    stocks,
  }
  writeCache(dateKey, tickers, data, 'historical')
  return data
}

async function fetchLiveTicker(ticker, dateKey, apiKey) {
  const params = makeIntradayParams(ticker, dateKey, apiKey)
  const response = await fetch(`https://api.twelvedata.com/time_series?${params}`)
  if (!response.ok) throw new Error(`Twelve Data request failed for ${ticker.symbol} (${response.status}).`)
  const result = await response.json()
  if (result.status === 'error') throw new Error(`Twelve Data: ${result.message || 'Market data request failed.'}`)
  return normalizeTickerCandles(result.values, dateKey, ticker, true)
}

export async function loadLiveMarketDay(dateKey, apiKey, tickers = TICKERS, { force = false } = {}) {
  if (!apiKey) {
    const cached = readCache(dateKey, tickers, { source: 'simulation' })
    if (cached) return cached
    const simulated = generateMarketDay(dateKey, tickers)
    writeCache(dateKey, tickers, simulated)
    return simulated
  }
  const cached = force ? null : readCache(dateKey, tickers, { source: 'Twelve Data', kind: 'live', maxAgeMs: LIVE_MARKET_REFRESH_MS })
  if (cached) return cached
  const records = await Promise.all(tickers.map((ticker) => fetchLiveTicker(ticker, dateKey, apiKey)))
  const data = {
    dateKey,
    source: 'Twelve Data',
    tickers,
    news: createDailyNews(tickers).map((event) => ({ minute: event.minute, headline: event.headline })),
    premarket: PREMARKET_HEADLINES,
    stocks: Object.fromEntries(tickers.map((ticker, index) => [
      ticker.symbol,
      buildStock(ticker, records[index].prices, records[index].volumes),
    ])),
  }
  writeCache(dateKey, tickers, data, 'live')
  return data
}

export function getCachedMarketDay(dateKey, tickers = TICKERS, options) {
  return readCache(dateKey, tickers, options)
}

export function createPracticeMarketDay(seed, tickers = TICKERS) {
  const day = generateMarketDay(`practice-${seed}`, tickers)
  return { ...day, source: 'practice', dateKey: 'practice' }
}

export function dailyNumber(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = Date.UTC(year, month - 1, day)
  const startDate = Date.UTC(2026, 11, 22)
  return Math.floor((date - startDate) / 86400000) + 1
}

export function marketTime(minute) {
  const totalMinutes = 9 * 60 + 30 + minute
  const hour24 = Math.floor(totalMinutes / 60)
  const hour = hour24 % 12 || 12
  const minutePart = String(totalMinutes % 60).padStart(2, '0')
  return `${hour}:${minutePart} ${hour24 < 12 ? 'AM' : 'PM'}`
}

export function positionPnl(position, price) {
  const side = position.direction === 'long' ? 1 : -1
  return (price - position.entryPrice) * position.quantity * side
}

export function positionValue(position, price) {
  return position.margin + Math.max(-position.margin, positionPnl(position, price))
}

export function portfolioValue(cash, positions, market, minute) {
  return Object.values(positions).reduce((total, position) => {
    if (!position) return total
    return total + positionValue(position, market.stocks[position.ticker].prices[minute])
  }, cash)
}

export function benchmarkValue(market, minute) {
  const tickers = market.tickers || TICKERS
  const allocation = STARTING_BALANCE / tickers.length
  return tickers.reduce((total, ticker) => {
    const stock = market.stocks[ticker.symbol]
    return total + allocation * (stock.prices[minute] / stock.prices[0])
  }, 0)
}

export function buildRank(returnPercent) {
  if (returnPercent >= 15) return 'S'
  if (returnPercent >= 7) return 'A'
  if (returnPercent >= 0) return 'B'
  if (returnPercent >= -5) return 'C'
  return 'F'
}

export function computeMarketMove(position, price) {
  return positionPnl(position, price) / position.margin
}

export function levelPrice(position, targetReturn) {
  const side = position.direction === 'long' ? 1 : -1
  return position.entryPrice + (targetReturn * position.margin / position.quantity) * side
}
