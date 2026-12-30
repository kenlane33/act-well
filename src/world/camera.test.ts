import { expect, test } from 'bun:test'
import { CLEAR, stand, UP } from './camera'
import { height } from './terrain'

test('the camera never goes into the ground, however far back or tilted up', () => {
  for (let x = -44; x <= 44; x += 4) for (let z = -44; z <= 44; z += 4) for (let yaw = 0; yaw < 6.28; yaw += 0.4) for (const pitch of [UP, -0.2, 0.05, 0.6]) for (const d of [5, 9, 18]) {
    const y = Math.max(height(x, z), 0), c = stand({ x, y, z }, yaw, pitch, d)
    expect(c.y).toBeGreaterThanOrEqual(height(c.x, c.z) + CLEAR - 1e-6)
    for (let t = 0.2; t < 1; t += 0.1) expect(y + 1.5 + (c.y - y - 1.5) * t).toBeGreaterThan(height(x + (c.x - x) * t, z + (c.z - z) * t))
  }
})
