import { expect, test } from 'bun:test'
import { blow, capePoint, CU, CV, still, tailLean } from './Cat'

// Head: an ellipsoid of these radii. Swung through every nod and turn the animation allows by padding the radii.
const gap = (root: [number, number], base: number, head: [number, number], len = 1.08) => {
  let y = root[0], z = root[1], min = 9
  for (let i = 0; i < 18; i++) { const k = Math.hypot((y - head[0]) / 0.46, (z - head[1]) / 0.46); min = Math.min(min, (k - 1) * 0.46 - 0.058); const a = tailLean(i / 17, base); y += Math.cos(a) * len / 18; z += Math.sin(a) * len / 18 }
  return min
}
test('tails never touch the back of the head', () => {
  expect(gap([0.34, -0.19], -1.75, [1.27, 0.03])).toBeGreaterThan(0.08)
  expect(gap([0.14, -0.44], -1.5, [1.37, 0.15])).toBeGreaterThan(0.08)
})

// Ten minutes in, set off, run, hop and stop. Only the cloth's own movement is measured, not the cat's.
test('the cape flows without jumping when the cat changes speed', () => {
  const f = still(), dt = 1 / 60, all = () => Array.from({ length: CU * CV }, (_, n) => capePoint(n % CU, Math.floor(n / CU), f))
  for (let i = 0; i < 36000; i++) blow(f, dt, 0.12, 0)
  let was = all(), worst = 0
  for (let i = 0; i < 360; i++) {
    blow(f, dt, i < 60 ? 0.12 : i < 180 ? 1 : i < 200 ? 0.8 : i < 260 ? 1 : 0.12, 0)
    const now = all(); now.forEach((p, n) => { worst = Math.max(worst, Math.hypot(p[0] - was[n][0], p[1] - was[n][1], p[2] - was[n][2])) }); was = now
  }
  expect(worst * 60).toBeLessThan(0.75) // units a second; the cat is about 1.6 tall
})
