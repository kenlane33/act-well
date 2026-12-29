import * as THREE from 'three'
import type { V3 } from './toon'

/**
 * A small sculpting tool. Forms are described as soft blobs that melt into each other, turned into one
 * smooth mesh, and shaded with baked contact shadows. That is what makes the cats and guardians look
 * modelled instead of stacked from balls.
 */
export interface Blob {
  /** ball: radii r. cap: from p (radius r[0]) to b (radius r[1]). box: half sizes r, rounding e. */
  s?: 'ball' | 'cap' | 'box'
  p: V3; r: number[]; b?: V3; e?: number
  c: string
  /** How far it melts into what came before. */
  k?: number
  /** Turn, in radians, about its own centre. */
  t?: V3
  /** Squash along each axis about its own centre. */
  sq?: V3
  /** Mirror across x. */
  m?: boolean
  /** Take away instead of add. */
  cut?: boolean
  /** Colour only: tint whatever surface lies inside, fading over this distance. */
  paint?: number
}
interface Ready extends Blob { q: THREE.Quaternion | null; col: THREE.Color; k: number; ab: V3; len: number }

const v = new THREE.Vector3()
function dist(o: Ready, X: number, y: number, z: number) {
  let x = o.m ? Math.abs(X) : X
  x -= o.p[0]; y -= o.p[1]; z -= o.p[2]
  if (o.q) { v.set(x, y, z).applyQuaternion(o.q); x = v.x; y = v.y; z = v.z }
  let g = 1
  if (o.sq) { x /= o.sq[0]; y /= o.sq[1]; z /= o.sq[2]; g = Math.min(o.sq[0], o.sq[1], o.sq[2]) }
  if (o.s === 'cap') {
    const [a, b, c] = o.ab, h = Math.min(1, Math.max(0, (x * a + y * b + z * c) / o.len))
    return (Math.sqrt((x - a * h) ** 2 + (y - b * h) ** 2 + (z - c * h) ** 2) - (o.r[0] + (o.r[1] - o.r[0]) * h)) * g
  }
  if (o.s === 'box') {
    const e = o.e ?? 0.05, a = Math.abs(x) - o.r[0] + e, b = Math.abs(y) - o.r[1] + e, c = Math.abs(z) - o.r[2] + e
    return (Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2 + Math.max(c, 0) ** 2) + Math.min(Math.max(a, b, c), 0) - e) * g
  }
  const [a, b, c] = o.r, k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), k1 = Math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2)
  return (k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1) * g
}

const shapes = new Map<string, { pos: Float32Array; nor: Float32Array; idx: number[]; ao: Float32Array }>(), done = new Map<string, THREE.BufferGeometry>()
type Field = (x: number, y: number, z: number, some: Ready[]) => number
export type Bump = (x: number, y: number, z: number) => number

export function sculpt(shape: string, list: Blob[], cell = 0.03, bump?: Bump): THREE.BufferGeometry {
  const key = shape + list.map(o => o.c).join()
  const old = done.get(key); if (old) return old
  const all: Ready[] = list.map(o => ({ ...o, k: o.k ?? 0.05, q: o.t ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.t)).invert() : null, col: new THREE.Color(o.c),
    ab: o.b ? [o.b[0] - o.p[0], o.b[1] - o.p[1], o.b[2] - o.p[2]] : [0, 0, 0], len: o.b ? Math.max(1e-6, (o.b[0] - o.p[0]) ** 2 + (o.b[1] - o.p[1]) ** 2 + (o.b[2] - o.p[2]) ** 2) : 1 }))
  const solid = all.filter(o => !o.paint), tint = all.filter(o => o.paint)
  const field: Field = (x, y, z, some) => {
    let d = 1e3
    for (const o of some) {
      const e = dist(o, x, y, z), h = Math.max(o.k - Math.abs(o.cut ? d + e : d - e), 0) / o.k
      d = o.cut ? Math.max(d, -e) + h * h * o.k * 0.25 : Math.min(d, e) - h * h * o.k * 0.25
    }
    return bump ? d - bump(x, y, z) : d
  }
  let s = shapes.get(shape)
  if (!s) shapes.set(shape, s = mesh(solid, field, cell))
  const n = s.pos.length / 3, col = new Float32Array(n * 3), c = new THREE.Color(), dark = new THREE.Color('#5a3a6e')
  for (let i = 0; i < n; i++) {
    const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2]
    let W = 0, R = 0, G = 0, B = 0
    for (const o of solid) { const d = dist(o, x, y, z), w = o.cut ? 0 : Math.exp(-Math.max(0, d) / (o.k * 0.3 + 0.004)); W += w; R += o.col.r * w; G += o.col.g * w; B += o.col.b * w }
    c.setRGB(R / W, G / W, B / W)
    for (const o of tint) { const f = o.paint!, t = Math.min(1, Math.max(0, (f - dist(o, x, y, z)) / (2 * f))); c.lerp(o.col, t * t * (3 - 2 * t)) }
    const a = s.ao[i]; c.r *= 1 - a * (1 - dark.r) * 0.75; c.g *= 1 - a * (1 - dark.g) * 0.75; c.b *= 1 - a * (1 - dark.b) * 0.75
    c.toArray(col, i * 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(s.idx)
  g.computeBoundingSphere(); done.set(key, g)
  return g
}

