import { SESSION_MINUTES, STARTING_BALANCE } from './marketData.js'

function numberOr(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

export function makeRunTimeline(history) {
  if (!Array.isArray(history) || !history.length) return []
  const count = Math.min(50, history.length)
  return Array.from({ length: count }, (_, index) => {
    const historyIndex = count === 1
      ? 0
      : Math.round((index / (count - 1)) * (history.length - 1))
    const entry = history[historyIndex]
    const value = entry.portfolio
    return {
      progress: Math.max(0, Math.min(1, entry.minute / (SESSION_MINUTES - 1))),
      floor: Math.round((value - STARTING_BALANCE) / 10),
      value,
      pnlPct: ((value / STARTING_BALANCE) - 1) * 100,
    }
  })
}

export function makeQuickTimeline(history) {
  return makeRunTimeline(history)
}

export function positionAtQuickProgress(row, progress) {
  const safeProgress = Math.max(0, Math.min(1, numberOr(progress)))
  const timeline = Array.isArray(row.timeline)
    ? row.timeline
      .filter((point) => Number.isFinite(Number(point.progress)))
      .map((point) => ({
        progress: Math.max(0, Math.min(1, numberOr(point.progress))),
        floor: numberOr(point.floor),
        pnlPct: numberOr(point.pnlPct),
      }))
      .sort((left, right) => left.progress - right.progress)
    : []

  if (!timeline.length) {
    return {
      floor: numberOr(row.current_floor) * safeProgress,
      pnlPct: numberOr(row.pnl_percent) * safeProgress,
    }
  }

  if (safeProgress <= timeline[0].progress) return timeline[0]
  if (timeline.length === 1) {
    return { floor: numberOr(row.current_floor), pnlPct: numberOr(row.pnl_percent) }
  }

  const last = timeline[timeline.length - 1]
  if (safeProgress >= last.progress) {
    return last.progress >= 1
      ? last
      : { floor: numberOr(row.current_floor), pnlPct: numberOr(row.pnl_percent) }
  }

  const rightIndex = timeline.findIndex((point) => point.progress >= safeProgress)
  const left = timeline[rightIndex - 1]
  const right = timeline[rightIndex]
  const span = right.progress - left.progress
  const amount = span > 0 ? (safeProgress - left.progress) / span : 0
  return {
    floor: left.floor + (right.floor - left.floor) * amount,
    pnlPct: left.pnlPct + (right.pnlPct - left.pnlPct) * amount,
  }
}

export function hasCompletedQuickRun(row) {
  if (!Array.isArray(row.timeline) || !row.timeline.length) return false
  return Number(row.timeline[row.timeline.length - 1]?.progress) >= 1
}
