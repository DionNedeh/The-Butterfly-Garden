import type { FlightPatternId } from '../types'
import { DEFAULT_FLIGHT_PATTERN_ID } from './flightPatterns'

/**
 * One sine term of a flight path.
 *
 * Frequencies are whole numbers on purpose. A sum of sines whose periods all
 * divide the loop is closed by construction -- position and velocity at t=1
 * are exactly those at t=0 -- so a path can never seam or jump when it wraps.
 * Hand-listed waypoints have to be checked for that; these cannot fail it.
 */
interface Harmonic {
  freq: number
  ampX: number
  ampY: number
  phaseX: number
  phaseY: number
}

/** A slow window: the sprite covers less ground per unit time around `at`. */
interface Hover {
  at: number
  width: number
  weight: number
}

interface PatternMotion {
  /** Where the loop sits in the usable region, 0..1 with y increasing down. */
  center: { x: number; y: number }
  harmonics: Harmonic[]
  baseDurationMs: number
  hovers: Hover[]
}

const TAU = Math.PI * 2

/**
 * Motion for every flight pattern, in normalised space.
 *
 * This is the single source of truth for what a pattern looks like: the garden,
 * the shop preview and the pattern gallery all read it, so a preview cannot
 * drift away from the behaviour it is advertising.
 */
