import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Sitter } from '../engine/Cat'
import { Beam, Bushes, crystal, flat, Flame, gem, moss, rock, Trees, wind } from '../engine/nature'
import { Particles } from '../engine/particles'
import { sculpt, type Blob } from '../engine/sculpt'
import { Bob, build, hued, huedTwo, Kit, M, Model, Move, NOISE, Sign, type V3 } from '../engine/toon'
import type { ModuleId } from '../store'
import { BRIDGE } from './terrain'

const PI = Math.PI
/** A round pillar of stacked drums with a foot and a capital. */
function pillar(k: Kit, x: number, z: number, h: number, c: string, pale: string, whole = true, r = 0.34) {
  k.block(r * 3.2, 0.26, r * 3.2, pale, [x, 0.13, z]).block(r * 2.7, 0.2, r * 2.7, c, [x, 0.35, z])
  let y = 0.45, i = 0
  while (y < h - 0.3) { const q = 0.5 + k.rnd() * 0.3; k.add('cyl', [r, r + 0.015, q - 0.025, 14], i++ % 2 ? c : pale, [x + (k.rnd() - 0.5) * 0.05, y + q / 2, z + (k.rnd() - 0.5) * 0.05], [0, k.rnd() * 3, 0]); y += q }
  if (whole) { k.add('cyl', [r * 1.5, r * 1.05, 0.24, 14], pale, [x, y + 0.12, z]); k.block(r * 3.1, 0.22, r * 3.1, c, [x, y + 0.34, z]) }
  else for (let q = 0; q < 4; q++) k.block(0.24, 0.22, 0.2, pale, [x + Math.cos(q * 1.6) * r * 0.6, y, z + Math.sin(q * 1.6) * r * 0.6], [k.rnd(), k.rnd() * 3, k.rnd()])
  return y + 0.45
}
/** Wedge stones standing in an arch. */
function arch(k: Kit, R: number, y: number, z: number, n: number, t: number, d: number, c: string, pale: string, from = 0, to = PI) {
  for (let i = 0; i < n; i++) { const a = from + (i + 0.5) / n * (to - from), key = i === (n - 1) / 2; k.block(((to - from) * R) / n * 0.99, t * (key ? 1.4 : 0.92 + k.rnd() * 0.14), d * (key ? 1.15 : 1), key ? pale : i % 2 ? c : pale, [Math.cos(a) * R, y + Math.sin(a) * R, z], [0, 0, a + PI / 2]) }
}
function wall(k: Kit, w: number, h: number, d: number, p: V3, c: string, pale: string, ragged = 0, ry = 0) {
  const rows = Math.round(h / 0.42), m = new THREE.Matrix4().makeRotationY(ry), v = new THREE.Vector3()
  for (let r = 0; r < rows; r++) { let x = -w / 2 - (r % 2 ? 0.3 : 0); while (x < w / 2 - 0.1) { const L = Math.min(0.55 + k.rnd() * 0.4, w / 2 - x), a = Math.max(x, -w / 2), real = x + L - a; if (real > 0.12 && !(ragged && r / rows > 1 - ragged * k.rnd())) { v.set(a + real / 2, 0, 0).applyMatrix4(m); k.block(real * 0.98, 0.41, d * (0.94 + k.rnd() * 0.1), k.rnd() > 0.5 ? c : pale, [p[0] + v.x, p[1] + r * 0.42 + 0.21, p[2] + v.z], [0, ry, 0], 0.13) } x += L } }
}
const vines = (k: Kit, pts: V3[], n = 9) => pts.forEach(([x, y, z], j) => { for (let i = 0; i < n; i++) { const d = i * 0.17; k.add('ball', [0.13 - i * 0.006, 7, 5], ['#4f9a3c', '#6fc044', '#3f8044'][(i + j) % 3], [x + Math.sin(i * 1.9 + j) * 0.09, y - d, z + Math.cos(i * 2.3) * 0.05], [0.4, i, 0.5], [1, 0.5, 1], 0.14) } })
const plaza = (accent: string) => build('plaza' + accent, k => {
  k.add('cyl', [4.6, 5, 0.22, 44], '#d9ccb8', [0, 0, 0]); k.add('cyl', [1.1, 1.1, 0.08, 28], accent, [0, 0.12, 0], undefined, 1, 0)
  for (const [R, n] of [[1.62, 11], [2.55, 16], [3.45, 22]] as const) for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + R; k.raw(tile(R, 0.86, PI * 2 / n), i % 5 === 0 ? '#e9dfcb' : i % 2 ? '#cdbfae' : '#dccfbb', [0, 0.1, 0], [0, a, 0], 1, 0.09) }
  k.ring(4.55, 0.2, 34, 0.34, 0.44, '#c6b8a8')
})
const tile = (R: number, w: number, a: number) => { const s = new THREE.Shape(), g = 0.028, b = a / 2; s.absarc(0, 0, R + w / 2 - g, -b + g / R, b - g / R, false); s.absarc(0, 0, R - w / 2 + g, b - g / R, -b + g / R, true); const e = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 3 }); e.rotateX(-PI / 2); return e }

