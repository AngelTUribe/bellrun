import { useEffect, useRef } from 'react'

const WIDTH = 600
const HEIGHT = 210
const RACER_COLORS = {
  cat: ['#f2bd78', '#4b335e', '#e9e4c9'],
  pigeon: ['#8aa5ba', '#4a6276', '#e4bb63'],
  frog: ['#61d789', '#2a7352', '#f1d66d'],
  coffee: ['#ed9a76', '#475d86', '#b27647'],
  bull: ['#f2c65f', '#b97627', '#ffed9c'],
  robot: ['#aeb4d1', '#565b78', '#63e5ca'],
}

function box(ctx, x, y, width, height, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}

function drawSprite(ctx, sprite, x, y, bounce, time, mood) {
  const [skin, clothes, accent] = RACER_COLORS[sprite] || RACER_COLORS.cat
  const top = Math.round(y + bounce)
  const center = Math.round(x)

  if (sprite === 'cat') {
    box(ctx, center - 11, top + 2, 8, 8, skin)
    box(ctx, center + 3, top + 2, 8, 8, skin)
    box(ctx, center - 10, top + 7, 21, 14, skin)
    box(ctx, center - 8, top + 11, 3, 3, '#202239')
    box(ctx, center + 5, top + 11, 3, 3, '#202239')
    box(ctx, center - 4, top + 15, 8, 2, '#c96f69')
    box(ctx, center - 8, top + 21, 17, 15, clothes)
    box(ctx, center - 1, top + 22, 4, 8, accent)
    box(ctx, center - 9, top + 34, 7, 4, '#dfd9c8')
    box(ctx, center + 2, top + 34, 7, 4, '#dfd9c8')
    box(ctx, center + 8, top + 27, 8, 3, skin)
    box(ctx, center + 13, top + 25, 4, 3, skin)
  } else if (sprite === 'pigeon') {
    box(ctx, center - 8, top + 9, 17, 17, skin)
    box(ctx, center - 1, top + 5, 12, 12, '#aeb8c9')
    box(ctx, center + 9, top + 10, 7, 4, accent)
    box(ctx, center + 6, top + 8, 2, 2, '#202239')
    box(ctx, center - 8, top + 24, 16, 11, clothes)
    box(ctx, center - 13, top + 28, 8, 7, '#c68f4d')
    box(ctx, center - 14, top + 27, 10, 2, accent)
    box(ctx, center - 7, top + 34, 4, 4, '#e8a94c')
    box(ctx, center + 3, top + 34, 4, 4, '#e8a94c')
  } else if (sprite === 'frog') {
    box(ctx, center - 10, top + 7, 8, 9, skin)
    box(ctx, center + 2, top + 7, 8, 9, skin)
    box(ctx, center - 9, top + 11, 20, 13, skin)
    box(ctx, center - 7, top + 8, 4, 4, '#f4e8bd')
    box(ctx, center + 4, top + 8, 4, 4, '#f4e8bd')
    box(ctx, center - 5, top + 9, 2, 2, '#26304a')
    box(ctx, center + 5, top + 9, 2, 2, '#26304a')
    box(ctx, center - 5, top + 18, 12, 2, '#256342')
    box(ctx, center - 8, top + 24, 17, 11, clothes)
    box(ctx, center - 1, top + 24, 4, 8, accent)
    box(ctx, center - 8, top + 34, 6, 4, skin)
    box(ctx, center + 2, top + 34, 6, 4, skin)
  } else if (sprite === 'coffee') {
    box(ctx, center - 7, top + 7, 14, 14, skin)
    box(ctx, center - 5, top + 4, 12, 5, '#533f3d')
    box(ctx, center - 4, top + 12, 3, 3, '#26304a')
    box(ctx, center + 2, top + 12, 3, 3, '#26304a')
    box(ctx, center - 8, top + 22, 16, 13, clothes)
    box(ctx, center - 1, top + 23, 4, 7, accent)
    box(ctx, center + 8, top + 24, 9, 8, '#f5eee0')
    box(ctx, center + 10, top + 25, 5, 2, '#a65d41')
    box(ctx, center - 7, top + 34, 6, 4, '#e5c4a0')
    box(ctx, center + 1, top + 34, 6, 4, '#e5c4a0')
  } else if (sprite === 'bull') {
    box(ctx, center - 12, top + 9, 8, 5, accent)
    box(ctx, center + 4, top + 9, 8, 5, accent)
    box(ctx, center - 10, top + 7, 20, 16, skin)
    box(ctx, center - 7, top + 10, 3, 3, '#443229')
    box(ctx, center + 4, top + 10, 3, 3, '#443229')
    box(ctx, center - 3, top + 17, 7, 4, '#e6a14a')
    box(ctx, center - 8, top + 23, 17, 12, clothes)
    box(ctx, center - 1, top + 24, 4, 7, accent)
    box(ctx, center - 7, top + 34, 6, 4, '#895328')
    box(ctx, center + 2, top + 34, 6, 4, '#895328')
  } else {
    box(ctx, center - 8, top + 8, 16, 14, skin)
    box(ctx, center - 2, top + 2, 4, 6, accent)
    box(ctx, center - 4, top, 8, 3, accent)
    box(ctx, center - 4, top + 13, 3, 3, '#3a3150')
    box(ctx, center + 2, top + 13, 3, 3, '#3a3150')
    box(ctx, center - 9, top + 23, 18, 12, clothes)
    box(ctx, center - 4, top + 26, 8, 3, accent)
    box(ctx, center - 7, top + 34, 6, 4, '#7b829e')
    box(ctx, center + 2, top + 34, 6, 4, '#7b829e')
  }

  if (sprite === 'cat' && mood < 0) box(ctx, center + 11, top + 4 + (Math.floor(time / 160) % 4), 3, 5, '#73d7ee')
}

