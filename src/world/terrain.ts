import type { ModuleId } from '../store'
import { MODULE_IDS } from '../store'

export const SHRINES: Record<ModuleId, { x: number; z: number; face: number }> = {
  english: { x: -36, z: 4, face: Math.PI / 2 },
  math: { x: 2, z: -38, face: 0 },
  reading: { x: 37, z: -12, face: -Math.PI / 2 + 0.3 },
  science: { x: 27, z: 29, face: -Math.PI * 0.75 },
  writing: { x: -21, z: 33, face: Math.PI * 0.8 },
}
export const FIRE = { x: 0, z: 0 }, TAILOR = { x: 7.5, z: 4.5 }, GATE = { x: -9, z: -11 }, FAIR = { x: 9, z: -9.5 }
export const BRIDGE = { x1: -69, x2: -49, z: 4, y: 2.3, half: 1.5 }
export const SPAWN: [number, number] = [2, 9]

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
export function noise(x: number, z: number) {
  const X = Math.floor(x), Z = Math.floor(z), u = smooth(0, 1, x - X), v = smooth(0, 1, z - Z)
  return (hash(X, Z) * (1 - u) + hash(X + 1, Z) * u) * (1 - v) + (hash(X, Z + 1) * (1 - u) + hash(X + 1, Z + 1) * u) * v
}

/** Small isles off the coast: [x, z, radius, height]. The first is reached by bridge, the rest by gliding. */
export const ISLES = [[-77, 4, 9, 2.3], [34, -62, 4.5, 3], [-28, -66, 4.5, 3], [66, 14, 4.5, 2.6]] as const
const flat = MODULE_IDS.map(id => ({ ...SHRINES[id], y: id === 'math' ? 12 : id === 'writing' ? 3.4 : 2.4, r: 7 }))

export function height(x: number, z: number) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x)
  const coast = 50 + Math.sin(a * 3 + 1) * 3 + Math.sin(a * 7) * 1.6 + noise(x * 0.12, z * 0.12) * 5
  let h = -3.2 + smooth(coast + 5, coast - 5, r) * 5.1
  if (r < coast) h += noise(x * 0.07 + 9, z * 0.07) * 1.9 * smooth(coast, coast - 14, r) - 0.3
  h += 10.5 * Math.exp(-((x - 2) ** 2 + (z + 38) ** 2) / 210) * smooth(coast + 2, coast - 6, r)
  for (const s of flat) { const k = smooth(s.r + 6, s.r, Math.hypot(x - s.x, z - s.z)); h += (s.y - h) * k }
  h += (1.9 - h) * smooth(15, 9, r)
  for (const [ix, iz, ir, iy] of ISLES) { const k = smooth(ir + 2.5, ir - 1.5, Math.hypot(x - ix, z - iz)); h += (iy - h) * k }
  // causeway up to the near end of the bridge
  if (x > -53 && x < -34) h += (BRIDGE.y - h) * smooth(4, 2.2, Math.abs(z - BRIDGE.z)) * smooth(-52.5, -50, x) * smooth(-34, -37, x)
  return h
}

export interface Block { x: number; z: number; r: number; top: number }
/** Stone pillars that need a double jump. */
export const PILLARS: Block[] = [[14, -6], [-16, 14], [12, 19], [-24, -16]].map(([x, z]) => ({ x, z, r: 1.3, top: height(x, z) + 3 }))

const rnd = (i: number, k: number) => hash(i * 3.7 + k, k * 9.1 - i)
export interface Tree { x: number; z: number; y: number; s: number; kind: 'round' | 'pine' | 'violet' }
export const TREES: Tree[] = []
for (let i = 0; TREES.length < 92 && i < 900; i++) {
  const x = (rnd(i, 1) - 0.5) * 100, z = (rnd(i, 2) - 0.5) * 100, y = height(x, z)
  if (y < 1.2 || y > 9 || Math.hypot(x, z) < 16) continue
  if (Object.values(SHRINES).some(s => Math.hypot(x - s.x, z - s.z) < 9.5) || PILLARS.some(p => Math.hypot(x - p.x, z - p.z) < 3.5)) continue
  // keep the walk from camp to each shrine open
  if (Object.values(SHRINES).some(s => { const L = Math.hypot(s.x, s.z), t = (x * s.x + z * s.z) / L; return t > 0 && t < L && Math.abs(x * s.z - z * s.x) / L < 3 })) continue
  if (TREES.some(t => Math.hypot(x - t.x, z - t.z) < 3.2)) continue
  const violet = Math.hypot(x - 37, z + 12) < 20
  TREES.push({ x, z, y, s: 0.8 + rnd(i, 3) * 0.7, kind: violet ? 'violet' : z < -14 ? 'pine' : 'round' })
}

export interface Fish { id: string; x: number; y: number; z: number; hidden?: boolean }
const on = (id: string, x: number, z: number, up = 1.1, hidden = false): Fish => ({ id, x, z, y: height(x, z) + up, hidden })
export const FISH: Fish[] = [
  on('a1', 6, 14), on('a2', -8, 6), on('a3', 18, 4), on('a4', -20, 2), on('a5', 1, -18), on('a6', 5, -27), on('a7', 26, -6),
  on('a8', 17, 26), on('a9', -10, 27), on('a10', -31, 18), on('a11', 40, 8), on('a12', -26, -28),
  ...PILLARS.map((p, i) => ({ id: 'p' + i, x: p.x, z: p.z, y: p.top + 1 })),
  on('h1', 31, -24, 1.1, true), on('h2', -4, 40, 1.1, true), on('h3', -40, -8, 1.1, true), on('h4', 12, -14, 1.1, true), on('h5', 38, 22, 1.1, true),
  on('i1', -76, 1), on('i2', -79, 7), on('i3', -74, 8), on('g1', 34, -62), on('g2', -28, -66), on('g3', 66, 14),
]
