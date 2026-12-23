import { useEffect, useRef } from 'react'
import PixelAvatar from './PixelAvatar.jsx'
import { DEFAULT_AVATAR } from '../utils/avatar.js'

const WIDTH = 600
const HEIGHT = 210

function box(ctx, x, y, width, height, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}

function drawScene(ctx, time, tickers, replayProgress, mood) {
  const seconds = time / 1000
  const marketMinute = replayProgress == null ? null : Math.floor(replayProgress * 389)
  ctx.clearRect(0, 0, WIDTH, HEIGHT)
  box(ctx, 0, 0, WIDTH, HEIGHT, '#14182e')
  box(ctx, 0, 0, WIDTH, 104, '#1a1e39')

  for (let index = 0; index < 17; index += 1) {
    const x = (index * 43 - time / 45 * 0.18) % (WIDTH + 35)
    box(ctx, x < 0 ? x + WIDTH + 35 : x, 14 + (index % 3) * 8, 2, 2, index % 4 === 0 ? '#ffd166' : '#596187')
  }

  const buildings = [
    { x: 0, width: 76, top: 45, color: '#303858' },
    { x: 88, width: 60, top: 30, color: '#28304d' },
    { x: 448, width: 72, top: 34, color: '#2c3554' },
    { x: 532, width: 68, top: 47, color: '#343b5a' },
  ]
  buildings.forEach((building, index) => {
    box(ctx, building.x, building.top, building.width, 91 - building.top, building.color)
    box(ctx, building.x + 5, building.top - 5, building.width - 10, 5, '#475070')
    for (let windowY = building.top + 10; windowY < 127; windowY += 12) {
      for (let windowX = building.x + 8; windowX < building.x + building.width - 5; windowX += 12) {
        const flicker = ((Math.floor(time / 350) + windowX + windowY) % 7) === 0
        box(ctx, windowX, windowY, 4, 5, flicker ? '#ffd166' : index % 2 ? '#71809e' : '#687692')
      }
    }
  })

  box(ctx, 151, 28, 298, 101, '#b9a77e')
  box(ctx, 157, 33, 286, 91, '#d8c99a')
  box(ctx, 147, 27, 306, 8, '#f0d9a1')
  box(ctx, 162, 39, 276, 5, '#796a54')
  ctx.fillStyle = '#39334a'
  ctx.font = "8px 'Press Start 2P', monospace"
  ctx.textAlign = 'center'
  ctx.fillText('WALL STREET', WIDTH / 2, 52)
  box(ctx, 172, 58, 256, 3, '#87795f')
  for (let index = 0; index < 6; index += 1) {
    const x = 179 + index * 47
    box(ctx, x, 66, 27, 48, '#82785f')
    box(ctx, x + 5, 68, 17, 45, '#eee0b7')
    box(ctx, x + 1, 62, 25, 5, '#8e8067')
    box(ctx, x + 2, 112, 23, 5, '#887a62')
  }
  box(ctx, 155, 119, 290, 5, '#89795d')

  box(ctx, 0, 126, WIDTH, 12, '#181d35')
  box(ctx, 0, 128, WIDTH, 2, '#ffd166')
  box(ctx, 0, 138, WIDTH, 72, '#34344b')
  box(ctx, 0, 139, WIDTH, 3, '#73654e')
  for (let index = 0; index < 13; index += 1) {
    const dashX = (index * 58 - time / 45 * 0.7) % (WIDTH + 50)
    box(ctx, dashX < 0 ? dashX + WIDTH + 50 : dashX, 181, 24, 3, '#c3af7d')
  }

  box(ctx, 0, 111, WIDTH, 14, '#17182a')
  box(ctx, 0, 110, WIDTH, 2, '#e6bd58')
  const tickerText = tickers.map((ticker) => {
    const price = marketMinute == null ? ticker.price : ticker.prices[Math.min(389, marketMinute)]
    return `${ticker.symbol}  $${price?.toFixed(2) || '---'}`
  }).join('     ◆     ')
  ctx.save()
  ctx.beginPath()
  ctx.rect(4, 112, WIDTH - 8, 11)
  ctx.clip()
  ctx.fillStyle = '#73e899'
  ctx.font = "7px 'VT323', monospace"
  ctx.textAlign = 'left'
  ctx.fillText(`${tickerText}     ◆     ${tickerText}`, 8 - (time / 45 * 0.8 % 420), 121)
  ctx.restore()

  if (mood >= 0) {
    for (let index = 0; index < 12; index += 1) {
      const x = (index * 59 + Math.floor(seconds * 19)) % WIDTH
      const y = 16 + ((index * 31 + Math.floor(seconds * 27)) % 83)
      box(ctx, x, y, 3, 3, index % 2 ? '#ffd166' : '#5df19a')
      box(ctx, x + 3, y + 3, 3, 3, index % 2 ? '#ff7a91' : '#ffd166')
    }
  } else {
    for (let index = 0; index < 9; index += 1) {
      const x = (index * 73 + Math.floor(seconds * 30)) % WIDTH
      const y = 22 + ((index * 17) % 85)
      box(ctx, x, y, 14, 5, '#727b9b')
      box(ctx, x + 4, y - 4, 7, 5, '#8791ad')
      box(ctx, x + Math.floor(seconds * 38 + index * 9) % 20, y + 7, 2, 5, '#76c7e6')
    }
  }

  ctx.fillStyle = '#e9dbb1'
  ctx.font = "7px 'VT323', monospace"
  ctx.textAlign = 'left'
  ctx.fillText(marketMinute == null ? 'LIVE MARKET' : `${Math.floor(marketMinute / 389 * 390) + 1}/390 MIN`, 9, 18)
  ctx.textAlign = 'right'
  ctx.fillText(marketMinute == null ? 'CLOSING BELL 4:00 PM' : marketMinute >= 389 ? '4:00 PM' : 'MARKET REPLAY', WIDTH - 9, 18)
}