function drawScene(ctx, time, racers, tickers, replayProgress, drift, tween, popups, rankState) {
  const seconds = time / 1000
  const marketMinute = replayProgress == null ? null : Math.floor(replayProgress * 389)
  const currentRacers = racers.map((racer) => {
    const value = marketMinute == null ? racer.value : racer.history[Math.min(389, marketMinute)] ?? racer.value
    return { ...racer, value, returnPercent: ((value / 10000) - 1) * 100 }
  }).sort((a, b) => b.returnPercent - a.returnPercent)
  const playerIndex = currentRacers.findIndex((racer) => racer.id === 'you')
  const playerRank = playerIndex + 1
  if (rankState.lastRank && playerRank < rankState.lastRank) {
    for (let passed = 0; passed < rankState.lastRank - playerRank; passed += 1) popups.push({ until: time + 900, offset: passed })
  }
  rankState.lastRank = playerRank

  ctx.clearRect(0, 0, WIDTH, HEIGHT)
  box(ctx, 0, 0, WIDTH, HEIGHT, '#14182e')
  box(ctx, 0, 0, WIDTH, 104, '#1a1e39')

  for (let index = 0; index < 17; index += 1) {
    const x = (index * 43 - drift * 0.18) % (WIDTH + 35)
    const windowX = x < 0 ? x + WIDTH + 35 : x
    box(ctx, windowX, 14 + (index % 3) * 8, 2, 2, index % 4 === 0 ? '#ffd166' : '#596187')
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
    const dashX = (index * 58 - drift * 0.7) % (WIDTH + 50)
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
  ctx.fillText(`${tickerText}     ◆     ${tickerText}`, 8 - (drift * 0.8 % 420), 121)
  ctx.restore()

  const mood = racers.find((racer) => racer.id === 'you')?.returnPercent || 0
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

  const racerStep = (WIDTH - 100) / Math.max(1, currentRacers.length - 1)
  const playerReturn = currentRacers.find((racer) => racer.id === 'you')?.returnPercent || 0
  currentRacers.forEach((racer, index) => {
    const targetX = WIDTH - 50 - racerStep * index
    const oldX = tween.positions.get(racer.id) ?? targetX
    const x = oldX + (targetX - oldX) * 0.16
    tween.positions.set(racer.id, x)
    const bounce = Math.sin(seconds * 9 + index * 1.4) * 2
    const playerLabel = racer.id === 'you' ? `YOU #${playerRank} ${playerReturn >= 0 ? '+' : ''}${playerReturn.toFixed(1)}%` : racer.name.split(' ')[0]
    const badgeWidth = Math.max(37, playerLabel.length * (racer.id === 'you' ? 5.2 : 4.2) + 10)
    box(ctx, x - badgeWidth / 2 + 1, 145 + bounce, badgeWidth, 11, racer.id === 'you' ? '#38ef7d' : '#d8c99a')
    ctx.fillStyle = '#1b2037'
    ctx.font = racer.id === 'you' ? "5px 'Press Start 2P', monospace" : "6px 'VT323', monospace"
    ctx.textAlign = 'center'
    ctx.fillText(playerLabel, x, 153 + bounce, badgeWidth - 4)
    if (racer.id === 'you' && playerReturn < 0) {
      box(ctx, x + 10, 135 + bounce + Math.floor(seconds * 8) % 4, 3, 5, '#76c7e6')
    }
    if (racer.id === 'you' && playerReturn > 0) {
      box(ctx, x - 16, 166 + bounce + Math.floor(seconds * 11) % 3, 3, 3, '#ffd166')
      box(ctx, x - 22, 158 + bounce + Math.floor(seconds * 7) % 4, 2, 2, '#38ef7d')
    }
    drawSprite(ctx, racer.sprite, x, 158, bounce, time, playerReturn)
    if (racer.id === 'you') {
      ctx.fillStyle = '#ffd166'
      ctx.font = "8px 'Press Start 2P', monospace"
      popups.filter((popup) => popup.until > time).forEach((popup, popupIndex) => {
        ctx.fillText('+1', x + 19 + popupIndex * 12, 138 + bounce - Math.sin(seconds * 8 + popup.offset) * 4)
      })
    }
  })

  ctx.fillStyle = '#e9dbb1'
  ctx.font = "7px 'VT323', monospace"
  ctx.textAlign = 'left'
  ctx.fillText(marketMinute == null ? 'LIVE MARKET' : `${Math.floor(marketMinute / 389 * 390) + 1}/390 MIN`, 9, 18)
  ctx.textAlign = 'right'
  ctx.fillText(marketMinute == null ? 'CLOSING BELL 4:00 PM' : marketMinute >= 389 ? '4:00 PM' : 'RACE REPLAY', WIDTH - 9, 18)
}

export default function PixelWallStreet({ racers, tickers = [], replayProgress = null, className = '' }) {
  const canvasRef = useRef(null)
  const racersRef = useRef(racers)
  const tickersRef = useRef(tickers)
  const progressRef = useRef(replayProgress)

  useEffect(() => {
    racersRef.current = racers
    tickersRef.current = tickers
    progressRef.current = replayProgress
  }, [racers, tickers, replayProgress])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    let frame = 0
    let active = true
    const tween = { positions: new Map() }
    const popups = []
    const rankState = { lastRank: 0 }
    const draw = (time) => {
      if (!active) return
      drawScene(context, time, racersRef.current, tickersRef.current, progressRef.current, time / 45, tween, popups, rankState)
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      active = false
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className={`pixel-wall-street ${className}`}>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} role="img" aria-label="Pixel-art Wall Street race with six live competitors" />
    </div>
  )
}
