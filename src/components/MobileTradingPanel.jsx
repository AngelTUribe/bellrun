import { useState } from 'react'
import ControlDeck from './ControlDeck.jsx'
import PortfolioChart from './PortfolioChart.jsx'
import QuickTradeBar from './QuickTradeBar.jsx'
import { STARTING_BALANCE } from '../utils/marketData.js'

function money(value) {
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

function compactMoney(value) {
  if (value >= 1000) return `$${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`
  return money(value)
}

export default function MobileTradingPanel({
  session,
  selectedTicker,
  onSelectStock,
  onSelectChartTicker,
  onAllocate,
  onSell,
  onEvenSplit,
  onLockTrades,
}) {
  const [chartSelectionState, setChartSelectionState] = useState({
    ticker: selectedTicker,
    tab: selectedTicker,
  })
  const chartSelection = chartSelectionState.ticker === selectedTicker
    ? chartSelectionState.tab
    : selectedTicker
  const market = session.market
  const locked = session.tradingLocked || session.finished
  const tradeTicker = market.tickers.find(({ symbol }) => symbol === selectedTicker) || market.tickers[0]
  const tradeStock = market.stocks[tradeTicker.symbol]
  const price = tradeStock.prices[Math.max(0, session.minute)]
  const holding = session.holdings[tradeTicker.symbol]
  const cashPercent = Math.max(0, Math.min(100, (session.cash / STARTING_BALANCE) * 100))
  const portfolioValue = market.tickers.reduce((total, ticker) => (
    total + (session.holdings[ticker.symbol]?.shares || 0) * market.stocks[ticker.symbol].prices[session.minute]
  ), session.cash)
  const portfolioChange = ((portfolioValue / STARTING_BALANCE) - 1) * 100

  return (
    <div className="mobile-trading-panel">
      <div className="mobile-trading-top">
        <div className="mobile-cash-row">
          <div className="mobile-cash-block">
            <div><span>CASH:</span><strong>{money(session.cash)}</strong></div>
            <div
              className="mobile-cash-track"
              role="progressbar"
              aria-label="Cash remaining from starting balance"
              aria-valuemin="0"
              aria-valuemax={STARTING_BALANCE}
              aria-valuenow={Math.max(0, Math.round(session.cash))}
            >
              <i style={{ width: `${cashPercent}%` }} />
            </div>
          </div>
          <button type="button" className="mobile-even-split" disabled={locked} onClick={onEvenSplit}>
            EVEN SPLIT
          </button>
        </div>

        <div className="mobile-stock-switcher" role="tablist" aria-label="Select chart and stock">
          <button
            type="button"
            role="tab"
            aria-selected={chartSelection === 'portfolio'}
            className={`mobile-stock-pill mobile-portfolio-pill${chartSelection === 'portfolio' ? ' is-selected' : ''}`}
            onClick={() => setChartSelectionState({ ticker: selectedTicker, tab: 'portfolio' })}
          >
            <strong>PORT</strong>
            <span className={portfolioChange >= 0 ? 'gain' : 'loss'}>
              {portfolioChange >= 0 ? '+' : ''}{portfolioChange.toFixed(1)}%
            </span>
          </button>
          {market.tickers.map((ticker) => {
            const stock = market.stocks[ticker.symbol]
            const stockPrice = stock.prices[Math.max(0, session.minute)]
            const change = ((stockPrice / stock.prices[0]) - 1) * 100
            const allocation = (session.holdings[ticker.symbol]?.shares || 0) * stockPrice
            const selected = chartSelection === ticker.symbol
            return (
              <button
                key={ticker.symbol}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`mobile-stock-pill${selected ? ' is-selected' : ''}`}
                onClick={() => {
                  setChartSelectionState({ ticker: ticker.symbol, tab: ticker.symbol })
                  onSelectStock(ticker.symbol)
                }}
              >
                <strong>{ticker.symbol}</strong>
                <span className={change >= 0 ? 'gain' : 'loss'}>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</span>
                <small>{compactMoney(allocation)}</small>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mobile-chart-zone">
        <PortfolioChart
          session={session}
          selectedTicker={chartSelection}
          onSelectTicker={onSelectChartTicker}
          activeTab={chartSelection}
          hideTabs
        />
      </div>

      <div className="mobile-trading-bottom">
        <QuickTradeBar
          stock={tradeStock}
          price={price}
          holding={holding}
          cash={session.cash}
          locked={locked}
          onAllocate={onAllocate}
          onSell={onSell}
          mobileLayout
        />
        <ControlDeck locked={locked} disabled={session.finished} onLockTrades={onLockTrades} />
      </div>
    </div>
  )
}