export default function PixelWallStreet({ players = [], tickers = [], replayProgress = null, className = '' }) {
  const canvasRef = useRef(null)
  const playersRef = useRef(players)
  const tickersRef = useRef(tickers)
  const progressRef = useRef(replayProgress)
  const historyMinute = replayProgress == null ? -1 : Math.floor(replayProgress * 389)
  const activePlayers = players.map((player) => {
    const balance = replayProgress == null ? 0 : player.equityHistory?.[historyMinute] || 10000
    const currentReturn = replayProgress == null ? player.currentReturn || 0 : ((balance / 10000) - 1) * 100
    return { ...player, currentReturn, position: Math.max(12, Math.min(88, 50 + currentReturn * 2.2)) }
  })

  useEffect(() => {
    playersRef.current = players
    tickersRef.current = tickers
    progressRef.current = replayProgress
  }, [players, tickers, replayProgress])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    let frame = 0
    let active = true
    const draw = (time) => {
      if (!active) return
      const activePlayers = playersRef.current
      const minute = progressRef.current == null ? -1 : Math.floor(progressRef.current * 389)
      const savedReturn = activePlayers[0]?.currentReturn || 0
      const replayReturn = minute >= 0 ? (((activePlayers[0]?.equityHistory?.[minute] || 10000) / 10000) - 1) * 100 : savedReturn
      drawScene(context, time, tickersRef.current, progressRef.current, replayReturn)
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      active = false
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className={`pixel-wall-street${className ? ` ${className}` : ''}`}>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} role="img" aria-label="Pixel-art Wall Street with the player's character" />
      {activePlayers.map((player) => (
        <div className="street-player" key={player.id} style={{ left: `${player.position}%` }}>
          <div className="street-player-label">{player.name} {player.currentReturn >= 0 ? '+' : ''}{player.currentReturn.toFixed(1)}%</div>
          <PixelAvatar avatarConfig={player.avatarConfig || DEFAULT_AVATAR} size={49} />
        </div>
      ))}
    </div>
  )
}