export const FLIGHT_PATTERN_MOTION: Record<FlightPatternId, PatternMotion> = {
  'gentle-drift': {
    center: { x: 0.5, y: 0.48 },
    harmonics: [
      { freq: 1, ampX: 0.34, ampY: 0.17, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 2, ampX: 0.05, ampY: 0.06, phaseX: 1.1, phaseY: 0.4 },
    ],
    baseDurationMs: 19_000,
    hovers: [{ at: 0.24, width: 0.1, weight: 1.8 }, { at: 0.74, width: 0.1, weight: 1.6 }],
  },
  'petal-hop': {
    center: { x: 0.5, y: 0.62 },
    harmonics: [
      { freq: 1, ampX: 0.33, ampY: 0.04, phaseX: 0, phaseY: 0 },
      { freq: 4, ampX: 0.03, ampY: 0.15, phaseX: 0.6, phaseY: Math.PI / 2 },
    ],
    baseDurationMs: 15_000,
    hovers: [
      { at: 0.12, width: 0.07, weight: 2.4 },
      { at: 0.37, width: 0.07, weight: 2.4 },
      { at: 0.62, width: 0.07, weight: 2.4 },
      { at: 0.87, width: 0.07, weight: 2.4 },
    ],
  },
  'figure-eight': {
    center: { x: 0.5, y: 0.5 },
    harmonics: [
      { freq: 1, ampX: 0.35, ampY: 0, phaseX: 0, phaseY: 0 },
      { freq: 2, ampX: 0, ampY: 0.21, phaseX: 0, phaseY: 0 },
    ],
    baseDurationMs: 18_000,
    hovers: [{ at: 0.5, width: 0.09, weight: 1.7 }, { at: 1, width: 0.09, weight: 1.7 }],
  },
  'sunbeam-swoop': {
    center: { x: 0.5, y: 0.5 },
    harmonics: [
      { freq: 1, ampX: 0.36, ampY: 0.26, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 3, ampX: 0.02, ampY: 0.05, phaseX: 0.9, phaseY: 1.4 },
    ],
    baseDurationMs: 16_500,
    hovers: [{ at: 0.5, width: 0.13, weight: 2.6 }],
  },
  'spiral-rise': {
    center: { x: 0.5, y: 0.5 },
    harmonics: [
      { freq: 1, ampX: 0.3, ampY: 0.3, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 2, ampX: 0.12, ampY: 0.09, phaseX: Math.PI / 2, phaseY: 0 },
    ],
    baseDurationMs: 20_000,
    hovers: [{ at: 0.78, width: 0.12, weight: 2.1 }],
  },
  'garden-waltz': {
    center: { x: 0.5, y: 0.5 },
    harmonics: [
      { freq: 1, ampX: 0.36, ampY: 0.12, phaseX: 0, phaseY: 0 },
      { freq: 3, ampX: 0.07, ampY: 0.17, phaseX: 0.3, phaseY: Math.PI / 2 },
    ],
    baseDurationMs: 21_000,
    hovers: [
      { at: 0.18, width: 0.08, weight: 2 },
      { at: 0.5, width: 0.08, weight: 2 },
      { at: 0.82, width: 0.08, weight: 2 },
    ],
  },
  'clover-meander': {
    center: { x: 0.5, y: 0.68 },
    harmonics: [
      { freq: 1, ampX: 0.3, ampY: 0.07, phaseX: 0, phaseY: 1.1 },
      { freq: 2, ampX: 0.11, ampY: 0.1, phaseX: 2.2, phaseY: 0.3 },
      { freq: 3, ampX: 0.05, ampY: 0.05, phaseX: 0.7, phaseY: 2.6 },
    ],
    baseDurationMs: 22_000,
    // Deliberately uneven: the wandering reads as aimless rather than metronomic.
    hovers: [
      { at: 0.16, width: 0.06, weight: 2.7 },
      { at: 0.44, width: 0.11, weight: 1.5 },
      { at: 0.79, width: 0.05, weight: 3 },
    ],
  },
  'breeze-glide': {
    center: { x: 0.5, y: 0.44 },
    harmonics: [
      { freq: 1, ampX: 0.4, ampY: 0.09, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 2, ampX: 0.03, ampY: 0.03, phaseX: 1.6, phaseY: 0.8 },
    ],
    baseDurationMs: 24_000,
    hovers: [{ at: 0.5, width: 0.16, weight: 1.4 }],
  },
  'blossom-bounce': {
    center: { x: 0.5, y: 0.66 },
    harmonics: [
      { freq: 1, ampX: 0.31, ampY: 0.03, phaseX: 0, phaseY: 0 },
      { freq: 3, ampX: 0.04, ampY: 0.19, phaseX: 0.4, phaseY: Math.PI / 2 },
    ],
    baseDurationMs: 14_500,
    hovers: [
      { at: 0.17, width: 0.08, weight: 2.8 },
      { at: 0.5, width: 0.08, weight: 2.8 },
      { at: 0.83, width: 0.08, weight: 2.8 },
    ],
  },
  'ribbon-loop': {
    center: { x: 0.5, y: 0.5 },
    harmonics: [
      { freq: 1, ampX: 0.37, ampY: 0.14, phaseX: 0, phaseY: 0.5 },
      { freq: 2, ampX: 0.06, ampY: 0.2, phaseX: 1.9, phaseY: 0 },
      // The third term is what walks the crossing point around the loop.
      { freq: 3, ampX: 0.08, ampY: 0.04, phaseX: 0.2, phaseY: 1.3 },
    ],
    baseDurationMs: 20_500,
    hovers: [{ at: 0.33, width: 0.1, weight: 1.6 }, { at: 0.83, width: 0.1, weight: 1.6 }],
  },
  'moonbeam-float': {
    center: { x: 0.5, y: 0.42 },
    harmonics: [
      { freq: 1, ampX: 0.17, ampY: 0.28, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 2, ampX: 0.05, ampY: 0.07, phaseX: 2.4, phaseY: 1.2 },
    ],
    baseDurationMs: 26_000,
    hovers: [{ at: 0.25, width: 0.18, weight: 3.2 }],
  },
  'canopy-dance': {
    center: { x: 0.5, y: 0.4 },
    harmonics: [
      { freq: 1, ampX: 0.38, ampY: 0.22, phaseX: 0, phaseY: Math.PI / 2 },
      { freq: 2, ampX: 0.05, ampY: 0.13, phaseX: 1.2, phaseY: 0 },
    ],
    baseDurationMs: 23_000,
    hovers: [{ at: 0.62, width: 0.12, weight: 2.3 }],
  },
}

export interface FlightSceneBounds {
  width: number
  height: number
}

export interface FlightSpriteSize {
  width: number
  height: number
}