const english = () => build('english', k => {
  const c = '#cbbda6', p = '#ece2cd'
  for (const x of [-2.6, 2.6]) pillar(k, x, 0, 4, c, p); for (const x of [-3.2, 3.2]) { pillar(k, x, -2.7, x < 0 ? 3.4 : 2, '#bdb09c', p, x < 0) }
  arch(k, 2.6, 4.45, 0, 15, 0.62, 0.8, c, p); arch(k, 3.05, 4.45, 0, 19, 0.2, 0.62, '#a5977f', '#b9ab92')
  wall(k, 5.4, 2.4, 0.5, [0, 0.1, -3.4], '#bfb29c', '#d8ccb6', 1); wall(k, 2.2, 1.7, 0.5, [-3.8, 0.1, -1.4], '#bfb29c', '#d8ccb6', 1, PI / 2); wall(k, 1.8, 1.1, 0.5, [3.9, 0.1, -1.2], '#bfb29c', '#d8ccb6', 1, PI / 2)
  for (let i = 0; i < 9; i++) k.block(0.7 + k.rnd() * 0.5, 0.4, 0.5, i % 2 ? c : p, [-2 + k.rnd() * 4, 0.3 + k.rnd() * 0.25, -2.6 + k.rnd() * 1], [k.rnd() * 0.5, k.rnd() * 3, k.rnd() * 0.5])
  k.block(2.2, 0.5, 0.9, p, [0.3, 0.4, -2.6], [0, 0.3, 0]); k.raw(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 14), p, [-1.2, 0.42, -1.6], [0, 0.4, PI / 2])
  vines(k, [[-2.3, 5.9, 0.42], [-1.1, 6.95, 0.42], [1.7, 6.4, 0.42], [2.6, 4.3, 0.44], [-2.7, 3.9, 0.44], [1.2, 2, -3.1], [-1.8, 2.3, -3.1]], 11)
})
const math = () => build('math', k => {
  const a = '#e9bf62', b = '#f6dc92', d = '#c9953f'
  for (let s = 0; s < 5; s++) { const w = 6.6 - s * 1.18, dp = 5.2 - s * 0.92, y = s * 0.9; k.block(w - 0.24, 0.9, dp - 0.24, d, [0, y + 0.45, -1.4])
    const n = Math.round(w / 0.75), m = Math.round(dp / 0.75)
    for (let r = 0; r < 2; r++) { for (let i = 0; i < n; i++) for (const z of [1, -1]) k.block(w / n * 0.98, 0.37, 0.24, (i + r) % 2 ? a : b, [-w / 2 + (i + 0.5) * w / n, y + 0.2 + r * 0.38, -1.4 + z * (dp / 2 - 0.1)], undefined, 0.08); for (let i = 0; i < m; i++) for (const x of [1, -1]) k.block(0.24, 0.37, dp / m * 0.98, (i + r) % 2 ? b : a, [x * (w / 2 - 0.1), y + 0.2 + r * 0.38, -1.4 - dp / 2 + (i + 0.5) * dp / m], undefined, 0.08) }
    k.block(w + 0.14, 0.15, dp + 0.14, '#fff0c0', [0, y + 0.86, -1.4], undefined, 0.02) }
  for (let i = 0; i < 15; i++) { const y = 0.15 + i * 0.3, z = 1.75 - i * 0.215; k.block(1.5, 0.3, 0.42, i % 2 ? '#fff0c0' : '#f0d79a', [0, y, z]); for (const x of [-0.92, 0.92]) k.block(0.3, 0.42, 0.44, d, [x, y + 0.1, z]) }
  for (const x of [-2.9, 2.9]) { k.block(0.8, 0.9, 0.8, a, [x, 0.5, 1.7]).block(0.95, 0.16, 0.95, '#fff0c0', [x, 1, 1.7]); k.add('cyl', [0.44, 0.24, 0.3, 12], '#8a5a3a', [x, 1.22, 1.7]) }
  for (const x of [-0.8, 0.8]) k.block(0.24, 1.5, 0.24, '#fff0c0', [x, 5.2, -1.4]); k.block(2.1, 0.24, 0.5, b, [0, 6.0, -1.4])
})
const reading = () => build('reading', k => {
  const bark = '#8a6488', dk = '#6c4a72'
  k.raw(sculpt('libtree', [
    { s: 'cap', p: [0, -0.2, -2], b: [0.15, 2.6, -2], r: [2.25, 1.62], c: bark }, { s: 'cap', p: [0.15, 2.6, -2], b: [-0.1, 5.6, -2], r: [1.62, 1.2], c: bark, k: 0.3 },
    ...[0, 1, 2, 3, 4, 5, 6].map((i): Blob => { const a = i * 0.898 + 0.45; return { s: 'cap', p: [Math.sin(a) * 1.5, 0.7, -2 + Math.cos(a) * 1.5], b: [Math.sin(a + 0.16) * 3.5, -0.1, -2 + Math.cos(a + 0.16) * 3.2], r: [0.62, 0.2], c: dk, k: 0.5 } }),
    { s: 'cap', p: [0, 4.8, -2], b: [-2.4, 6.6, -1.6], r: [0.62, 0.3], c: bark, k: 0.4 }, { s: 'cap', p: [0, 4.8, -2], b: [2.4, 6.8, -2.2], r: [0.62, 0.3], c: bark, k: 0.4 }, { s: 'cap', p: [0, 4.9, -2], b: [0.2, 6.8, -0.4], r: [0.5, 0.3], c: bark, k: 0.4 },
    { p: [0, 1.15, 0.2], r: [0.78, 1.25, 0.9], c: '#3a2440', k: 0.12, cut: true }, { p: [0, 1.15, 0.05], r: [0.95, 1.45, 0.75], c: '#3a2440', paint: 0.12 },
  ], 0.2, (x, y, z) => Math.sin(Math.atan2(z + 2, x) * 15 + y * 1.4) * 0.05 + Math.sin(y * 3 + x * 2) * 0.02), null)
  arch(k, 0.98, 1.5, 0.22, 9, 0.26, 0.34, '#d9b06a', '#f2d596'); for (const x of [-0.98, 0.98]) for (let i = 0; i < 4; i++) k.block(0.3, 0.36, 0.34, i % 2 ? '#d9b06a' : '#f2d596', [x, 0.3 + i * 0.36, 0.22])
  // a stair of books winding up to the balcony
  for (let i = 0; i < 15; i++) { const a = 0.95 + i * 0.27, R = 2.35 - i * 0.03; k.block(1.15, 0.16, 0.46, ['#c8553d', '#3f7fc2', '#e0b040', '#4f9a5a'][i % 4], [Math.sin(a) * R, 0.5 + i * 0.24, -2 + Math.cos(a) * R], [0, a + PI / 2, 0]); k.block(1.1, 0.09, 0.42, '#fff3dc', [Math.sin(a) * R, 0.5 + i * 0.24, -2 + Math.cos(a) * R + 0.01], [0, a + PI / 2, 0]) }
  k.add('cyl', [2.1, 1.7, 0.24, 24], '#a87850', [0, 4.15, -2]); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; k.add('cyl', [0.05, 0.06, 0.6, 6], '#d9a870', [Math.sin(a) * 2, 4.55, -2 + Math.cos(a) * 2]) } k.add('torus', [2, 0.06, 6, 36], '#d9a870', [0, 4.86, -2], [PI / 2, 0, 0])
  for (const [x, z, n, o] of [[-2.9, 0.7, 5, 0], [2.8, 0.5, 6, 2], [-3.4, -0.6, 3, 1], [3.5, -0.8, 4, 3], [-2.2, 1.7, 2, 2]] as const) for (let i = 0; i < n; i++) { const c = ['#c8553d', '#3f7fc2', '#e0b040', '#4f9a5a', '#8a5ac0'][(i + o) % 5], r = i * 0.7 + o; k.block(1.2 - i * 0.06, 0.05, 0.88, c, [x, 0.16 + i * 0.26, z], [0, r, 0], 0.03).block(1.2 - i * 0.06, 0.05, 0.88, c, [x, 0.36 + i * 0.26, z], [0, r, 0], 0.03).block(1.12 - i * 0.06, 0.17, 0.8, '#fbeed6', [x, 0.26 + i * 0.26, z], [0, r, 0], 0.03) }
})
const science = () => build('science', k => {
  const a = '#dfe9ea', b = '#b9cdd2'
  for (let r = 0; r < 8; r++) k.ring(2.62 - r * 0.035, 0.22 + r * 0.4, 20, 0.41, 0.5, r % 2 ? a : b, r * 0.12, r * 0.12 + PI * 2)
  k.raw(new THREE.CylinderGeometry(2.4, 2.6, 3.2, 28), '#9fb6bd', [0, 1.6, 0]); k.add('cyl', [3, 2.75, 0.3, 32], '#f2f7f4', [0, 3.42, 0]); k.add('torus', [2.95, 0.07, 8, 40], '#e0a93c', [0, 3.6, 0], [PI / 2, 0, 0])
  for (let i = 0; i < 22; i++) { const q = i / 22 * PI * 2; k.add('cyl', [0.05, 0.05, 0.42, 6], '#e0a93c', [Math.sin(q) * 2.85, 3.8, Math.cos(q) * 2.85]) } k.add('torus', [2.85, 0.05, 6, 40], '#e0a93c', [0, 4.02, 0], [PI / 2, 0, 0])
  k.raw(new THREE.SphereGeometry(2.45, 32, 16, 0, PI * 2, 0, PI / 2), '#2f9a9a', [0, 3.5, 0]); for (let i = 0; i < 8; i++) k.raw(new THREE.TorusGeometry(2.47, 0.05, 6, 24, PI / 2), '#7fd8c8', [0, 3.5, 0], [0, i * PI / 4, 0]); k.add('torus', [2.47, 0.09, 8, 40], '#e0a93c', [0, 3.56, 0], [PI / 2, 0, 0]); k.add('ball', [0.24, 14, 10], '#ffd257', [0, 6.02, 0])
  arch(k, 0.72, 1.25, 2.52, 9, 0.24, 0.4, '#7fb0b4', '#f2f7f4'); for (const x of [-0.72, 0.72]) for (let i = 0; i < 3; i++) k.block(0.26, 0.4, 0.4, i % 2 ? '#7fb0b4' : '#f2f7f4', [x, 0.25 + i * 0.4, 2.52]); k.block(1.2, 1.7, 0.16, '#7a4e34', [0, 0.95, 2.46]); for (const y of [0.55, 1.35]) k.block(1.2, 0.1, 0.2, '#e0a93c', [0, y, 2.48])
  // brass gears against the wall
  for (const [x, y, R] of [[-1.75, 1.7, 0.62], [-2.2, 0.75, 0.4], [1.85, 1.5, 0.5]] as const) { const an = Math.atan2(x, 1.9); k.add('cyl', [R, R, 0.14, 22], '#d99c34', [x, y, Math.sqrt(7.6 - x * x)], [PI / 2, 0, -an], 1, 0.02); for (let i = 0; i < 10; i++) { const q = i / 10 * PI * 2; k.block(0.15, 0.16, 0.14, '#f0bd55', [x + Math.cos(q) * R * 1.05 * Math.cos(an), y + Math.sin(q) * R * 1.05, Math.sqrt(7.6 - x * x) - Math.cos(q) * R * Math.sin(an)], [0, an, q]) } }
})
const writing = () => build('writing', k => {
  k.raw(moss(sculpt('volcano', [
    { s: 'cap', p: [0, -0.6, -2.4], b: [0, 4.4, -2.4], r: [3.9, 1.25], c: '#6b4a52' }, ...[0, 1, 2, 3, 4, 5].map((i): Blob => { const a = i * 1.05 + 0.5; return { s: 'box', p: [Math.sin(a) * 2.7, 0.7 + (i % 3) * 0.5, -2.4 + Math.cos(a) * 2.5], r: [0.8, 1.2, 0.8], e: 0.2, t: [0.2 * i, i, 0.3], c: i % 2 ? '#7d5860' : '#5a3d48', k: 0.35 } }),
    { p: [0, 5.3, -2.4], r: [0.95, 1, 0.95], c: '#ff7a30', k: 0.15, cut: true }, { p: [0, 5.1, -2.4], r: [1.05, 0.55, 1.05], c: '#ff8a3a', paint: 0.2 }, { p: [0, 0.8, 1.1], r: [1.2, 1.6, 1.4], c: '#2f1c28', k: 0.2, cut: true },
  ], 0.21, (x, y, z) => (Math.sin(x * 3.1 + y) * Math.sin(y * 3.7) * Math.sin(z * 3.3 + 1)) * 0.12 + Math.sin(y * 5 + x) * 0.03), '#9a7470', 0.72), null)
  arch(k, 1.12, 1.55, 0.72, 11, 0.4, 0.7, '#5a4a58', '#8a7484'); for (const x of [-1.12, 1.12]) for (let i = 0; i < 4; i++) k.block(0.44, 0.4, 0.7, i % 2 ? '#5a4a58' : '#8a7484', [x, 0.28 + i * 0.4, 0.72])
  k.block(0.9, 0.45, 0.6, '#6a4630', [-2.9, 0.35, 1.9]).block(0.5, 0.3, 0.34, '#4d5266', [-2.9, 0.72, 1.9]).block(1, 0.22, 0.42, '#6d7590', [-2.9, 0.95, 1.9]); k.add('cone', [0.17, 0.5, 10], '#6d7590', [-3.6, 0.97, 1.9], [0, 0, PI / 2])
  k.raw(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 7), '#a87850', [-2.7, 1.35, 1.95], [0.4, 0, 0.9]); k.block(0.24, 0.22, 0.5, '#8d96b4', [-2.36, 1.62, 1.8], [0.4, 0, 0.9])
  for (const x of [-2, 2]) { k.add('cyl', [0.34, 0.46, 0.5, 10], '#6d5a68', [x, 0.35, 1.5]); k.add('cyl', [0.22, 0.26, 1, 10], '#8a7484', [x, 1.05, 1.5]); k.add('cyl', [0.5, 0.26, 0.34, 12], '#4a3a4a', [x, 1.7, 1.5]) }
  for (let i = 0; i < 6; i++) k.block(1.1, 0.12, 0.8, i % 2 ? '#fbeed6' : '#f0dcb8', [3.1 + (i % 2) * 0.05, 0.2 + i * 0.12, 0.4], [0, i * 0.35, 0])
})

