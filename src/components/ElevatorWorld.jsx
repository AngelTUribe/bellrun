import { useEffect, useRef, useState } from 'react'
import PixelAvatar from './PixelAvatar.jsx'

const FLOOR_HEIGHT = 150
const OUTLINE = '#171521'

function floorFromValue(value) {
  return Math.round((value - 10000) / 10)
}

function floorLabel(floor) {
  return floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`
}

function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(Math.round(x1), Math.round(y1))
  ctx.lineTo(Math.round(x2), Math.round(y2))
  ctx.stroke()
}

function tierFor(floor) {
  if (floor <= -15) return 'sewer'
  if (floor < 0) return 'basement'
  if (floor === 0) return 'lobby'
  if (floor <= 25) return 'office'
  if (floor <= 60) return 'executive'
  return 'penthouse'
}

function tierColors(tier) {
  const palettes = {
    sewer: ['#201e2b', '#332b36', '#584135', '#b8a26b'],
    basement: ['#33333e', '#454550', '#625d58', '#8e8978'],
    lobby: ['#a49a87', '#d2c7ae', '#eee2c2', '#b99454'],
    office: ['#443840', '#745344', '#d2a16b', '#f4cc7d'],
    executive: ['#342633', '#593d35', '#967247', '#e4bc70'],
    penthouse: ['#71614c', '#d4ad57', '#ffe8a6', '#bde7ff'],
  }
  return palettes[tier]
}

function drawSkyline(ctx, width, height, floor, time) {
  const tier = tierFor(floor)
  const sky = tier === 'penthouse' ? '#66a7dc' : tier === 'lobby' ? '#34485c' : '#101526'
  rect(ctx, 0, 0, width, height, sky)
  if (tier === 'penthouse') {
    rect(ctx, 0, 0, width, height * .32, '#80b9e8')
    for (let index = 0; index < 5; index += 1) {
      const x = (index * 191 + Math.floor(time / 160)) % (width + 90) - 70
      rect(ctx, x, 72 + (index % 2) * 55, 45, 8, '#d6efff')
      rect(ctx, x + 12, 64 + (index % 2) * 55, 28, 8, '#d6efff')
      rect(ctx, x + 22, 57 + (index % 2) * 55, 17, 7, '#d6efff')
    }
  } else {
    for (let index = 0; index < 28; index += 1) {
      const x = index * width / 24
      const buildingHeight = 95 + (index * 47 % 190)
      const top = height - buildingHeight
      rect(ctx, x, top, 24 + index % 4 * 5, buildingHeight, index % 2 ? '#202a3e' : '#263249')
      rect(ctx, x + 5, top + 12, 3, 5, index % 3 ? '#d5a967' : '#8db7d0')
      rect(ctx, x + 13, top + 31, 3, 5, '#d5a967')
      rect(ctx, x + 5, top + 48, 3, 5, '#8db7d0')
    }
    if (tier === 'lobby') {
      rect(ctx, 0, height - 33, width, 33, '#66747b')
      rect(ctx, width * .12, height - 56, 12, 23, '#283747')
      rect(ctx, width * .72, height - 68, 13, 35, '#283747')
      line(ctx, 0, height - 31, width, height - 31, '#d5bb78', 2)
    }
    for (let index = 0; index < 22; index += 1) {
      const x = (index * 67 + Math.floor(time / 65)) % width
      rect(ctx, x, 28 + index % 3 * 29, 2, 2, '#c6d6ef')
    }
  }
}

function drawWindow(ctx, x, y, width, height, floor, time) {
  const tier = tierFor(floor)
  rect(ctx, x, y, width, height, '#171925')
  rect(ctx, x + 3, y + 3, width - 6, height - 6, tier === 'penthouse' ? '#79b1dc' : tier === 'lobby' ? '#445766' : '#243047')
  if (tier === 'penthouse') {
    rect(ctx, x + 6, y + 7, width - 12, 3, '#d8efff')
    rect(ctx, x + 8, y + 18, width - 16, 3, '#d8efff')
  } else {
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const wx = x + 6 + col * Math.max(8, (width - 18) / 3)
        const wy = y + 6 + row * 14
        rect(ctx, wx, wy, 4, 6, (row + col + Math.floor(time / 800)) % 5 === 0 ? '#f8d987' : '#8fa0b0')
      }
    }
  }
  rect(ctx, x + width / 2 - 1, y + 3, 2, height - 6, '#95846d')
}

function drawDesk(ctx, x, y, scale, time) {
  rect(ctx, x, y, 67 * scale, 4 * scale, '#6c4938')
  rect(ctx, x + 5 * scale, y + 4 * scale, 4 * scale, 26 * scale, '#4d382f')
  rect(ctx, x + 54 * scale, y + 4 * scale, 4 * scale, 26 * scale, '#4d382f')
  rect(ctx, x + 16 * scale, y - 28 * scale, 34 * scale, 23 * scale, '#202438')
  rect(ctx, x + 19 * scale, y - 25 * scale, 28 * scale, 17 * scale, (Math.floor(time / 750) % 2) ? '#86c6d0' : '#88e0b0')
  rect(ctx, x + 19 * scale, y - 6 * scale, 28 * scale, 2 * scale, '#afa48d')
}

function drawPlant(ctx, x, y, scale) {
  rect(ctx, x + 5 * scale, y - 19 * scale, 4 * scale, 13 * scale, '#75ae72')
  rect(ctx, x, y - 15 * scale, 7 * scale, 4 * scale, '#75ae72')
  rect(ctx, x + 8 * scale, y - 20 * scale, 8 * scale, 5 * scale, '#87c078')
  rect(ctx, x + 3 * scale, y - 6 * scale, 13 * scale, 8 * scale, '#9a6748')
  rect(ctx, x + 2 * scale, y - 7 * scale, 15 * scale, 2 * scale, '#c48c58')
}

function drawWeb(ctx, x, y, size) {
  const color = '#a59b8c'
  line(ctx, x, y, x + size, y + size, color)
  line(ctx, x + size, y, x, y + size, color)
  line(ctx, x + size / 2, y, x + size / 2, y + size, color)
  line(ctx, x, y + size / 2, x + size, y + size / 2, color)
  line(ctx, x + size * .25, y + size * .25, x + size * .75, y + size * .25, color)
  line(ctx, x + size * .25, y + size * .75, x + size * .75, y + size * .75, color)
}

function drawFloor(ctx, floor, y, width, floorHeight, time, centerX, shaftWidth) {
  const tier = tierFor(floor)
  const [wall, trim, accent, light] = tierColors(tier)
  const buildingLeft = width * .115
  const buildingRight = width * .885
  const leftEnd = centerX - shaftWidth / 2
  const rightStart = centerX + shaftWidth / 2
  rect(ctx, buildingLeft, y, leftEnd - buildingLeft, floorHeight, wall)
  rect(ctx, rightStart, y, buildingRight - rightStart, floorHeight, wall)
  rect(ctx, buildingLeft, y + floorHeight - 8, buildingRight - buildingLeft, 8, trim)
  rect(ctx, buildingLeft, y, buildingRight - buildingLeft, 4, trim)
  line(ctx, buildingLeft, y, buildingLeft, y + floorHeight, OUTLINE, 3)
  line(ctx, buildingRight, y, buildingRight, y + floorHeight, OUTLINE, 3)

  if (tier === 'sewer') {
    rect(ctx, buildingLeft, y + 14, leftEnd - buildingLeft, 3, '#4e4b54')
    rect(ctx, rightStart, y + 14, buildingRight - rightStart, 3, '#4e4b54')
    for (let offset = 0; offset < 4; offset += 1) {
      const pipeX = buildingLeft + 17 + offset * 31
      rect(ctx, pipeX, y + 20, 7, floorHeight - 32, '#554b48')
      rect(ctx, pipeX - 2, y + 24, 11, 4, '#8e7259')
      rect(ctx, pipeX + 4, y + 62 + offset % 2 * 18, 3, 5, '#7bb18c')
    }
    line(ctx, buildingLeft + 16, y + 117, buildingLeft + 54, y + 90, '#6b5b59', 2)
    line(ctx, rightStart + 20, y + 73, rightStart + 60, y + 103, '#6b5b59', 2)
    rect(ctx, rightStart + 48, y + 120, 22, 13, '#55413d')
    rect(ctx, rightStart + 54, y + 116, 10, 5, '#786356')
    rect(ctx, buildingLeft + 78, y + 54, 7, 5, '#9da182')
    rect(ctx, buildingLeft + 84, y + 52, 4, 3, '#e3d8b8')
    rect(ctx, rightStart + 91, y + 28, 12, 5, '#bb4c58')
    rect(ctx, rightStart + 94, y + 25, 6, 4, floor % 2 ? '#d8f48a' : '#ff6470')
    for (let index = 0; index < 9; index += 1) rect(ctx, buildingLeft + 6 + index * 8, y + 44 + (index % 3) * 10, 1, 17, '#988f78')
    rect(ctx, buildingLeft + 61, y + 123, 18, 8, '#32323a')
    rect(ctx, buildingLeft + 65, y + 118, 10, 5, '#45434a')
    rect(ctx, buildingLeft + 69, y + 113, 3, 5, '#777b76')
    drawWeb(ctx, buildingLeft + 3, y + 3, 22)
    drawWeb(ctx, rightStart + 70, y + 5, 20)
    const steamY = y + 68 + Math.floor(time / 180) % 12
    rect(ctx, rightStart + 57, steamY, 8, 3, '#9897a0')
    rect(ctx, rightStart + 62, steamY - 4, 7, 3, '#777b87')
  } else if (tier === 'basement') {
    rect(ctx, buildingLeft, y + 20, leftEnd - buildingLeft, 3, '#595760')
    for (let index = 0; index < 3; index += 1) {
      const bx = buildingLeft + 12 + index * 48
      rect(ctx, bx, y + 86, 34, 31, '#775a43')
      rect(ctx, bx + 4, y + 92, 26, 2, '#aa8157')
      rect(ctx, bx + 7, y + 100, 18, 2, '#aa8157')
    }
    rect(ctx, rightStart + 18, y + 34, 65, 33, '#514f4d')
    rect(ctx, rightStart + 26, y + 26, 49, 9, '#999184')
    rect(ctx, rightStart + 30, y + 60, 42, 4, '#77716a')
    for (let index = 0; index < 4; index += 1) line(ctx, rightStart + index * 23, y + 7, rightStart + 15 + index * 23, y + 25, '#aaa39a')
    rect(ctx, rightStart + 48, y + 13, 4, 2, light)
    drawWeb(ctx, buildingLeft + 3, y + 4, 25)
  } else if (tier === 'lobby') {
    for (let index = 0; index < 3; index += 1) {
      const x = buildingLeft + 17 + index * 61
      rect(ctx, x, y + 13, 15, floorHeight - 25, '#d8ceb6')
      rect(ctx, x - 3, y + 11, 21, 5, accent)
      rect(ctx, x - 3, y + floorHeight - 17, 21, 5, accent)
    }
    rect(ctx, buildingRight - 97, y + 38, 73, 82, '#73543d')
    rect(ctx, buildingRight - 92, y + 43, 62, 70, '#9f7952')
    line(ctx, buildingRight - 61, y + 43, buildingRight - 61, y + 113, '#e2c47d', 2)
    rect(ctx, buildingLeft + 22, y + 39, 38, 54, '#4e6470')
    rect(ctx, buildingLeft + 29, y + 39, 3, 54, '#d4b568')
    rect(ctx, buildingLeft + 49, y + 39, 3, 54, '#d4b568')
    rect(ctx, buildingLeft + 19, y + 36, 44, 4, '#edd28e')
  } else if (tier === 'office') {
    drawWindow(ctx, buildingLeft + 12, y + 20, 75, 66, floor, time)
    drawDesk(ctx, buildingLeft + 16, y + 126, .78, time)
    drawPlant(ctx, leftEnd - 24, y + 130, .72)
    drawWindow(ctx, rightStart + 13, y + 19, 77, 65, floor, time)
    drawDesk(ctx, rightStart + 20, y + 126, .76, time + 260)
    drawPlant(ctx, buildingRight - 29, y + 130, .75)
    rect(ctx, buildingLeft + 8, y + 6, 52, 4, '#a35f44')
    rect(ctx, rightStart + 9, y + 6, 52, 4, '#a35f44')
  } else if (tier === 'executive') {
    drawWindow(ctx, buildingLeft + 13, y + 17, 74, 81, floor, time)
    rect(ctx, buildingLeft + 23, y + 111, 58, 22, '#63433e')
    rect(ctx, buildingLeft + 18, y + 105, 68, 9, '#80584b')
    rect(ctx, buildingLeft + 19, y + 131, 7, 6, '#302631')
    rect(ctx, buildingLeft + 77, y + 131, 7, 6, '#302631')
    rect(ctx, rightStart + 16, y + 107, 60, 28, '#694a42')
    rect(ctx, rightStart + 10, y + 101, 72, 10, '#8b6551')
    rect(ctx, rightStart + 26, y + 71, 5, 28, '#dabd7e')
    rect(ctx, rightStart + 21, y + 66, 15, 7, '#ffdc88')
    rect(ctx, rightStart + 88, y + 15, 3, 99, '#c5a666')
    rect(ctx, rightStart + 98, y + 15, 3, 99, '#c5a666')
    rect(ctx, rightStart + 29, y + 12, 3, 19, '#d7bd7b')
    rect(ctx, rightStart + 20, y + 29, 21, 3, '#e8d294')
    rect(ctx, rightStart + 24, y + 32, 3, 6, '#fff0bd')
    rect(ctx, rightStart + 31, y + 32, 3, 6, '#fff0bd')
    rect(ctx, rightStart + 38, y + 32, 3, 6, '#fff0bd')
  } else {
    drawWindow(ctx, buildingLeft + 12, y + 15, 83, 87, floor, time)
    rect(ctx, buildingLeft + 7, y + 8, 92, 5, '#f2d579')
    rect(ctx, rightStart + 15, y + 17, 76, 80, '#e5c46e')
    rect(ctx, rightStart + 19, y + 22, 68, 3, '#fff0b0')
    rect(ctx, rightStart + 21, y + 104, 63, 24, '#8b5544')
    rect(ctx, rightStart + 18, y + 98, 68, 9, '#d9ae64')
    rect(ctx, rightStart + 18, y + 131, 72, 3, '#f1da95')
    rect(ctx, rightStart + 19, y + 134, 3, 8, '#e3ca83')
    rect(ctx, rightStart + 85, y + 134, 3, 8, '#e3ca83')
    rect(ctx, buildingLeft + 99, y + 116, 5, 13, '#d5bd79')
    rect(ctx, buildingLeft + 98, y + 112, 7, 4, '#a78d5a')
    rect(ctx, buildingLeft + 100, y + 108, 3, 4, '#d5bd79')
    for (let index = 0; index < 6; index += 1) {
      const x = (index * 43 + Math.floor(time / 45)) % width
      rect(ctx, x, y + 31 + index % 2 * 18, 3, 3, index % 2 ? '#fff1a8' : '#ffdf74')
    }
  }
  rect(ctx, buildingLeft + 5, y + 6, 31, 13, '#121521')
  ctx.fillStyle = tier === 'sewer' ? '#ff737b' : tier === 'penthouse' ? '#fff0a8' : '#d8c99a'
  ctx.font = "9px 'VT323', monospace"
  ctx.textAlign = 'left'
  ctx.fillText(floor < 0 ? `B${Math.abs(floor)}` : `FL ${floor}`, buildingLeft + 9, y + 16)
}

function drawElevator(ctx, width, height, time, movement) {
  const centerX = width / 2
  const centerY = height / 2
  const shaftWidth = Math.min(290, Math.max(208, width * .26))
  const cabWidth = shaftWidth * .72
  const cabHeight = Math.min(210, height * .29)
  const cabX = centerX - cabWidth / 2
  const cabY = centerY - cabHeight / 2 + (movement ? Math.sin(time / 110) * 2 : 0)
  rect(ctx, centerX - shaftWidth / 2, 0, shaftWidth, height, '#10111c')
  rect(ctx, centerX - shaftWidth / 2 + 8, 0, shaftWidth - 16, height, '#20202b')
  for (let cable = -1; cable <= 1; cable += 1) {
    const cableX = centerX + cable * shaftWidth * .31
    line(ctx, cableX, 0, cableX, height, '#796346', 2)
    line(ctx, cableX + 4, 0, cableX + 4, height, '#d9b96c', 1)
  }
  line(ctx, centerX - shaftWidth / 2 + 6, 0, centerX - shaftWidth / 2 + 6, height, '#c69e54', 2)
  line(ctx, centerX + shaftWidth / 2 - 6, 0, centerX + shaftWidth / 2 - 6, height, '#c69e54', 2)
  rect(ctx, cabX - 7, cabY - 5, cabWidth + 14, cabHeight + 10, OUTLINE)
  rect(ctx, cabX - 4, cabY - 3, cabWidth + 8, cabHeight + 6, '#9c7744')
  rect(ctx, cabX, cabY, cabWidth, cabHeight, '#c7a969')
  rect(ctx, cabX + 5, cabY + 5, cabWidth - 10, cabHeight - 10, '#33424b')
  rect(ctx, cabX + 10, cabY + 10, cabWidth - 20, cabHeight - 20, '#61747a')
  rect(ctx, cabX + 14, cabY + 14, cabWidth - 28, cabHeight - 28, '#53676c')
  rect(ctx, cabX + 8, cabY + cabHeight - 18, cabWidth - 16, 10, '#bda265')
  rect(ctx, cabX + cabWidth / 2 - 2, cabY + 6, 4, cabHeight - 12, '#a58147')
  rect(ctx, cabX + 6, cabY + 7, 3, cabHeight - 14, '#e6cb81')
  rect(ctx, cabX + cabWidth - 9, cabY + 7, 3, cabHeight - 14, '#e6cb81')
  line(ctx, cabX + 8, cabY + 6, cabX + cabWidth - 8, cabY + 6, '#fff0b5', 2)
  rect(ctx, centerX - 35, cabY - 12, 70, 7, '#161522')
  rect(ctx, centerX - 32, cabY - 10, 64, 3, movement ? '#54e68f' : '#6ff0b2')
}

function drawBuilding(ctx, width, height, cameraFloor, time, movementDirection) {
  const currentTier = tierFor(Math.round(cameraFloor))
  drawSkyline(ctx, width, height, Math.round(cameraFloor), time)
  const centerX = width / 2
  const shaftWidth = Math.min(290, Math.max(208, width * .26))
  rect(ctx, width * .06, 0, width * .88, height, '#272635')
  for (let offset = -5; offset <= 5; offset += 1) {
    const floor = Math.round(cameraFloor) + offset
    const y = height / 2 + (floor - cameraFloor) * FLOOR_HEIGHT - FLOOR_HEIGHT / 2
    if (y < height && y + FLOOR_HEIGHT > 0) drawFloor(ctx, floor, y, width, FLOOR_HEIGHT, time, centerX, shaftWidth)
  }
  drawElevator(ctx, width, height, time, movementDirection !== 0)
  if (currentTier === 'sewer') {
    for (let index = 0; index < 8; index += 1) {
      rect(ctx, width * .1 + index * width * .1, height * .17 + index % 3 * 19, 3, 17, '#514a4d')
      rect(ctx, width * .1 + index * width * .1, height * .17 + index % 3 * 19 + 17, 1, 4, '#76a979')
    }
  }
}

export default function ElevatorWorld({ portfolioValue = 10000, player, players = [] }) {
  const canvasRef = useRef(null)
  const inputRef = useRef({ portfolioValue, player, players })
  const cameraRef = useRef(0)
  const [displayFloor, setDisplayFloor] = useState(0)
  const [moving, setMoving] = useState(false)
  const [direction, setDirection] = useState(0)

  useEffect(() => {
    inputRef.current = { portfolioValue, player, players }
  }, [portfolioValue, player, players])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    let active = true
    let frame = 0
    let width = window.innerWidth
    let height = window.innerHeight
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.imageSmoothingEnabled = false
    }
    resize()
    window.addEventListener('resize', resize)
    const draw = (time) => {
      if (!active) return
      const targetFloor = floorFromValue(inputRef.current.portfolioValue)
      const currentFloor = cameraRef.current
      const difference = targetFloor - currentFloor
      const nextFloor = Math.abs(difference) < .004 ? targetFloor : currentFloor + difference * .055
      cameraRef.current = nextFloor
      const movingNow = Math.abs(targetFloor - nextFloor) > .04
      const directionNow = Math.sign(difference)
      setMoving((previous) => previous === movingNow ? previous : movingNow)
      setDirection((previous) => previous === directionNow ? previous : directionNow)
      const shownFloor = Math.round(nextFloor)
      setDisplayFloor((previous) => previous === shownFloor ? previous : shownFloor)
      context.clearRect(0, 0, width, height)
      context.imageSmoothingEnabled = false
      drawBuilding(context, width, height, nextFloor, time, directionNow)
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      active = false
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  const floor = displayFloor
  const others = players.filter((entry) => entry.id !== player?.id).map((entry) => ({
    ...entry,
    floor: Math.round((entry.currentReturn || 0) * 10),
  }))

  return (
    <div className={`elevator-world${moving ? ` elevator-moving ${direction > 0 ? 'moving-up' : 'moving-down'}` : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className="elevator-canvas" />
      <div className="elevator-floor-readout">
        <span>{floorLabel(displayFloor)}</span>
        <i className={direction > 0 ? 'arrow-up' : direction < 0 ? 'arrow-down' : ''}>{direction > 0 ? '▲' : direction < 0 ? '▼' : '◆'}</i>
      </div>
      {player && <div className="elevator-avatar">
        <PixelAvatar avatarConfig={player.avatarConfig} size={118} />
        {moving && direction > 0 && <span className="elevator-sparkle sparkle-one">✦</span>}
        {moving && direction > 0 && <span className="elevator-sparkle sparkle-two">✧</span>}
        {moving && direction < 0 && <span className="elevator-sweat">💧</span>}
      </div>}
      {others.map((entry) => {
        const markerY = window.innerHeight / 2 - (entry.floor - floor) * FLOOR_HEIGHT
        if (markerY < 70 || markerY > window.innerHeight - 70) return null
        return <div key={entry.id} className="elevator-player-marker" style={{ top: `${markerY}px` }}>
          <PixelAvatar avatarConfig={entry.avatarConfig} size={34} />
          <span>{entry.name} · {floorLabel(entry.floor)}</span>
        </div>
      })}
      <span className="elevator-world-status">{player ? `${player.name} · FLOOR ${floorLabel(floor)}` : 'WALLY · GROUND LOBBY'}</span>
    </div>
  )
}