export interface FlightMotionInput {
  /** Seeds every per-creature choice: size, pace, and the shape and heading
   *  of the loop. Never the visible index: reordering companions must not
   *  change how any of them fly, only where in the sky they do it. */
  creatureId: string
  patternId: FlightPatternId
  bounds: FlightSceneBounds
  sprite: FlightSpriteSize
  /** This butterfly's place among those aloft: it picks the patch of sky its
   *  loop sits in, where in the loop it starts, and its rest slot. */
  densityIndex?: number
  /** How many butterflies are aloft together. With more of them each loop is
   *  narrower and has a lane of its own across the sky band, so a full garden
   *  spreads out instead of crowding the middle. One flies the whole pattern. */
  aloft?: number
  /** Extra clearance for an aura, so decoration stays inside the scene too. */
  auraMargin?: number
  /** Pixels to keep clear at the top for the title and controls. */
  safeTop?: number
  reducedMotion?: boolean
  /** Calm motion (lib/motion): a smaller, slower loop with softer banking. */
  calm?: boolean
  /** Number of emitted keyframes. Enough to read as smooth, few enough to
   *  hand to the animation API without cost. */
  samples?: number
}

export interface FlightKeyframe {
  /** 0..1 through the loop. Non-uniform: hovers take more time per distance. */
  offset: number
  x: number
  y: number
  /** Discrete. Facing is never interpolated -- crossing zero would flatten
   *  the sprite mid-turn, which is what the old scaleX keyframes did. */
  facing: 1 | -1
  /** Degrees, small and bounded. */
  bank: number
}

export interface FlightTrack {
  patternId: FlightPatternId
  keyframes: FlightKeyframe[]
  durationMs: number
  /** Negative, so companions are already spread through their loops. */
  delayMs: number
  scale: number
  /** Where this creature rests when motion is switched off. */
  staticPose: { x: number; y: number; facing: 1 | -1 }
}

const DEFAULT_SAMPLES = 24
const MAX_BANK_DEGREES = 7
/** Calm motion keeps this share of a pattern's reach about its centre... */
const CALM_REACH = 0.7
/** ...takes this much longer over each loop... */
const CALM_PACE = 1.6
/** ...and banks this much as steeply. */
const CALM_BANK = 0.5
/** Below this horizontal movement the previous facing is kept, so a sprite
 *  hovering near a turn does not flicker between headings. */
const FACING_HYSTERESIS = 0.004
/** Lanes are stacked at most this many rows deep in the sky band. */
const MAX_LANE_ROWS = 3
/** A loop in a lane is never narrower than this many sprites, or the
 *  butterfly would seem to hover in place rather than fly. */
const MIN_LOOP_SPRITES = 1.2
/** The golden ratio's fraction: stepping by it hands out lanes so that any
 *  first few butterflies (the guide, the companion, calm motion's flyers)
 *  are already spread across the band. */
const GOLDEN_STEP = 0.6180339887498949
/** Starting phases drift across the band by this share of a loop, so the
 *  garden opens as a gentle wave, neither in lockstep nor bunched. */
const PHASE_WAVE = 0.25
/** And each butterfly's own draw nudges its start by up to this much. */
const PHASE_JITTER = 0.02