function Telescope() { const r = useRef<THREE.Group>(null!); useFrame(s => { r.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.12) * 0.9 }); return <group ref={r} position={[0, 4.7, 0]}><Model of={build('scope', k => { k.add('cyl', [0.36, 0.44, 1.5, 18], '#ffcf4a', [0, 1, 1], [0.8, 0, 0]); k.add('cyl', [0.48, 0.42, 1.3, 18], '#e0a93c', [0, 1.95, 1.98], [0.8, 0, 0]); k.add('cyl', [0.56, 0.56, 0.2, 18], '#fff0b0', [0, 2.42, 2.46], [0.8, 0, 0]) })} o={0.03} /><M g="circle" a={[0.45, 24]} c="#9ff4ff" glow={1.3} p={[0, 2.5, 2.54]} r={[0.8 - PI / 2, 0, 0]} /></group> }

const Glow = ({ p, r = 0.3, c = '#ffd98a' }: { p: V3; r?: number; c?: string }) => <M g="circle" a={[r, 22]} c={c} glow={1.35} p={p} />
export const SHRINE: Record<ModuleId, () => React.ReactNode> = {
  english: () => <><Particles kind="leaves" n={60} r={6} h={7} /><Model of={english()} o={0.028} /><Bob position={[0, 4.4, 0]} h={0.14}><Sign text=";" w={2} h={2.8} max={3.2} font="display" c="#eaffb8" /></Bob><Bushes at={[{ x: -3.6, y: 0, z: 0.9, s: 0.9 }, { x: 3.7, y: 0, z: 0.4, s: 1.1 }, { x: -1.4, y: 0, z: -3.9, s: 1.2 }]} /></>,
  math: () => <><Particles kind="numbers" n={50} r={3.6} h={8} position={[0, 0.5, -1.4]} /><Model of={math()} o={0.03} /><Bob position={[0, 6.95, -1.4]} spin={0.8}><mesh geometry={gemGeo('#ffd257')} material={gem} castShadow /></Bob>{[-2.9, 2.9].map(x => <Flame key={x} position={[x, 1.3, 1.7]} s={0.62} />)}</>,
  reading: () => <><Particles kind="papers" n={34} r={4.6} h={9} position={[0, 0.6, -1]} /><Particles kind="fireflies" n={60} r={6.5} h={6} position={[0, 0.4, 0]} /><Model of={reading()} o={0.035} /><Trees kind="violet" at={LIBRARY} /><M g="cyl" a={[0.72, 0.72, 0.1, 24]} c="#ffd98a" glow={1.25} p={[0, 1.15, -0.62]} r={[PI / 2, 0, 0]} s={[1, 1, 1.6]} />
    {([[-0.75, 3.35, -0.52, -0.45], [0.8, 3.05, -0.5, 0.45], [0, 5.35, -0.72, 0]] as const).map(([x, y, z, r], i) => <group key={i} position={[x, y, z]} rotation={[-0.1, r, 0]}><M g="torus" a={[0.32, 0.07, 8, 24]} c="#d9b06a" o={0.015} /><Glow p={[0, 0, 0.02]} /></group>)}
    {([[-2.4, 5.4, -1.2], [2.5, 5.6, -1.4], [-1.4, 5.2, -0.1], [1.3, 5, 0]] as const).map(([x, y, z], i) => <Bob key={i} position={[x, y, z]} h={0.08}><M g="cyl" a={[0.02, 0.02, 1.2, 4]} c="#5a3440" p={[0, 0.75, 0]} /><M g="ball" a={[0.2, 14, 10]} c="#ffd98a" glow={1.7} s={[1, 1.25, 1]} /></Bob>)}</>,
  science: () => <group position={[0, 0, -1.6]}><Particles kind="bubbles" n={34} r={5} h={8.5} /><Model of={science()} o={0.03} /><Telescope /><group position={[-3.7, 0.05, 2.2]}><mesh geometry={crystal('#38c8b0', '#c8fff0')} material={gem} castShadow scale={1.25} /></group><group position={[3.8, 0.05, 1.9]} rotation={[0, 2, 0]}><mesh geometry={crystal('#38c8b0', '#c8fff0')} material={gem} castShadow scale={1.5} /></group><group position={[3, 0.05, -2.8]}><mesh geometry={crystal('#38c8b0', '#c8fff0')} material={gem} castShadow /></group>{[-1.35, 1.35].map(x => <group key={x} position={[x, 2.35, 2.27]} rotation={[0, x * 0.4, 0]}><M g="torus" a={[0.28, 0.06, 8, 22]} c="#e0a93c" /><Glow p={[0, 0, 0.01]} r={0.27} c="#a8fff0" /></group>)}</group>,
  writing: () => <><Particles kind="smoke" n={18} r={0.5} size={2.6} position={[0, 5.4, -2.4]} c={['#d9c4cf', '#8f7f95']} /><Particles kind="embers" n={46} r={0.9} size={1.7} position={[0, 5, -2.4]} /><Particles kind="cinders" n={50} r={5} h={7} /><Model of={writing()} o={0.035} /><M g="rbox" a={[1.7, 2.2, 0.1, 2, 0.05]} c="#ff9a3c" glow={1.35} p={[0, 1.2, 0.1]} /><Flame position={[0, 0.2, 0.55]} s={0.75} /><Flame position={[0, 4.7, -2.4]} s={1.15} />{[-2, 2].map(x => <Flame key={x} position={[x, 1.8, 1.5]} s={0.6} />)}
    {([[0.6, 3.5, -0.6, 0.35], [-0.9, 3.2, -0.45, -0.3], [0.2, 2.75, -0.02, 0.1]] as const).map(([x, y, z, r], i) => <M key={i} g="cap" a={[0.07, 1.1, 5, 8]} c="#ff7a28" glow={1.7} p={[x, y, z]} r={[-0.55, 0, r]} />)}</>,
}
const LIBRARY = [{ x: 0, y: 3.1, z: -2, s: 1.75, r: 0 }, { x: -2.3, y: 4.3, z: -1.7, s: 0.95, r: 1 }, { x: 2.3, y: 4.5, z: -2.2, s: 1, r: 2 }]
const gemGeo = (c: string) => build('gem' + c, k => k.raw(flat(new THREE.OctahedronGeometry(0.72)), c, [0, 0, 0], [0, 0, 0], [0.85, 1.25, 0.85]))
export function Plaza({ accent, done }: { accent: string; done: boolean }) {
  return <><mesh geometry={plaza(accent)} material={hued} receiveShadow castShadow position={[0, -0.02, 0]} /><M g="ring" a={[3.96, 4.14, 56]} c={accent} glow={done ? 1.75 : 1.15} p={[0, 0.215, 0]} r={[-PI / 2, 0, 0]} /><Beam c={accent} r={1.5} op={done ? 0.28 : 0.6} position={[0, 23, -1.4]} /></>
}

