import { expect, test } from 'bun:test'
import { tailLean } from './Cat'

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