/** Surface nets: one vertex per crossed cell, pulled onto the true surface. */
function mesh(solid: Ready[], field: Field, h: number) {
  // Only the forms close to a spot can shape it, so everything further off is left out of the sums.
  const close = (x: number, y: number, z: number, R: number) => { let m = 1e9; const ds = solid.map(o => { const d = dist(o, x, y, z); if (!o.cut && d < m) m = d; return d }); return solid.filter((o, i) => o.cut ? ds[i] < o.k + R : ds[i] < Math.max(m, 0) + o.k + R) }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const o of solid) if (!o.cut) {
    const R = Math.max(...o.r) * (o.s === 'box' ? 1.75 : 1) * (o.sq ? Math.max(...o.sq) : 1) + 0.02
    for (const e of o.b ? [o.p, o.b] : [o.p]) for (const m of o.m ? [1, -1] : [1]) for (let i = 0; i < 3; i++) { const q = i ? e[i] : e[0] * m; lo[i] = Math.min(lo[i], q - R - h * 2); hi[i] = Math.max(hi[i], q + R + h * 2) }
  }
  const N = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1), [A, B, C] = N, at = (i: number, j: number, k: number) => i + A * (j + B * k), F = new Float32Array(A * B * C)
  // Look at 4-cell blocks first and skip those clearly inside or outside.
  for (let k = 0; k < C; k += 4) for (let j = 0; j < B; j += 4) for (let i = 0; i < A; i += 4) {
    const mx = lo[0] + (i + 1.5) * h, my = lo[1] + (j + 1.5) * h, mz = lo[2] + (k + 1.5) * h, mid = field(mx, my, mz, solid), far = Math.abs(mid) > h * 7, some = far ? solid : close(mx, my, mz, h * 11)
    for (let c = k; c < Math.min(C, k + 4); c++) for (let b = j; b < Math.min(B, j + 4); b++) for (let a = i; a < Math.min(A, i + 4); a++) F[at(a, b, c)] = far ? mid : field(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h, some)
  }
  const id = new Int32Array(A * B * C).fill(-1), P: number[] = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], val = new Float32Array(8)
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let mask = 0
    for (let q = 0; q < 8; q++) { val[q] = F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (val[q] < 0) mask |= 1 << q }
    if (!mask || mask === 255) continue
    let x = 0, y = 0, z = 0, n = 0
    for (const [a, b] of E) if ((val[a] < 0) !== (val[b] < 0)) { const t = val[a] / (val[a] - val[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++ }
    id[at(i, j, k)] = P.length / 3
    P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h)
  }
  const idx: number[] = [], quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d) }
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const f = F[at(i, j, k)] < 0
    if (f !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !f)
    if (f !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !f)
    if (f !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !f)
  }
  const n = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(n * 3), ao = new Float32Array(n), e = h * 0.6
  let some = solid, bx = 1e9, by = 0, bz = 0
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = 0, b = 1, c = 0
    if (Math.max(Math.abs(x - bx), Math.abs(y - by), Math.abs(z - bz)) > h * 3) { bx = x; by = y; bz = z; some = close(x, y, z, h * 13) }
    for (let pass = 0; pass < 2; pass++) {
      const p = field(x + e, y - e, z - e, some), q = field(x - e, y - e, z + e, some), r = field(x - e, y + e, z - e, some), s = field(x + e, y + e, z + e, some)
      a = p - q - r + s; b = -p - q + r + s; c = -p + q - r + s
      const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l
      if (!pass) { const d = Math.max(-h, Math.min(h, field(x, y, z, some))); x -= a * d; y -= b * d; z -= c * d }
    }
    pos.set([x, y, z], i * 3); nor.set([a, b, c], i * 3)
    let o = 0; for (let q = 1; q <= 3; q++) { const s = h * q * 1.9; o += Math.max(0, s - field(x + a * s, y + b * s, z + c * s, some)) / s / (1 + q * 0.35) }
    ao[i] = Math.min(1, o * 0.72)
  }
  return { pos, nor, idx, ao }
}
