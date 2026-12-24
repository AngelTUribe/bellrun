import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import {
  benchmarkValue,
  LIVE_MARKET_REFRESH_MS,
  loadLiveMarketDay,
  loadMarketDay,
  STARTING_BALANCE,
  TICKERS,
} from './marketData.js'

const originalWindow = globalThis.window
const originalFetch = globalThis.fetch
const storage = new Map()
const requests = []
const tickers = TICKERS.slice(0, 1)

beforeEach(() => {
  storage.clear()
  requests.length = 0
  globalThis.window = {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  }
  globalThis.fetch = async (requestUrl) => {
    const url = new URL(requestUrl)
    requests.push(url)
    const dateKey = url.searchParams.get('start_date').slice(0, 10)
    const values = Array.from({ length: 390 }, (_, index) => {
      const minuteOfDay = 570 + index
      const hour = String(Math.floor(minuteOfDay / 60)).padStart(2, '0')
      const minute = String(minuteOfDay % 60).padStart(2, '0')
      return {
        datetime: `${dateKey} ${hour}:${minute}:00`,
        close: String(100 + index / 100),
        volume: '1000',
      }
    })
    return { ok: true, json: async () => ({ values }) }
  }
})

after(() => {
  if (originalWindow === undefined) delete globalThis.window
  else globalThis.window = originalWindow
  globalThis.fetch = originalFetch
})

test('historical requests are scoped to the requested trading date and cached separately from live data', async () => {
  const dateKey = '2026-06-01'
  const historical = await loadMarketDay(dateKey, 'test-key', tickers)

  assert.equal(historical.source, 'Twelve Data')
  assert.equal(historical.stocks[tickers[0].symbol].prices.length, 390)
  assert.equal(historical.stocks[tickers[0].symbol].prices[0], 100)
  assert.equal(historical.stocks[tickers[0].symbol].prices[389], 103.89)
  assert.equal(requests[0].searchParams.get('start_date'), `${dateKey} 09:30:00`)
  assert.equal(requests[0].searchParams.get('end_date'), `${dateKey} 16:00:00`)

  await loadMarketDay(dateKey, 'test-key', tickers)
  assert.equal(requests.length, 1)

  const live = await loadLiveMarketDay(dateKey, 'test-key', tickers)
  assert.equal(live.source, 'Twelve Data')
  assert.equal(requests.length, 2)
})

test('live market data is cached for the refresh interval and can be explicitly refreshed', async () => {
  const dateKey = '2026-06-02'
  const first = await loadLiveMarketDay(dateKey, 'test-key', tickers)
  const cached = await loadLiveMarketDay(dateKey, 'test-key', tickers)

  assert.equal(first.source, 'Twelve Data')
  assert.equal(cached.source, 'Twelve Data')
  assert.equal(requests.length, 1)

  const liveCacheKey = [...storage.keys()].find((key) => key.endsWith('-live'))
  const cache = JSON.parse(storage.get(liveCacheKey))
  cache.cachedAt = Date.now() - LIVE_MARKET_REFRESH_MS - 1
  storage.set(liveCacheKey, JSON.stringify(cache))

  await loadLiveMarketDay(dateKey, 'test-key', tickers)
  assert.equal(requests.length, 2)

  await loadLiveMarketDay(dateKey, 'test-key', tickers, { force: true })
  assert.equal(requests.length, 3)
})

test('a cached simulation is not used when a Twelve Data key is configured', async () => {
  const dateKey = '2026-06-03'
  const simulated = await loadMarketDay(dateKey, '', tickers)
  const real = await loadMarketDay(dateKey, 'test-key', tickers)

  assert.equal(simulated.source, 'simulation')
  assert.equal(real.source, 'Twelve Data')
  assert.equal(requests.length, 1)
})

test('the equal-split benchmark is the equal-weight average stock performance', () => {
  const market = {
    tickers: [{ symbol: 'A' }, { symbol: 'B' }, { symbol: 'C' }],
    stocks: {
      A: { prices: [100, 120] },
      B: { prices: [100, 90] },
      C: { prices: [100, 105] },
    },
  }

  const averageChange = (benchmarkValue(market, 1) / STARTING_BALANCE - 1) * 100
  assert.ok(Math.abs(averageChange - 5) < 1e-9)
})
