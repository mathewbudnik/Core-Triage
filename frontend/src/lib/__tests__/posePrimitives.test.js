import { describe, it, expect } from 'vitest'
import { LM, angle3, elbowAngle3, shoulderAngle3, hipInsideFeet } from '../posePrimitives'

function frame(points) {
  const f = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }))
  for (const [i, p] of Object.entries(points)) f[i] = { visibility: 1, ...p }
  return f
}

describe('toe landmark indices', () => {
  it('exposes foot index landmarks', () => {
    expect(LM.LEFT_FOOT_INDEX).toBe(31)
    expect(LM.RIGHT_FOOT_INDEX).toBe(32)
  })
})

describe('angle3', () => {
  it('is 180 for collinear points', () => {
    expect(angle3({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 })).toBeCloseTo(180)
  })
  it('is 90 for an L shape, using z', () => {
    expect(angle3({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })).toBeCloseTo(90)
  })
  it('returns null for missing or collapsed input', () => {
    expect(angle3(null, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeNull()
    expect(angle3({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeNull()
  })
})

describe('elbowAngle3 / shoulderAngle3', () => {
  const world = frame({
    [LM.LEFT_SHOULDER]: { x: 0, y: 0, z: 0 },
    [LM.LEFT_ELBOW]: { x: 0, y: 1, z: 0 },
    [LM.LEFT_WRIST]: { x: 1, y: 1, z: 0 },
    [LM.LEFT_HIP]: { x: 0, y: -1, z: 0 },
  })
  it('returns null when world is null', () => {
    expect(elbowAngle3(null, 'left')).toBeNull()
    expect(shoulderAngle3(null, 'right')).toBeNull()
  })
  it('measures the elbow at the elbow', () => {
    expect(elbowAngle3(world, 'left')).toBeCloseTo(90)
  })
  it('measures the shoulder as elbow-shoulder-hip', () => {
    // elbow (0,1) - shoulder (0,0) - hip (0,-1): straight
    expect(shoulderAngle3(world, 'left')).toBeCloseTo(180)
  })
})

describe('right-side 3D angles', () => {
  const world = frame({
    [LM.LEFT_SHOULDER]: { x: 5, y: 5, z: 5 },
    [LM.LEFT_ELBOW]: { x: -5, y: 3, z: 1 },
    [LM.LEFT_WRIST]: { x: 7, y: -2, z: 4 },
    [LM.LEFT_HIP]: { x: 2, y: 9, z: -3 },
    [LM.RIGHT_SHOULDER]: { x: 0, y: 0, z: 0 },
    [LM.RIGHT_ELBOW]: { x: 0, y: 1, z: 0 },
    [LM.RIGHT_WRIST]: { x: 1, y: 1, z: 0 },
    [LM.RIGHT_HIP]: { x: 1, y: 0, z: 0 },
  })
  it('elbowAngle3 uses the right landmarks', () => {
    expect(elbowAngle3(world, 'right')).toBeCloseTo(90)
  })
  it('shoulderAngle3 uses the right landmarks', () => {
    // elbow (0,1,0) - shoulder (0,0,0) - hip (1,0,0)
    expect(shoulderAngle3(world, 'right')).toBeCloseTo(90)
  })
})

describe('hipInsideFeet', () => {
  const scale = { shoulderWidth: 0.2, torsoLength: 0.3 }
  const base = (hipX, rAnkleVis = 1) => frame({
    [LM.LEFT_ANKLE]: { x: 0.4, y: 0.9 },
    [LM.RIGHT_ANKLE]: { x: 0.6, y: 0.9, visibility: rAnkleVis },
    [LM.LEFT_HIP]: { x: hipX, y: 0.5 },
    [LM.RIGHT_HIP]: { x: hipX, y: 0.5 },
  })
  it('is true when centred', () => {
    expect(hipInsideFeet(base(0.5), scale)).toBe(true)
  })
  it('is false when outside by 0.2 x shoulderWidth', () => {
    expect(hipInsideFeet(base(0.6 + 0.2 * 0.2), scale)).toBe(false)
  })
  it('is null when an ankle is not visible', () => {
    expect(hipInsideFeet(base(0.5, 0.2), scale)).toBeNull()
  })
  it('is null when ankles span under 17% of shoulder width', () => {
    const f = base(0.5)
    f[LM.RIGHT_ANKLE].x = 0.41
    expect(hipInsideFeet(f, scale)).toBeNull()
  })
  it('is false when the hip is outside the left bound, hips at different x', () => {
    const f = base(0.5)
    f[LM.LEFT_HIP].x = 0.3
    f[LM.RIGHT_HIP].x = 0.38 // midpoint 0.34 < 0.4 + 0.026
    expect(hipInsideFeet(f, scale)).toBe(false)
  })
  it('is null when a hip is not visible', () => {
    const f = base(0.5)
    f[LM.LEFT_HIP].visibility = 0.2
    expect(hipInsideFeet(f, scale)).toBeNull()
  })
})