function stableHash(input: string): number {
  let hash = 2166136261
  for (const char of input) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Deterministic 0..1 draws from one seed. */
function seededDraws(seed: number, count: number): number[] {
  const draws: number[] = []
  let state = seed || 1
  for (let index = 0; index < count; index += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    draws.push(state / 4294967296)
  }
  return draws
}

function motionFor(patternId: FlightPatternId): PatternMotion {
  return (
    FLIGHT_PATTERN_MOTION[patternId] ??
    FLIGHT_PATTERN_MOTION[DEFAULT_FLIGHT_PATTERN_ID]
  )
}

/** Normalised position at t, in the pattern's own 0..1 space. */
function sampleAt(motion: PatternMotion, t: number, phaseShift: number) {
  let x = motion.center.x
  let y = motion.center.y
  for (const harmonic of motion.harmonics) {
    const angle = TAU * harmonic.freq * t + phaseShift * harmonic.freq
    x += harmonic.ampX * Math.sin(angle + harmonic.phaseX)
    y += harmonic.ampY * Math.sin(angle + harmonic.phaseY)
  }
  return { x, y }
}

/**
 * Shrink a path about its centre until it fits 0..1 on both axes.
 *
 * Amplitudes are authored for a roomy scene; a narrow one would otherwise push
 * part of the loop outside the region and the sprite would clip the edge.
 * Scaling about the centre keeps each pattern's vertical character -- a low
 * meander stays low -- where refitting to the full box would flatten them all
 * into the same shape.
 */
function fitFactor(points: Array<{ x: number; y: number }>, center: { x: number; y: number }) {
  let factor = 1
  for (const point of points) {
    for (const [value, middle] of [
      [point.x, center.x],
      [point.y, center.y],
    ]) {
      const reach = value - middle
      if (reach > 0) {
        const room = 1 - middle
        if (reach > room) factor = Math.min(factor, room / reach)
      } else if (reach < 0) {
        if (-reach > middle) factor = Math.min(factor, middle / -reach)
      }
    }
  }
  return Math.max(0, factor)
}

/** Time offsets that linger inside each hover window. */
function hoverOffsets(motion: PatternMotion, samples: number): number[] {
  const weights: number[] = []
  for (let index = 0; index < samples; index += 1) {
    const t = (index + 0.5) / samples
    let weight = 1
    for (const hover of motion.hovers) {
      // Distance around the loop, so a window at 1 also covers 0.
      const raw = Math.abs(t - hover.at)
      const distance = Math.min(raw, 1 - raw)
      if (distance < hover.width) {
        const nearness = 1 - distance / hover.width
        weight += (hover.weight - 1) * nearness
      }
    }
    weights.push(weight)
  }
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const offsets: number[] = [0]
  let running = 0
  for (let index = 0; index < samples; index += 1) {
    running += weights[index]
    offsets.push(running / total)
  }
  // Guard the endpoint against accumulated floating point drift.
  offsets[offsets.length - 1] = 1
  return offsets
}

/** How far through the animation (0..1) a share `u` of the samples falls. */
function progressAt(offsets: number[], u: number): number {
  const samples = offsets.length - 1
  const position = u * samples
  const index = Math.min(samples - 1, Math.floor(position))
  return offsets[index] + (offsets[index + 1] - offsets[index]) * (position - index)
}

/**
 * Which of `count` lanes, left to right, the butterfly at `index` takes.
 *
 * Ranked by stepping round a circle by the golden ratio, so the lanes of
 * the first few are already far apart: in calm motion only the first four
 * fly, and they should not all be on the left.
 */
function laneSlot(index: number, count: number): number {
  const key = (other: number) => (0.5 + other * GOLDEN_STEP) % 1
  const mine = key(index)
  let slot = 0
  for (let other = 0; other < count; other += 1) {
    if (other !== index && key(other) < mine) slot += 1
  }
  return slot
}

/** The low and high ends of a loop's reach about its centre, on one axis. */
function extent(values: number[]) {
  return { low: Math.min(...values), high: Math.max(...values) }
}

/**
 * Where a loop sits, and how far it reaches, with `count` butterflies aloft.
 *
 * The sky band is shared out in lanes, one per butterfly, evenly across the
 * width and stacked in up to three rows by the band's shape. Lanes are taken
 * in turn across the width, so side-by-side neighbours are in different rows.
 * A loop is narrowed to about the width of its lane, though never so small
 * that the butterfly would seem to hover in place, and its centre is placed
 * so that the whole loop stays inside the band. Rows spread about the
 * pattern's own height, so a low meander stays mostly low. A garden with one
 * butterfly flies the pattern exactly as drawn.
 */
function laneFor(
  excursions: Array<{ x: number; y: number }>,
  center: { x: number; y: number },
  slot: number,
  count: number,
  room: { width: number; height: number; spriteWidth: number; spriteHeight: number },
) {
  if (count <= 1) return { x: center.x, y: center.y, reachX: 1, reachY: 1 }
  const rows = Math.max(
    1,
    Math.min(MAX_LANE_ROWS, Math.round(Math.sqrt((count * room.height) / room.width))),
  )
  const columns = Math.ceil(count / rows)
  const row = slot % rows
  const across = extent(excursions.map((point) => point.x))
  const down = extent(excursions.map((point) => point.y))
  const wide = Math.max(1e-6, across.high - across.low)
  const tall = Math.max(1e-6, down.high - down.low)
  const reachX = Math.min(
    1,
    Math.max(1 / columns, (MIN_LOOP_SPRITES * room.spriteWidth) / room.width) / wide,
  )
  const reachY = Math.min(1, Math.max(1 / rows, room.spriteHeight / room.height) / tall)
  // The centres a loop of that reach can take without leaving the band.
  const lowX = -across.low * reachX
  const highX = 1 - across.high * reachX
  const lowY = -down.low * reachY
  const highY = 1 - down.high * reachY
  const y = center.y + (rows === 1 ? 0 : (row / (rows - 1) - 0.5) * (highY - lowY))
  return {
    x: lowX + (highX - lowX) * (slot / (count - 1)),
    y: Math.min(highY, Math.max(lowY, y)),
    reachX,
    reachY,
  }
}

/**
 * A closed, bounded flight track for one creature.
 *
 * Pure and deterministic: the same inputs always produce the same track, which
 * is what lets a preview show exactly what the garden will do.
 */
export function generateFlightTrack(input: FlightMotionInput): FlightTrack {
  const {
    creatureId,
    patternId,
    bounds,
    sprite,
    densityIndex = 0,
    aloft = 1,
    auraMargin = 0,
    safeTop = 0,
    reducedMotion = false,
    calm = false,
    samples = DEFAULT_SAMPLES,
  } = input

  const motion = motionFor(patternId)
  const seed = stableHash(`${creatureId}:${patternId}`)
  const [drawScale, drawDuration, drawDelay, drawPhase, drawFacing] = seededDraws(seed, 5)

  const scale = Number((0.74 + drawScale * 0.22).toFixed(3))
  const halfWidth = (sprite.width * scale) / 2 + auraMargin
  const halfHeight = (sprite.height * scale) / 2 + auraMargin

  const left = halfWidth
  const right = bounds.width - halfWidth
  const top = safeTop + halfHeight
  const bottom = bounds.height - halfHeight
  const usableWidth = right - left
  const usableHeight = bottom - top

  // A container too small to hold the sprite has no room for a path. Resting at
  // the middle keeps every creature visible instead of animating off-scene.
  if (!(usableWidth > 0) || !(usableHeight > 0)) {
    const restX = bounds.width / 2
    const restY = Math.max(safeTop, bounds.height / 2)
    return {
      patternId,
      keyframes: [
        { offset: 0, x: restX, y: restY, facing: 1, bank: 0 },
        { offset: 1, x: restX, y: restY, facing: 1, bank: 0 },
      ],
      durationMs: motion.baseDurationMs,
      delayMs: 0,
      scale,
      staticPose: { x: restX, y: restY, facing: 1 },
    }
  }

  const phaseShift = drawPhase * TAU
  const raw: Array<{ x: number; y: number }> = []
  for (let index = 0; index < samples; index += 1) {
    raw.push(sampleAt(motion, index / samples, phaseShift))
  }

  const factor = fitFactor(raw, motion.center) * (calm ? CALM_REACH : 1)
  const maxBank = MAX_BANK_DEGREES * (calm ? CALM_BANK : 1)
  // The loop about its own centre, fitted to the band, then given its lane.
  const excursions = raw.map((point) => ({
    x: (point.x - motion.center.x) * factor,
    y: (point.y - motion.center.y) * factor,
  }))
  const count = Math.max(1, Number.isFinite(aloft) ? Math.floor(aloft) : 1, densityIndex + 1)
  const slot = laneSlot(densityIndex, count)
  const lane = laneFor(excursions, motion.center, slot, count, {
    width: usableWidth,
    height: usableHeight,
    spriteWidth: sprite.width * scale,
    spriteHeight: sprite.height * scale,
  })
  const scenePoints = excursions.map((point) => ({
    x: left + (lane.x + point.x * lane.reachX) * usableWidth,
    y: top + (lane.y + point.y * lane.reachY) * usableHeight,
  }))
  const offsets = hoverOffsets(motion, samples)

  const facingAt = (index: number) => {
    const point = scenePoints[index % samples]
    const next = scenePoints[(index + 1) % samples]
    return next.x - point.x
  }

  // Settle the heading before emitting anything.
  //
  // Facing carries over between keyframes so a sprite hovering near a turn
  // does not flicker, which means the value at any point depends on where the
  // walk started. Starting from a seed left the first and last keyframes
  // disagreeing on roughly one track in forty -- and since the last keyframe
  // is the first one again, that is a mirror flip and an inverted bank on
  // every lap. One warm-up pass reaches the steady state the loop settles
  // into, so the emitted walk begins where it will end.
  let facing: 1 | -1 = drawFacing < 0.5 ? 1 : -1
  for (let index = 0; index < samples; index += 1) {
    const dx = facingAt(index)
    if (Math.abs(dx) > FACING_HYSTERESIS * usableWidth) {
      facing = dx >= 0 ? 1 : -1
    }
  }

  const keyframes: FlightKeyframe[] = []
  for (let index = 0; index <= samples; index += 1) {
    // The final keyframe repeats the first, which is what closes the loop.
    const point = scenePoints[index % samples]
    const next = scenePoints[(index + 1) % samples]
    const dx = next.x - point.x
    const dy = next.y - point.y
    if (Math.abs(dx) > FACING_HYSTERESIS * usableWidth) {
      facing = dx >= 0 ? 1 : -1
    }
    const slope = Math.abs(dx) < 1e-6 ? 0 : dy / dx
    const bank = Math.max(-maxBank, Math.min(maxBank, slope * facing * maxBank))
    keyframes.push({
      offset: offsets[index],
      x: Number(point.x.toFixed(2)),
      y: Number(point.y.toFixed(2)),
      facing,
      bank: Number(bank.toFixed(2)),
    })
  }

  const durationMs = Math.round(
    motion.baseDurationMs * (0.88 + drawDuration * 0.28) * (calm ? CALM_PACE : 1),
  )
  // Where in its loop the butterfly is when the garden opens. Alone, it is
  // wherever its own draw put it. With others, the phase steps gently from
  // lane to lane, so neighbours start apart and drift further as their paces
  // differ; the keyframes begin at the creature's own phase, so the delay is
  // whatever reaches the chosen point from there.
  const startPhase = (slot / count) * PHASE_WAVE + drawDelay * PHASE_JITTER
  const intoLoop = (((startPhase - drawPhase) % 1) + 1) % 1
  const delayMs =
    0 -
    (count === 1
      ? Math.round(drawDelay * durationMs)
      : Math.round(progressAt(offsets, intoLoop) * durationMs) % durationMs)

  return {
    patternId,
    keyframes,
    durationMs,
    delayMs,
    scale,
    staticPose: reducedMotion
      ? restingPose(densityIndex, left, top, usableWidth, usableHeight, facing)
      : { x: keyframes[0].x, y: keyframes[0].y, facing: keyframes[0].facing },
  }
}

/**
 * Where a creature waits when decorative motion is off.
 *
 * Spread across a coarse grid rather than left wherever its loop happened to
 * start, so switching motion off does not pile several butterflies on one spot.
 */
function restingPose(
  densityIndex: number,
  left: number,
  top: number,
  usableWidth: number,
  usableHeight: number,
  facing: 1 | -1,
) {
  // Fill the twelve places out of order so the first few companions
  // spread across the sky. The usable bounds already include wing room.
  const slot = laneSlot(densityIndex % 12, 12)
  const x = left + ((slot % 4) / 3) * usableWidth
  const y = top + (Math.floor(slot / 4) / 2) * usableHeight
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), facing }
}