/* ---- camp ---- */
const portalMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: wind, on: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float t; uniform float on; ${NOISE} void main(){ float r=length(u), a=atan(u.y,u.x); float s=noise3(vec3(cos(a+r*4.-t*.5)*r*3.,sin(a+r*4.-t*.5)*r*3.,t*.25)); float q=noise3(vec3(u*6.+t*.2,t*.4)); vec3 c=mix(vec3(.07,.10,.36),vec3(.22,.52,1.),smoothstep(.25,.75,s)); c=mix(c,vec3(.85,.95,1.25),smoothstep(.66,.86,s)*.9); c+=vec3(.5,.7,1.1)*smoothstep(.72,1.,r)*.8; c+=vec3(1.2)*smoothstep(.83,.86,q); c=mix(vec3(.12,.15,.28)+c*.12,c,on); gl_FragColor=vec4(c,.94);\n#include <colorspace_fragment>\n}` })
const gateGeo = () => build('gate', k => {
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, x = Math.cos(a) * 2.62, y = 2.9 + Math.sin(a) * 2.62; k.block(0.92, i % 3 ? 0.72 : 0.92, i % 3 ? 0.72 : 0.9, i % 3 ? '#7888c4' : '#a4b2e4', [x, y, 0], [0, 0, a + PI / 2], 0.07) }
  k.add('torus', [2.24, 0.1, 8, 48], '#ffd98a', [0, 2.9, 0]); for (let i = 0; i < 3; i++) k.add('cyl', [3.2 - i * 0.35, 3.35 - i * 0.35, 0.18, 32], i % 2 ? '#8c9ad0' : '#6d7cb8', [0, 0.05 + i * 0.16, 0])
  for (const x of [-2.6, 2.6]) { k.block(0.9, 1.5, 1.1, '#6d7cb8', [x, 0.9, 0], [0, 0, x * 0.06]); k.block(1.05, 0.22, 1.25, '#a4b2e4', [x, 1.65, 0], [0, 0, x * 0.06]) }
  k.raw(new THREE.TorusGeometry(0.62, 0.17, 10, 26, PI * 1.25), '#ffe6a8', [0, 5.98, 0], [0, 0, -2.0])
})
const stallGeo = () => build('stall', k => {
  for (let i = 0; i < 9; i++) k.block(0.36, 0.95, 0.12, i % 2 ? '#a06a42' : '#8a5636', [-1.44 + i * 0.36, 0.5, 1.4]); k.block(3.5, 0.14, 1.2, '#c48a56', [0, 1.02, 0.95]); k.block(3.3, 0.5, 0.9, '#7a4a2e', [0, 0.35, 0.9])
  for (const [x, z] of [[-1.6, 1.3], [1.6, 1.3], [-1.6, -0.9], [1.6, -0.9]]) k.add('cyl', [0.08, 0.1, 3.2, 9], '#8a5636', [x, 1.6, z]); k.block(3.4, 0.14, 0.14, '#a06a42', [0, 3.05, 1.3]).block(3.4, 0.14, 0.14, '#a06a42', [0, 3.05, -0.9])
  const cols = ['#2f6fe0', '#d6476a', '#3fae6a', '#ffb52e', '#7c5cd6']; for (let i = 0; i < 5; i++) { k.add('cyl', [0.15, 0.15, 0.85, 14], cols[i], [-1.3 + i * 0.34, 1.26, 0.8], [PI / 2, 0, 0]); k.add('cyl', [0.05, 0.05, 0.9, 8], '#f0dcb8', [-1.3 + i * 0.34, 1.26, 0.8], [PI / 2, 0, 0]) }
  k.add('cyl', [0.05, 0.05, 0.6, 7], '#8a5636', [0.75, 1.35, 1]); k.add('ball', [0.22, 14, 10], '#f2dfc0', [0.75, 1.75, 1], undefined, [1, 1.2, 0.8]); k.add('cone', [0.24, 0.5, 14], '#5a4dc8', [0.75, 2.1, 1]); k.add('cyl', [0.36, 0.36, 0.04, 18], '#5a4dc8', [0.75, 1.88, 1])
  k.add('ball', [0.13, 12, 10], '#d6476a', [1.3, 1.2, 1.1]).add('ball', [0.11, 12, 10], '#62b8ff', [1.45, 1.19, 0.85]).add('ball', [0.1, 12, 10], '#ffd257', [1.2, 1.18, 0.8])
  k.block(0.9, 0.7, 0.7, '#b87a48', [2.3, 0.35, 0.6], [0, 0.4, 0]).block(0.7, 0.55, 0.6, '#9a6238', [-2.3, 0.28, 0.9], [0, -0.3, 0]); for (let i = 0; i < 3; i++) k.add('cyl', [0.12, 0.12, 0.7, 12], cols[i + 1], [2.15 + i * 0.16, 0.85, 0.6], [0.15, 0, 0.1 * i])
})
/** Striped cloth with a scalloped hem. */
const cloth = (key: string, w: number, d: number, y: number, rise: number, a: string, b: string) => build(key, k => { const n = 10, s = w / n
  for (let i = 0; i < n; i++) for (const side of [1, -1]) { const g = new THREE.PlaneGeometry(s, 1, 1, 7), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = 0.5 - p.getY(j); p.setXYZ(j, p.getX(j), y + rise * (1 - v) - Math.sin(v * PI) * 0.12, side * v * d) } g.computeVertexNormals(); k.raw(g, i % 2 ? a : b, [-w / 2 + s * (i + 0.5), 0, 0], undefined, 1, 0.02); const h = new THREE.CircleGeometry(s / 2, 10, PI, PI); k.raw(h, i % 2 ? a : b, [-w / 2 + s * (i + 0.5), y, side * d], [side > 0 ? 0 : 0, 0, 0], [1, 1.1, 1], 0.02) } })
