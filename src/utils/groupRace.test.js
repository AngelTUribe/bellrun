import assert from 'node:assert/strict'
import test from 'node:test'
import { hasCompletedQuickRun, makeQuickTimeline, makeRunTimeline, positionAtQuickProgress } from './groupRace.js'
import { SESSION_MINUTES, STARTING_BALANCE } from './marketData.js'

test('quick replay timelines are bounded, ordered, and include both endpoints', () => {
  const history = Array.from({ length: SESSION_MINUTES }, (_, minute) => ({
    minute,
    portfolio: STARTING_BALANCE + minute * 10,
  }))
  const timeline = makeQuickTimeline(history)

  assert.equal(timeline.length, 50)
  assert.equal(timeline[0].progress, 0)
  assert.equal(timeline[timeline.length - 1].progress, 1)
  assert.ok(timeline.every((point, index) => (
    point.progress >= 0
    && point.progress <= 1
    && (index === 0 || point.progress >= timeline[index - 1].progress)
    && Number.isFinite(point.floor)
    && Number.isFinite(point.value)
    && Number.isFinite(point.pnlPct)
  )))
})

test('live run timelines preserve sampled progress and portfolio values', () => {
  const history = [
    { minute: 120, portfolio: STARTING_BALANCE },
    { minute: 240, portfolio: STARTING_BALANCE + 125 },
    { minute: SESSION_MINUTES - 1, portfolio: STARTING_BALANCE + 250 },
  ]
  const timeline = makeRunTimeline(history)

  assert.equal(timeline[0].progress, 120 / (SESSION_MINUTES - 1))
  assert.equal(timeline[1].value, STARTING_BALANCE + 125)
  assert.equal(timeline[timeline.length - 1].progress, 1)
  assert.ok(Math.abs(timeline[timeline.length - 1].pnlPct - 2.5) < 1e-10)
})

test('group positions interpolate timeline values at the requested replay progress', () => {
  const row = {
    timeline: [
      { progress: 1, floor: 20, pnlPct: 10 },
      { progress: 0, floor: 0, pnlPct: 0 },
    ],
  }

  assert.deepEqual(positionAtQuickProgress(row, 0.25), { floor: 5, pnlPct: 2.5 })
})

test('group positions fall back to final stats when no timeline is available', () => {
  assert.deepEqual(
    positionAtQuickProgress({ current_floor: 8, pnl_percent: 4 }, 0.5),
    { floor: 4, pnlPct: 2 },
  )
})

test('completed quick runs are identified by their final timeline progress', () => {
  assert.equal(hasCompletedQuickRun({ timeline: [{ progress: 1 }] }), true)
  assert.equal(hasCompletedQuickRun({ timeline: [{ progress: 0.9 }] }), false)
  assert.equal(hasCompletedQuickRun({ timeline: [] }), false)
})