const tentTop = () => build('tent', k => { const n = 16; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, c = i % 2 ? '#fdf1dc' : '#d6476a', P: number[] = [], rows = 7, at = (q: number, j: number) => { const v = j / rows, R = 0.12 + 2.5 * Math.pow(v, 1.25); return [Math.sin(q) * R, 4.5 - 2.05 * v + Math.sin(v * PI) * -0.18, Math.cos(q) * R] }
    for (let j = 0; j < rows; j++) { const p = at(a, j), q = at(b, j), r = at(b, j + 1), s = at(a, j + 1); P.push(...p, ...s, ...r, ...p, ...r, ...q) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); k.raw(g, c, undefined, undefined, 1, 0.03); const m = (a + b) / 2; k.raw(new THREE.CircleGeometry(0.51, 10, PI, PI), c, [Math.sin(m) * 2.6, 2.45, Math.cos(m) * 2.6], [0, m, 0], [1, 0.8, 1], 0.03)
    k.raw(new THREE.CylinderGeometry(1.95, 1.95, 2.3, 3, 1, true, a, b - a), i % 2 ? '#f6dcc0' : '#c03a5c', [0, 1.25, 0], undefined, 1, 0.03) } })
const campGeo = () => build('camp', k => {
  for (let i = 0; i < 10; i++) { const a = i * 0.628; k.raw(rock(i % 4, '#9c94a4', null), null, [Math.cos(a) * 1.15, -0.04, Math.sin(a) * 1.15], [0, i * 2, 0], 0.42 + k.rnd() * 0.14) }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; k.raw(new THREE.CylinderGeometry(0.1, 0.13, 1.35, 9), '#6b4630', [Math.cos(a) * 0.32, 0.36, Math.sin(a) * 0.32], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75]); }
  // log benches
  for (const a of [0.5, 2.5]) { const x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1; k.raw(new THREE.CylinderGeometry(0.3, 0.32, 2, 14), '#8a5c3e', [x, 0.32, z], [PI / 2, 0, a], 1); for (const s of [-1, 1]) { const ax = x - Math.sin(a) * s * 1.005, az = z + Math.cos(a) * s * 1.005; k.raw(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 14), '#e6c08c', [ax, 0.32, az], [PI / 2, 0, a]) } }
})
export function Hearth() { return <><Model of={campGeo()} o={0.02} /><Flame position={[0, 0.25, 0]} s={1.05} /><Particles kind="embers" n={46} r={0.6} position={[0, 0.9, 0]} /><Particles kind="smoke" n={12} r={0.2} position={[0, 2, 0]} /><pointLight position={[0, 1.6, 0]} color="#ff9a4a" intensity={9} distance={8} decay={2} /></> }
export const menhir = () => build('menhir', k => { k.raw(moss(sculpt('menhir', [{ s: 'box', p: [0, 0.55, 0], r: [0.46, 0.75, 0.34], e: 0.16, c: '#cbbfb0', t: [0, 0.2, 0.05] }, { s: 'box', p: [0, 0.02, 0], r: [0.62, 0.2, 0.5], e: 0.1, c: '#b5a99c', k: 0.06 }], 0.06, (x, y, z) => Math.sin(x * 8) * Math.sin(y * 9) * Math.sin(z * 8) * 0.02), '#86c456', 0.75), null) })
export function Tailoring() { return <><Model of={stallGeo()} o={0.022} /><mesh geometry={cloth('awning', 4, 1.9, 2.95, 0.95, '#fdf1dc', '#d6476a')} material={huedTwo} position={[0, 0, 0.2]} castShadow receiveShadow /><Sitter coat="chocolate" hat="wizard" position={[0, 0.2, -0.4]} scale={0.95} /></> }
export function Tent() {
  return <><Particles kind="sparkle" n={34} r={3.4} d={2.4} h={4.6} c={['#ffd98a', '#ff9ab8']} position={[0, 0.8, 1]} /><Model of={build('tentbase', k => { k.add('cyl', [2.3, 2.5, 0.24, 28], '#c9a27a', [0, 0.05, 0]); k.ring(2.35, 0.14, 26, 0.26, 0.26, '#b98a60'); k.add('cyl', [0.05, 0.05, 0.9, 8], '#8a5636', [0, 4.75, 0]); for (const x of [-3.3, 3.3]) { k.add('cyl', [0.08, 0.11, 3.5, 9], '#8a5636', [x, 1.7, 1.4]); k.add('ball', [0.15, 12, 10], '#ffd257', [x, 3.5, 1.4]) } })} o={0.02} /><mesh geometry={tentTop()} material={huedTwo} castShadow receiveShadow />
    <M g="cap" a={[0.62, 0.9, 6, 18]} c="#3a1f3a" p={[0, 1, 1.72]} s={[1, 1, 0.28]} /><M g="ball" a={[0.2, 16, 12]} c="#ffd257" glow={1.5} p={[0, 5.25, 0]} />
    {[-3, -2, -1, 0, 1, 2, 3].map(i => <Bob key={i} position={[i, 2.35 + i * i * 0.095, 1.45]} h={0.05}><M g="ball" a={[0.2, 14, 12]} c={['#ffb04a', '#ff7a8a', '#7dd8ff'][(i + 3) % 3]} glow={1.5} s={[1, 1.2, 1]} /><M g="cyl" a={[0.1, 0.1, 0.07, 10]} c="#5a3440" p={[0, 0.24, 0]} /></Bob>)}
    <Sitter coat="flame" position={[-1.5, 0.05, 2.2]} rotation={[0, 0.3, 0]} scale={0.8} /></>
}
export function MoonGate({ awake }: { awake: boolean }) { portalMat.uniforms.on.value = awake ? 1 : 0; return <><Model of={gateGeo()} o={0.03} /><mesh geometry={disc} material={portalMat} position={[0, 2.9, 0]} raycast={() => null} />{awake && <><Particles kind="magic" n={90} r={2.9} h={5.6} position={[0, 0.3, 0]} /><Particles kind="stars" n={30} r={2.6} d={1.2} h={5} /></>}{awake && <M g="torus" a={[2.24, 0.05, 6, 48]} c="#9fd0ff" glow={1.8} p={[0, 2.9, 0.08]} />}</> }
const disc = new THREE.CircleGeometry(2.24, 40)

/** The causeway to the first isle: arched stone, mended slab by slab. */
export function Span({ whole }: { whole: boolean }) {
  const n = 13, L = BRIDGE.x2 - BRIDGE.x1
  const seg = useMemo(() => [0, 1, 2].map(v => build('span' + v, k => { const w = L / n; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) k.block(w / 3 * 0.97, 0.3, BRIDGE.half * 2 / 5 * 0.97, (i + j + v) % 3 ? '#d9ccb4' : '#efe4cf', [(i - 1) * w / 3, 0, (j - 2) * BRIDGE.half * 2 / 5], undefined, 0.1)
    for (const z of [-1, 1]) { k.block(w * 0.99, 0.34, 0.3, '#bfb09a', [0, 0.16, z * (BRIDGE.half + 0.14)]); k.block(w * 0.96, 0.5, 0.34, '#a99b88', [0, -0.4, z * (BRIDGE.half - 0.1)]); if (v === 0) { k.block(0.42, 1.2, 0.42, '#d9ccb4', [0, 0.7, z * (BRIDGE.half + 0.14)]).block(0.54, 0.16, 0.54, '#efe4cf', [0, 1.36, z * (BRIDGE.half + 0.14)]); k.block(0.7, 4, 0.6, '#a99b88', [0, -2.4, z * 0.9]) } } })), [L])
  return <>{Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n, there = whole || k < 0.12 || k > 0.8; return <Move key={i} from={[BRIDGE.x1 + k * L, BRIDGE.y - 0.2, BRIDGE.z]} p={[BRIDGE.x1 + k * L, BRIDGE.y - 0.17, BRIDGE.z]}><group visible={there}><Model of={seg[i % 3]} o={0.025} />{i % 3 === 0 && [-1, 1].map(z => <Bob key={z} position={[0, 1.72, z * (BRIDGE.half + 0.14)]} h={0.04}><M g="oct" a={[0.17, 0]} c="#b9f26b" glow={whole ? 1.7 : 0.9} s={[1, 1.4, 1]} /></Bob>)}</group></Move> })}</>
}
