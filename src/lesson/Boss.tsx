import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { flat, gem, moss } from '../engine/nature'
import { sculpt, type Blob } from '../engine/sculpt'
import { Bob, build, huedTwo, M, Model, Move, Sign, type V3 } from '../engine/toon'
import type { BossId } from './types'

import { emit } from '../engine/particles'
const PI = Math.PI
/** A slanted eye: glowing almond, hot core, slit pupil. */
const lens = (() => { const h = new THREE.Shape(); h.moveTo(-1, 0.05); h.quadraticCurveTo(-0.2, -0.95, 0.75, -0.42); h.quadraticCurveTo(1.16, 0, 1.05, 0.62); h.quadraticCurveTo(0, 0.42, -1, 0.05); const g = new THREE.ShapeGeometry(h, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.3 * (1 - p.getX(i) ** 2 * 0.8)); return g })()
const Eyes = ({ c = '#ff5a4d', w = 0.32, s = 0.16, y = 0, z = 0.8, turn = 0.3, pupil = '#2a1020' }: { c?: string; w?: number; s?: number; y?: number; z?: number; turn?: number; pupil?: string }) => {
  const ref = useRef<THREE.Group>(null!), off = useMemo(() => Math.random() * 5, [])
  useFrame(q => { const t = (q.clock.elapsedTime + off) % 5; ref.current.scale.y = t < 0.13 ? 0.1 : 1 })
  return <group ref={ref} position={[0, y, 0]}>{[-1, 1].map(k => <group key={k} position={[k * w, 0, z]} rotation={[0, k * turn, 0]} scale={[k * s * 1.25, s * 1.25, s]}>
    <mesh geometry={lens} material={glowing('#1b0f20')} scale={[1.28, 1.36, 1]} position={[0, 0, -0.08]} raycast={() => null} /><mesh geometry={lens} material={glowing(c, 1.7)} raycast={() => null} /><mesh geometry={lens} material={glowing('#fffbe6', 1.5)} scale={[0.42, 0.42, 1]} position={[0.12, -0.02, 0.05]} raycast={() => null} />
    <M g="ball" a={[0.16, 10, 10]} c={pupil} p={[0.12, 0, 0.36]} s={[0.55, 1.9, 0.4]} /></group>)}</group>
}
const glows = new Map<string, THREE.Material>()
const glowing = (c: string, k = 1) => { let m = glows.get(c + k); if (!m) glows.set(c + k, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); return m }
const S = (g: THREE.BufferGeometry, o = 0.035) => <Model of={g} o={o} />

/* Two clauses fused with nothing but a comma: a cobra with a comma on its hood. */
const coil = () => sculpt('splicercoil', [
  ...Array.from({ length: 26 }, (_, i): Blob => { const a = i * 0.42, R = 1.45 - i * 0.026, y = 0.3 + i * 0.034, b = a + 0.42; return { s: 'cap', p: [Math.sin(a) * R, y, Math.cos(a) * R - 0.4], b: [Math.sin(b) * (R - 0.026), y + 0.034, Math.cos(b) * (R - 0.026) - 0.4], r: [Math.min(0.36, 0.05 + i * 0.05), Math.min(0.36, 0.1 + i * 0.05)], c: i % 2 ? '#3e8a5e' : '#5fb878', k: 0.03 } }),
  { s: 'cap', p: [0.4, 0.95, -0.9], b: [0.1, 1.5, -0.3], r: [0.4, 0.4], c: '#3e8a5e', k: 0.25 },
], 0.075, (x, y, z) => Math.sin(x * 14 + y * 9) * Math.sin(z * 14 - y * 9) * 0.01)
const cobra = () => sculpt('splicerhead', [
  { s: 'cap', p: [0, -1.9, -0.3], b: [0, -0.9, -0.1], r: [0.42, 0.38], c: '#3e8a5e' }, { p: [0, -0.35, -0.1], r: [1.02, 0.98, 0.2], c: '#3e8a5e', k: 0.25 }, { p: [0, 0.35, 0.22], r: [0.5, 0.36, 0.62], c: '#4a9c69', k: 0.2 },
  { p: [0, 0.22, 0.72], r: [0.3, 0.2, 0.32], c: '#5fb878', k: 0.15 }, { s: 'cap', p: [0.12, 0.58, 0.45], b: [0.46, 0.66, -0.05], r: [0.11, 0.05], c: '#2c6b48', k: 0.06, m: true }, { p: [0, 0.03, 0.62], r: [0.26, 0.09, 0.42], c: '#7a2440', k: 0.04, cut: true }, { s: 'cap', p: [0, -0.06, 0.3], b: [0, -0.1, 0.74], r: [0.24, 0.13], c: '#d9e8a8', k: 0.05 },
  { p: [0, -0.8, 0.12], r: [0.42, 1.5, 0.34], c: '#d9e8a8', paint: 0.1 }, { p: [0.62, -0.3, 0.08], r: [0.14, 0.4, 0.3], c: '#ffb84a', paint: 0.05, m: true }, { s: 'cap', p: [0.2, 0.15, 0.95], b: [0.18, -0.2, 0.95], r: [0.05, 0.005], c: '#fff8e0', k: 0.01, m: true },
], 0.055)
function Splicer() {
  const h = useRef<THREE.Group>(null!), tongue = useRef<THREE.Group>(null!)
  useFrame(s => { const t = s.clock.elapsedTime; h.current.rotation.set(Math.sin(t * 1.3) * 0.08, Math.sin(t * 0.9) * 0.2, Math.sin(t * 1.1) * 0.1); h.current.position.x = Math.sin(t * 1.1) * -0.2; tongue.current.scale.z = Math.max(0.05, Math.sin(t * 6) * Math.max(0, Math.sin(t * 1.4))) })
  return <>{S(coil())}<group ref={h} position={[0, 3.15, 0.1]}>{S(cobra())}<Eyes c="#ffd23f" z={0.6} y={0.42} w={0.32} s={0.17} turn={0.55} /><group ref={tongue} position={[0, 0, 0.8]}><M g="cyl" a={[0.02, 0.03, 0.6, 5]} c="#ff4a6a" p={[0, 0, 0.3]} r={[PI / 2, 0, 0]} /></group>
    <Sign text="," w={1} h={1.4} max={1.9} position={[0, -0.6, 0.36]} c="#d6476a" font="display" /></group></>
}

const golem = () => build('golem', k => { const a = '#8c93ac', b = '#a7aec4', d = '#747b95'
  k.raw(moss(sculpt('golembody', [{ s: 'box', p: [0, 2, 0], r: [1.08, 0.85, 0.68], e: 0.2, c: a, t: [0.05, 0, 0.03] }, { s: 'box', p: [0, 1.15, 0], r: [0.72, 0.36, 0.52], e: 0.14, c: d, k: 0.06 }, { s: 'box', p: [0.98, 2.65, 0], r: [0.5, 0.42, 0.55], e: 0.18, t: [0, 0.2, -0.3], c: b, k: 0.05, m: true }, { p: [0, 1.95, 0.72], r: [0.6, 0.42, 0.16], c: '#4a4f68', k: 0.06, cut: true }, { s: 'cap', p: [0.5, 2.55, 0.7], b: [0.95, 1.5, 0.66], r: [0.03, 0.02], c: d, k: 0.02, cut: true }, { s: 'cap', p: [-0.9, 2.3, 0.7], b: [-0.6, 1.3, 0.66], r: [0.035, 0.02], c: d, k: 0.02, cut: true }], 0.07, (x, y, z) => Math.sin(x * 6) * Math.sin(y * 7) * Math.sin(z * 6) * 0.025), '#7cc04e', 0.74), null)
  for (const s of [-1, 1]) { k.raw(sculpt('golemleg', [{ s: 'box', p: [0, 0.75, 0], r: [0.34, 0.3, 0.36], e: 0.1, c: a }, { s: 'box', p: [0, 0.26, 0.1], r: [0.42, 0.28, 0.52], e: 0.12, c: d, k: 0.03 }], 0.07), null, [s * 0.52, 0, 0]) } })
const golemHead = () => sculpt('golemhead', [{ s: 'box', p: [0, 0, 0], r: [0.56, 0.44, 0.48], e: 0.14, c: '#a7aec4' }, { s: 'box', p: [0, 0.26, 0.4], r: [0.6, 0.12, 0.2], e: 0.06, c: '#8c93ac', k: 0.05, t: [0.2, 0, 0] }, { s: 'box', p: [0, -0.32, 0.22], r: [0.46, 0.2, 0.4], e: 0.08, c: '#8c93ac', k: 0.03 }, { p: [0, 0.02, 0.56], r: [0.44, 0.15, 0.14], c: '#3a3f58', k: 0.04, cut: true }, { s: 'cap', p: [0.3, 0.36, -0.05], b: [0.55, 0.85, -0.1], r: [0.14, 0.03], c: '#747b95', k: 0.05, m: true }], 0.05)
const golemArm = () => sculpt('golemarm', [{ s: 'box', p: [0, -0.55, 0], r: [0.26, 0.4, 0.28], e: 0.1, c: '#8c93ac' }, { s: 'box', p: [0, -1.4, 0.06], r: [0.44, 0.52, 0.42], e: 0.14, c: '#a7aec4', k: 0.04 }, ...[-0.27, 0, 0.27].map((x): Blob => ({ s: 'box', p: [x, -1.9, 0.2], r: [0.13, 0.18, 0.24], e: 0.06, c: '#747b95', k: 0.03 }))], 0.06)
function Golem() {
  const a = useRef<THREE.Group>(null!), b = useRef<THREE.Group>(null!), h = useRef<THREE.Group>(null!)
  useFrame(s => { const t = s.clock.elapsedTime * 1.3; a.current.rotation.set(Math.sin(t) * 0.16 - 0.1, 0, -0.16); b.current.rotation.set(-Math.sin(t) * 0.16 - 0.1, 0, 0.16); h.current.position.y = 3.25 + Math.sin(t * 2) * 0.03; h.current.rotation.y = Math.sin(t * 0.5) * 0.15 })
  return <>{S(golem())}<Sign text="y = ?" w={1.1} h={0.6} max={0.56} position={[0, 1.96, 0.66]} c="#ffcf5a" font="display" /><group ref={h}>{S(golemHead())}<Eyes c="#ffb52e" z={0.47} y={0.02} w={0.22} s={0.12} turn={0.1} /></group>
    <group ref={a} position={[-1.35, 2.75, 0.05]}>{S(golemArm())}</group><group ref={b} position={[1.35, 2.75, 0.05]}>{S(golemArm())}</group>
    {[0, 1, 2].map(i => <Bob key={i} position={[[-1.5, 1.6, 0.2][i], 3.9 + i * 0.25, -0.4]} h={0.15} spin={0.6}><M g="dodec" a={[0.17, 0]} c="#8c93ac" flat o={0.015} /></Bob>)}</>
}

/** A moth wing cut from a curved outline, with vein ribs and an eye spot. */
const wing = () => build('mothwing', k => {
  const up = new THREE.Shape(); up.moveTo(0, 0); up.bezierCurveTo(0.5, 1.2, 1.7, 2, 2.35, 1.72); up.bezierCurveTo(2.2, 1.2, 2.3, 0.75, 1.95, 0.35); up.bezierCurveTo(1.4, 0.05, 0.7, -0.2, 0, -0.2)
  const lo = new THREE.Shape(); lo.moveTo(0, 0); lo.bezierCurveTo(0.8, -0.05, 1.6, 0.1, 1.7, -0.5); lo.bezierCurveTo(1.6, -0.9, 1.55, -1.1, 1.25, -1.5); lo.bezierCurveTo(1, -1.2, 0.75, -1.35, 0.5, -1.05); lo.bezierCurveTo(0.2, -0.8, 0.05, -0.5, 0, -0.3)
  for (const [h, z, c, e] of [[up, 0, '#4a3a86', '#a98bf0'], [lo, -0.06, '#372a68', '#8a6ad8']] as const) { const g = new THREE.ShapeGeometry(h, 26).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c), b = new THREE.Color(e), q = new THREE.Color()
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) / 2.4; q.copy(a).lerp(b, Math.min(1, Math.pow(r, 1.6))); q.toArray(col, i * 3); p.setZ(i, z + Math.sin(r * 2.6) * 0.16) } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); k.raw(g, null) }
  const rib = (pts: V3[]) => k.raw(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 14, 0.028, 5), '#241a4a')
  for (const [x, y] of [[2.3, 1.68], [2.1, 1.05], [1.9, 0.4]]) rib([[0.05, 0.05, 0.03], [x * 0.5, y * 0.62, 0.16], [x, y, 0.1]]); for (const [x, y] of [[1.6, -0.55], [1.22, -1.4], [0.55, -1]]) rib([[0.05, -0.1, 0], [x * 0.5, y * 0.4, 0.06], [x, y, 0.06]])
  for (const [x, y, r] of [[1.45, 0.98, 0.36], [1.0, -0.62, 0.26]] as const) { const z = x > 1.2 ? 0.17 : 0.1; k.raw(new THREE.CircleGeometry(r, 22), '#1c1238', [x, y, z]); k.raw(new THREE.CircleGeometry(r * 0.74, 22), '#ffb8f0', [x, y, z + 0.012]); k.raw(new THREE.CircleGeometry(r * 0.46, 20), '#6a3ad0', [x, y, z + 0.024]); k.raw(new THREE.CircleGeometry(r * 0.16, 12), '#ffffff', [x + r * 0.16, y + r * 0.18, z + 0.036]) }
})
const mothBody = () => sculpt('mothbody', [{ p: [0, 0.2, 0], r: [0.4, 0.46, 0.38], c: '#5b4b8a' }, { s: 'cap', p: [0, -0.1, 0], b: [0, -1.35, -0.12], r: [0.32, 0.1], c: '#2b2147', k: 0.1 }, ...[0, 1, 2, 3].map((i): Blob => ({ p: [0, -0.35 - i * 0.26, -0.03 * i], r: [0.35 - i * 0.055, 0.06, 0.35 - i * 0.055], c: '#7a66b8', k: 0.05 })), { p: [0, 0.85, 0.08], r: [0.38, 0.33, 0.35], c: '#3d3166', k: 0.1 }, ...Array.from({ length: 9 }, (_, i): Blob => { const a = i * 0.7; return { s: 'cap', p: [Math.sin(a) * 0.24, 0.52, Math.cos(a) * 0.24], b: [Math.sin(a) * 0.52, 0.34, Math.cos(a) * 0.5], r: [0.13, 0.02], c: '#c9b4ff', k: 0.06 } }),
  { s: 'cap', p: [0.14, 1.1, 0.14], b: [0.5, 1.62, 0.32], r: [0.045, 0.025], c: '#c9b4ff', k: 0.04, m: true }, { s: 'cap', p: [0.5, 1.62, 0.32], b: [0.86, 1.72, 0.4], r: [0.03, 0.012], c: '#c9b4ff', k: 0.03, m: true }], 0.045)
function Moth() {
  const l = useRef<THREE.Group>(null!), r = useRef<THREE.Group>(null!)
  useFrame(s => { const a = Math.sin(s.clock.elapsedTime * 5) * 0.42 - 0.1; l.current.rotation.y = a; r.current.rotation.y = -a })
  return <Bob h={0.25} position={[0, 2.5, 0]}>{S(mothBody(), 0.03)}<Eyes c="#d79bff" y={0.88} z={0.36} w={0.17} s={0.14} turn={0.4} />
    {([[l, -1], [r, 1]] as const).map(([ref, k]) => <group key={k} ref={ref}><group scale={[k, 1, 1]} position={[k * 0.18, 0.3, -0.12]}><Model of={wing()} m={huedTwo} /></group></group>)}
    {Array.from({ length: 7 }, (_, i) => <Bob key={i} position={[Math.sin(i * 2.4) * 1.9, -1.2 + (i % 4) * 0.7, 0.5 + Math.cos(i * 2) * 0.4]} w={1 + i * 0.2} h={0.3}><M g="ball" a={[0.045, 6, 5]} c="#e2c4ff" glow={1.8} /></Bob>)}</Bob>
}

const cloudy = (key: string, seed: number, c: string, d: string) => sculpt('fog' + key, [{ p: [0, 0, 0], r: [1.15, 0.95, 0.85], c }, ...Array.from({ length: 11 }, (_, i): Blob => { const a = i * 2.4 + seed, y = -0.55 + (i / 11) * 1.55, R = 0.95 * Math.cos(y * 0.8); return { p: [Math.cos(a) * R, y, Math.sin(a) * R * 0.72], r: [0.42 + (i % 3) * 0.09, 0.4 + (i % 2) * 0.1, 0.42], c: i % 2 ? c : d, k: 0.12 } }),
  { s: 'cap', p: [0.2, -0.7, 0], b: [-0.35, -1.6, 0.1], r: [0.55, 0.04], c: d, k: 0.3 }, { p: [0, 0.12, 0.98], r: [0.72, 0.3, 0.3], c: '#2a2150', k: 0.15, cut: true }, { p: [0, -0.42, 1.02], r: [0.36, 0.15, 0.3], c: '#2a2150', k: 0.1, cut: true }, { p: [0, 0.12, 0.8], r: [0.74, 0.3, 0.3], c: '#2a2150', paint: 0.14 }, { p: [0, -0.42, 0.82], r: [0.4, 0.17, 0.3], c: '#2a2150', paint: 0.08 }], 0.065)
const Fog = () => <Bob h={0.2} position={[0, 2.1, 0]}>{S(cloudy('a', 0, '#8f82c8', '#6f62ac'))}<Eyes c="#8effd8" z={0.8} y={0.14} w={0.34} s={0.2} turn={0.25} />
  {[-1, 1].map(k => <Bob key={k} h={0.18} w={1.3 + k * 0.2} position={[k * 1.65, -0.3, 0.35]}><group scale={[k, 1, 1]}>{S(sculpt('foghand', [{ p: [0, 0, 0], r: [0.34, 0.3, 0.3], c: '#8f82c8' }, ...[0, 1, 2].map((i): Blob => ({ s: 'cap', p: [0, 0, 0.1], b: [0.05 - i * 0.24, -0.36 + i * 0.05, 0.34], r: [0.13, 0.03], c: '#6f62ac', k: 0.08 }))], 0.05))}</group></Bob>)}
  {([[-0.9, 1.35], [0.2, 1.6], [1.05, 1.15], [-1.3, 0.5]] as const).map(([x, y], i) => <Bob key={i} position={[x, y, 0.4]} h={0.15} w={1 + i * 0.3}><Sign text={'?!~?'[i]} w={0.6} h={0.6} max={0.6} c="#8effd8" font="display" /></Bob>)}</Bob>

const page = () => build('page', k => {
  const g = new THREE.PlaneGeometry(2.4, 3.2, 14, 18), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), c = Math.max(0, x + y - 1.75), b = Math.max(0, -x - y - 1.9); p.setXYZ(i, x - c * 0.35, y - c * 0.35 + Math.sin(x * 9) * (y < -1.55 ? 0.08 : 0), Math.sin(y * 1.5) * 0.14 + Math.cos(x * 1.3) * 0.12 + c * c * 0.9 + b * b * 1.2) } g.computeVertexNormals(); k.raw(g, '#fbf4e4', undefined, undefined, 1, 0.03)
  const at = (x: number, y: number) => Math.sin(y * 1.5) * 0.14 + Math.cos(x * 1.3) * 0.12 + 0.02
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) if (!(i === 3 && j > 3)) { const x = -0.84 + j * 0.28, y = -0.62 - i * 0.24; k.raw(new THREE.PlaneGeometry(0.24, 0.035), '#a8b8d8', [x, y, at(x, y)]) }
  for (const s of [-1, 1]) k.raw(new THREE.CircleGeometry(0.34, 22), '#2a1626', [s * 0.48, 0.72, at(0.48, 0.72) + 0.01], [0, 0, 0], [1, 1.12, 1])
  k.raw(new THREE.CircleGeometry(0.36, 18, PI, PI), '#2a1626', [0, 0.02, at(0, 0) + 0.02], undefined, [1.2, 1.1, 1]); for (let i = 0; i < 5; i++) k.raw(new THREE.CircleGeometry(0.08, 3), '#fbf4e4', [-0.28 + i * 0.14, -0.02, at(0, 0) + 0.04], [0, 0, -PI / 2])
})
const Page = () => <Bob h={0.22} position={[0, 2.5, 0]}><group rotation={[0.05, 0, 0.07]}><Model of={page()} m={huedTwo} /><Eyes c="#ff7a3c" z={0.42} w={0.48} s={0.19} y={0.7} turn={0} />{[-1, 1].map(k => <group key={k} position={[k * 0.48, 1.18, 0.34]} rotation={[0, 0, k * 0.35]}><M g="rbox" a={[0.6, 0.1, 0.05, 2, 0.02]} c="#2a1626" /></group>)}</group>
  {[-1, 1].map(k => <Bob key={k} position={[k * 1.65, -0.2, 0.4]} h={0.16} w={1.5}><group rotation={[0.2, 0, k * -0.6]}><M g="cyl" a={[0.09, 0.09, 1.2, 6]} c="#ffb52e" o={0.015} /><M g="cone" a={[0.09, 0.24, 6]} c="#f2d7ac" p={[0, -0.7, 0]} r={[PI, 0, 0]} /><M g="cone" a={[0.035, 0.09, 6]} c="#2a1626" p={[0, -0.79, 0]} r={[PI, 0, 0]} /><M g="cyl" a={[0.095, 0.095, 0.16, 8]} c="#ff7fa8" p={[0, 0.66, 0]} /></group></Bob>)}
  {[0, 1, 2, 3].map(i => <Bob key={i} position={[Math.cos(i * 1.7) * 1.8, 0.9 + (i % 2) * 0.8, -0.7]} spin={0.8} h={0.2}><M g="plane" a={[0.45, 0.6]} c="#efe4cc" two r={[0.4, i, 0.3]} /></Bob>)}</Bob>

const moonHead = () => sculpt('moonhead', [{ p: [0, 0, 0], r: [1.32, 1.2, 1.1], c: '#3a55a0' }, { p: [0.55, -0.35, 0.35], r: [0.62, 0.5, 0.65], c: '#3a55a0', k: 0.25, m: true }, { s: 'cap', p: [0.75, 0.6, -0.05], b: [1.15, 1.85, -0.1], r: [0.52, 0.04], c: '#2c4286', k: 0.14, m: true, sq: [1, 1, 0.6] }, { s: 'cap', p: [0.82, 0.9, 0.32], b: [1.08, 1.6, 0.16], r: [0.26, 0.03], c: '#9fc0ff', k: 0.06, m: true, cut: true }, { p: [0, -0.42, 0.95], r: [0.42, 0.28, 0.34], c: '#8fb0f0', k: 0.12 }, { p: [0.18, -0.48, 1.2], r: [0.2, 0.15, 0.14], c: '#b8d0ff', k: 0.06, m: true }, { p: [0, -0.7, 0.98], r: [0.3, 0.1, 0.2], c: '#1b2550', k: 0.05, cut: true },
  { p: [0.45, 0.12, 1.05], r: [0.4, 0.28, 0.24], c: '#2c4286', k: 0.1, m: true, cut: true }, ...([[-0.7, 0.55, 0.75, 0.2], [0.2, 0.75, 0.85, 0.15], [-0.95, -0.2, 0.62, 0.13], [0.92, 0.35, 0.65, 0.12]] as const).map(([x, y, z, r]): Blob => ({ p: [x, y, z], r: [r, r, r], c: '#2c4286', k: 0.05, cut: true })), ...([[-0.7, 0.55, 0.75, 0.2], [0.2, 0.75, 0.85, 0.15], [-0.95, -0.2, 0.62, 0.13], [0.92, 0.35, 0.65, 0.12]] as const).map(([x, y, z, r]): Blob => ({ p: [x, y, z], r: [r, r, r], c: '#22366e', paint: 0.05 })), { p: [0, 0.35, 0.95], r: [0.16, 0.7, 0.5], c: '#6f93e6', paint: 0.18 },
  { s: 'cap', p: [0.9, -0.5, 0.5], b: [1.55, -0.85, 0.35], r: [0.3, 0.03], c: '#2c4286', k: 0.12, m: true }, { s: 'cap', p: [0.17, -0.68, 1.12], b: [0.16, -0.98, 1.14], r: [0.06, 0.005], c: '#ffffff', k: 0.01, m: true }], 0.065)
const Moon = () => <Bob h={0.18} position={[0, 2.35, 0]}>{S(moonHead(), 0.04)}<Eyes c="#ffe27a" z={0.98} y={0.12} w={0.43} s={0.26} turn={0.3} /><M g="ball" a={[0.1, 12, 10]} c="#ff9ac0" p={[0, -0.28, 1.3]} s={[1.3, 0.8, 0.7]} />
  <group rotation={[0, 0, 0.5]}><group position={[0, 1.35, 0.5]}><mesh geometry={build('horn', k => k.raw(new THREE.TorusGeometry(0.34, 0.1, 8, 24, PI * 1.2), '#fff0b0', undefined, [0, 0, -1.9]))} material={gem} raycast={() => null} /></group></group>
  <M g="torus" a={[2.05, 0.05, 8, 60]} c="#9fd0ff" glow={1.5} r={[1.35, 0.25, 0]} /><M g="torus" a={[2.3, 0.022, 6, 60]} c="#ffe27a" glow={1.4} r={[1.35, 0.25, 0]} />{[0, 1, 2, 3, 4].map(i => <Bob key={i} position={[Math.cos(i * 1.3) * 2.15, 0.2 + Math.sin(i * 1.9) * 1.1, Math.sin(i * 1.3) * 0.8]} spin={1} h={0.12}><M g="oct" a={[0.12, 0]} c="#fff0b0" glow={1.7} s={[0.6, 1.4, 0.6]} /></Bob>)}</Bob>

const bell = () => build('bell', k => {
  const prof = [[0.12, 0.02], [0.42, 0], [0.62, -0.14], [0.72, -0.4], [0.76, -0.9], [0.86, -1.4], [1.08, -1.8], [1.4, -2.06], [1.45, -2.2], [1.36, -2.24], [1.2, -2.1], [0.9, -1.8]].reverse().map(([x, y]) => new THREE.Vector2(x, y)); k.raw(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(44), 40), '#d69a3e', undefined, undefined, 1, 0.04)
  for (const [r, y, w] of [[0.77, -0.52, 0.05], [0.8, -0.64, 0.03], [1.1, -1.82, 0.06], [1.46, -2.18, 0.07]]) k.raw(new THREE.TorusGeometry(r, w, 8, 40), '#ffd98a', [0, y, 0], [PI / 2, 0, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.raw(flat(new THREE.OctahedronGeometry(0.09)), '#fff0b0', [Math.sin(a) * 1.24, -1.95, Math.cos(a) * 1.24], [0, a, 0], [0.7, 1.3, 0.5]) }
  k.raw(new THREE.TorusGeometry(0.2, 0.08, 8, 20), '#b0762c', [0, 0.16, 0]); k.raw(new THREE.CircleGeometry(0.42, 20, PI, PI), '#3a1a20', [0, -1.22, 0.86], [-0.2, 0, 0], [1.1, 0.7, 1]); for (let i = 0; i < 6; i++) k.raw(new THREE.CircleGeometry(0.085, 3), '#fff0d0', [-0.35 + i * 0.14, -1.24, 0.9], [-0.2, 0, -PI / 2]); for (const [x, y, q] of [[0.52, -1.42, 0.5], [0.6, -1.56, -0.7], [0.56, -1.72, 0.5]]) k.block(0.04, 0.24, 0.04, '#3a1a20', [x, y, 0.82 - y * 0.14 - 0.1], [-0.3, 0.3, q], 0)
})
const frame = () => build('bellframe', k => { for (const s of [-1, 1]) { k.block(0.34, 4.7, 0.34, '#8a5638', [s * 2, 2.35, -0.3], [0, 0, s * 0.05]); k.block(0.7, 0.3, 1.3, '#6b4630', [s * 2.08, 0.15, -0.3]); k.block(0.22, 1.3, 0.22, '#a06a42', [s * 1.6, 4.25, -0.3], [0, 0, s * 0.85]); for (const y of [0.5, 4.3]) k.block(0.42, 0.14, 0.42, '#ffcf4a', [s * (2 + (2.35 - y) * -0.05), y, -0.3]) } k.block(4.9, 0.36, 0.42, '#a06a42', [0, 4.72, -0.3]); for (const s of [-1, 1]) k.block(1.3, 0.16, 0.7, '#7a3448', [s * 1.55, 5.05, -0.3], [0, 0, -s * 0.16]).block(1.5, 0.16, 0.7, '#7a3448', [s * 0.62, 5.24, -0.3], [0, 0, -s * 0.12]) })
function Bell() { const ref = useRef<THREE.Group>(null!), c = useRef<THREE.Group>(null!); useFrame(s => { const t = s.clock.elapsedTime * 1.8; ref.current.rotation.z = Math.sin(t) * 0.17; c.current.rotation.z = Math.sin(t - 0.7) * 0.22 })
  return <>{S(frame(), 0.03)}<group ref={ref} position={[0, 4.38, 0]}>{S(bell(), 0.035)}<Eyes c="#ff5a4d" y={-0.82} z={0.78} w={0.32} s={0.22} turn={0.4} /><group ref={c} position={[0, -1.4, 0]}><M g="cyl" a={[0.06, 0.06, 1, 8]} c="#8a5638" p={[0, -0.45, 0]} /><M g="ball" a={[0.27, 18, 14]} c="#b0762c" p={[0, -1.05, 0]} o={0.02} /></group></group></> }

const clutter = () => build('clutter', k => {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry: number, rz: number) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)), at = (a: V3): V3 => { const v = new THREE.Vector3(...a).applyMatrix4(m); return [v.x + x, v.y + y, v.z + z] }, r: V3 = [0, ry, rz]; k.block(w, h, d, c, [x, y, z], r); k.block(w + 0.03, h * 0.94, 0.2, '#f3dfb4', at([0.2, 0, 0]), r, 0); k.block(w + 0.08, 0.1, d + 0.08, '#fff1d4', at([0, h / 2 - 0.04, 0]), r) }
  box(0, 0.6, 0, 2.5, 1.2, 1.9, '#b57a4a', 0.15, 0); box(-0.25, 1.68, 0.05, 2, 0.95, 1.6, '#5f8fc8', -0.2, 0.05); box(0.2, 2.65, 0, 1.75, 1, 1.4, '#d8604a', 0.2, -0.05); box(-0.12, 3.5, 0, 1.15, 0.72, 1, '#e8b050', -0.3, 0.06)
  k.add('cyl', [0.06, 0.1, 0.5, 8], '#8a5638', [-0.15, 4.05, 0]); k.add('cone', [0.5, 0.52, 16, 1, 1] as number[], '#5fc07a', [-0.15, 4.45, 0], [0, 0, 0.18]); k.add('ball', [0.28, 14, 10], '#ff8fb4', [0.95, 1.4, 0.95]).add('ball', [0.18, 12, 10], '#62b8ff', [-1.35, 0.2, 1]); k.add('cyl', [0.3, 0.22, 0.4, 14], '#fff1d4', [-1.55, 0.2, 0.2], [0, 0, 1.3]); for (let i = 0; i < 4; i++) k.block(0.75 - i * 0.05, 0.13, 0.55, ['#7c5cd6', '#ffb52e', '#3fae6a', '#d6476a'][i], [1.55, 0.08 + i * 0.14, 0.75], [0, i * 0.4, 0]); k.raw(new THREE.TorusGeometry(0.34, 0.05, 8, 22), '#c9cede', [1.05, 3.05, 0.4], [0.3, 0.9, 0])
})
const Clutter = () => <>{S(clutter(), 0.03)}<group position={[0.2, 2.68, 0]} rotation={[0, 0.2, -0.05]}><Eyes c="#ffe27a" z={0.74} w={0.4} s={0.25} turn={0} /></group><group position={[-0.25, 1.7, 0]} rotation={[0, -0.2, 0.05]}><M g="rbox" a={[1.3, 0.4, 0.12, 2, 0.06]} c="#2a1626" p={[0.05, 0, 0.82]} />{[0, 1, 2, 3, 4].map(i => <M key={i} g="cone" a={[0.1, 0.24, 4]} c="#fff1d4" p={[-0.43 + i * 0.24, 0.09, 0.88]} r={[PI, 0, 0]} />)}</group>
  {[-1, 1].map(k => <Bob key={k} position={[k * 1.45, 2.1, 0.35]} h={0.12} w={1.4 + k * 0.2}><group scale={[k, 1, 1]}>{S(sculpt('sockarm', [{ s: 'cap', p: [0, 0, 0], b: [0.55, 0.25, 0.1], r: [0.17, 0.17], c: '#d6476a' }, { s: 'cap', p: [0.55, 0.25, 0.1], b: [0.75, 0.75, 0.2], r: [0.17, 0.2], c: '#d6476a', k: 0.08 }, { p: [0.77, 0.85, 0.22], r: [0.25, 0.27, 0.23], c: '#fff1d4', k: 0.03 }, { s: 'cap', p: [0.62, 0.8, 0.3], b: [0.44, 0.92, 0.36], r: [0.09, 0.08], c: '#fff1d4', k: 0.04 }, ...[0.12, 0.36].map((x): Blob => ({ p: [x, 0.05 + x * 0.42, 0.02 + x * 0.18], r: [0.055, 0.24, 0.24], c: '#fff1d4', paint: 0.02 }))], 0.045), 0.025)}</group></Bob>)}</>

const PIP: Record<number, [number, number][]> = { 2: [[-1, 1], [1, -1]], 4: [[-1, 1], [1, -1], [-1, -1], [1, 1]], 5: [[-1, 1], [1, -1], [-1, -1], [1, 1], [0, 0]] }
const die = (c: string, dot: string, face: boolean) => build('die' + c + face, k => { const b: Blob[] = [{ s: 'box', p: [0, 0, 0], r: [1.1, 1.1, 1.1], e: 0.3, c }, { p: [0, 0, 0], r: [1.52, 1.52, 1.52], c, k: 0.1 }]
  const d = (p: V3, r = 0.2) => { b.push({ p, r: [r, r, r], c: dot, k: 0.02, cut: true }, { p, r: [r, r, r], c: dot, paint: 0.02 }) }; b.splice(1, 1)
  for (const [x, y] of PIP[5]) d([1.12, y * 0.52, x * 0.52]); for (const [x, y] of PIP[4]) d([-1.12, y * 0.5, x * 0.5]); for (const [x, y] of PIP[2]) d([x * 0.5, 1.12, y * 0.5]); if (!face) for (const [x, y] of PIP[4]) d([x * 0.5, y * 0.5, 1.12])
  if (face) b.push({ p: [0.45, 0.2, 1.12], r: [0.42, 0.34, 0.12], c: dot, k: 0.05, cut: true, m: true }, { p: [0.45, 0.2, 1.05], r: [0.42, 0.34, 0.12], c: dot, paint: 0.04, m: true }, { s: 'cap', p: [-0.55, -0.42, 1.12], b: [0.55, -0.6, 1.12], r: [0.13, 0.19], c: '#7a1f3a', k: 0.04, cut: true }, { s: 'cap', p: [-0.55, -0.42, 1.05], b: [0.55, -0.6, 1.05], r: [0.14, 0.2], c: '#5a1830', paint: 0.04 }, { s: 'cap', p: [0.12, 0.62, 1.05], b: [0.85, 0.82, 1.02], r: [0.1, 0.07], c: '#d9cfe4', k: 0.05, m: true })
  k.raw(sculpt('die' + face, b, face ? 0.05 : 0.09), null) })
const Dice = () => <Bob h={0.2} position={[0, 2.3, 0]}><group rotation={[0.1, 0.3, 0.12]}>{S(die('#fbf6ff', '#3a2050', true), 0.04)}<Eyes c="#ff4a7a" z={1.04} y={0.2} w={0.45} s={0.27} turn={0} />{[-0.3, -0.05, 0.2].map(x => <M key={x} g="cone" a={[0.08, 0.2, 4]} c="#ffffff" p={[x, -0.4 - x * 0.12, 1.08]} r={[PI, 0, 0]} />)}</group>
  {[0, 1, 2, 3].map(i => <Bob key={i} position={[Math.cos(i * 1.57 + 0.6) * 2.1, -0.7 + i * 0.55, Math.sin(i * 1.57 + 0.6) * 1]} spin={1.4} h={0.2} w={1 + i * 0.2}><group scale={0.24} rotation={[0.5, 0, 0.6]}>{S(die(['#ff6b5e', '#4fa8ff', '#ffcf4a', '#5fc07a'][i], '#ffffff', false), 0.08)}</group></Bob>)}</Bob>

const spider = () => sculpt('spider', [{ p: [0, 0.25, -0.75], r: [0.98, 0.85, 1.05], c: '#4a3f8c' }, { p: [0, 0, 0.42], r: [0.62, 0.5, 0.58], c: '#5f53ac', k: 0.12 }, { p: [0.17, -0.3, 0.92], r: [0.14, 0.2, 0.14], c: '#372d70', k: 0.05, m: true }, { s: 'cap', p: [0.17, -0.42, 0.98], b: [0.1, -0.72, 1], r: [0.07, 0.008], c: '#e6fbff', k: 0.01, m: true }, { p: [0, 0.9, -0.75], r: [0.3, 0.35, 0.35], c: '#ffd98a', paint: 0.05 }, { p: [0, 0.7, -0.15], r: [0.18, 0.25, 0.3], c: '#ffd98a', paint: 0.05 }, { p: [0.6, 0.62, -0.6], r: [0.18, 0.3, 0.3], c: '#8effd8', paint: 0.05, m: true }], 0.06)
const spiderLeg = () => sculpt('spiderleg', [{ s: 'cap', p: [0, 0, 0], b: [0.95, 0.95, 0], r: [0.13, 0.09], c: '#5f53ac' }, { s: 'cap', p: [0.95, 0.95, 0], b: [1.75, 0.2, 0], r: [0.1, 0.065], c: '#4a3f8c', k: 0.03 }, { s: 'cap', p: [1.75, 0.2, 0], b: [2.1, -1.3, 0], r: [0.075, 0.015], c: '#372d70', k: 0.02 }, { p: [0.95, 0.95, 0], r: [0.13, 0.13, 0.13], c: '#8effd8', k: 0.02 }], 0.045)
const net = () => build('net', k => { const n = 10, P = (r: number, i: number) => new THREE.Vector3(Math.cos(i / n * PI * 2) * r, Math.sin(i / n * PI * 2) * r, 0); for (let i = 0; i < n; i++) { k.raw(new THREE.TubeGeometry(new THREE.LineCurve3(P(0.1, i), P(3, i)), 1, 0.016, 4), '#dff6ff'); for (const r of [0.8, 1.4, 2, 2.6]) { const a = P(r, i), b = P(r, i + 1), m = a.clone().add(b).multiplyScalar(0.46); k.raw(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 5, 0.014, 4), '#dff6ff') } } })
function Web() { const legs = useRef<THREE.Group>(null!); useFrame(s => legs.current.children.forEach((g, i) => { g.rotation.z = Math.sin(s.clock.elapsedTime * 2 + i * 1.3) * 0.07 }))
  return <><Bob h={0.1} position={[0, 1.55, 0.2]}>{S(spider())}<Eyes c="#8effd8" z={0.9} y={0.12} w={0.2} s={0.15} turn={0.35} /><Eyes c="#8effd8" z={0.75} y={0.38} w={0.36} s={0.08} turn={0.6} /><group ref={legs}>{[-1, 1].flatMap(k => [0, 1, 2, 3].map(j => <group key={k + '' + j}><group position={[k * 0.42, 0, 0.62 - j * 0.24]} rotation={[0, k * (-0.75 + j * 0.5), 0]} scale={[k, 1, 1]}>{S(spiderLeg(), 0.022)}</group></group>))}</group></Bob>
    <group position={[0, 2.9, -1.6]}><mesh geometry={net()} material={glowing('#c8ecff', 1.05)} raycast={() => null} />{[0, 1, 2, 3, 4, 5].map(i => <M key={i} g="ball" a={[0.055, 8, 6]} c="#ffffff" glow={1.7} p={[Math.cos(i * 1.9) * (1 + (i % 3) * 0.6), Math.sin(i * 1.9) * (1 + (i % 3) * 0.6), 0.03]} />)}</group></> }

const mask = (sad: boolean) => { const c = sad ? '#4a4286' : '#fff6e6', d = sad ? '#ff9a6b' : '#2f7fe0', k = sad ? -1 : 1; return sculpt('mask' + sad, [{ p: [0, 0, 0], r: [0.98, 1.28, 0.55], c }, { p: [0, 0, -0.42], r: [0.95, 1.3, 0.5], c, k: 0.08, cut: true }, { s: 'cap', p: [0, 0.3, 0.5], b: [0, -0.18, 0.68], r: [0.08, 0.12], c, k: 0.12 }, { p: [0.42, -0.2, 0.32], r: [0.28, 0.22, 0.2], c, k: 0.14, m: true }, { p: [0.4, 0.28, 0.5], r: [0.29, 0.2, 0.3], c: '#241430', k: 0.05, m: true, cut: true }, { p: [0.4, 0.28, 0.36], r: [0.3, 0.21, 0.3], c: '#241430', paint: 0.03, m: true },
  ...[-3, -2, -1, 0, 1, 2].map((i): Blob => ({ s: 'cap', p: [(i / 3) * 0.46, -0.62 + k * (i * i) / 9 * 0.2, 0.55], b: [((i + 1) / 3) * 0.46, -0.62 + k * ((i + 1) ** 2) / 9 * 0.2, 0.55], r: [0.12, 0.12], c: '#241430', k: 0.03, cut: true })), ...[-3, -2, -1, 0, 1, 2].map((i): Blob => ({ s: 'cap', p: [(i / 3) * 0.46, -0.62 + k * (i * i) / 9 * 0.2, 0.42], b: [((i + 1) / 3) * 0.46, -0.62 + k * ((i + 1) ** 2) / 9 * 0.2, 0.42], r: [0.14, 0.14], c: '#241430', paint: 0.03 })),
  { s: 'cap', p: [0.2, 0.58, 0.48], b: [0.66, 0.58 + (sad ? -0.14 : 0.14), 0.34], r: [0.07, 0.04], c: d, k: 0.03, m: true }, ...[-2, -1, 0, 1, 2].map((i): Blob => ({ s: 'cap', p: [i * 0.32, 1.02 - Math.abs(i) * 0.14, 0.05], b: [i * 0.5, 1.78 - Math.abs(i) * 0.24, -0.05], r: [0.17, 0.02], c: d, k: 0.05 })), { p: [0.62, -0.12, 0.34], r: [0.15, 0.13, 0.2], c: d, paint: 0.05, m: true }], 0.05) }
const Twins = () => <>{([[-1, false, '#5fb4ff', 0.25], [1, true, '#ffb07a', -0.15]] as const).map(([k, sad, e, z]) => <Bob key={k} h={0.18} w={1.4 + k * 0.2} position={[k * 1.05, 2.5 + k * 0.15, z]}><group rotation={[0, -k * 0.3, -k * 0.1]}>{S(mask(sad))}<Eyes c={e} z={0.26} y={0.28} w={0.4} s={0.17} turn={0.1} />
  {[-1, 1].map(q => <Ribbon key={q} x={q * 0.9} c={e} d={k * 0.7 + q} />)}</group></Bob>)}</>
function Ribbon({ x, c, d }: { x: number; c: string; d: number }) {
  const ref = useRef<THREE.Mesh>(null!), g = useMemo(() => { const p = new THREE.PlaneGeometry(0.2, 1, 1, 12); p.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: p.attributes.position.count }, () => new THREE.Color(c).toArray()).flat(), 3)); return p }, [c])
  useFrame(s => { const p = g.attributes.position, t = s.clock.elapsedTime * 2.4 + d; for (let i = 0; i < p.count; i++) { const v = Math.floor(i / 2) / 12; p.setXYZ(i, (i % 2 - 0.5) * 0.2 * (1 - v * 0.5) + Math.sin(v * 5 - t) * 0.16 * v + x * v * 0.35, -v * 1.9, Math.cos(v * 4 - t) * 0.2 * v) } p.needsUpdate = true; g.computeVertexNormals() })
  return <mesh ref={ref} geometry={g} material={huedTwo} position={[x, 0.1, -0.1]} frustumCulled={false} raycast={() => null} />
}

const kraken = () => sculpt('kraken', [{ p: [0, 0.35, -0.12], r: [1.12, 1.3, 1.05], c: '#cf5f86' }, { p: [0, -0.62, 0.1], r: [0.88, 0.62, 0.85], c: '#cf5f86', k: 0.25 }, { s: 'cap', p: [0, 1.2, -0.3], b: [0.1, 2, -0.7], r: [0.7, 0.12], c: '#b64a74', k: 0.35 }, { s: 'cap', p: [0.8, 0.95, -0.35], b: [1.5, 1.45, -0.6], r: [0.3, 0.05], c: '#b64a74', k: 0.2, m: true, sq: [1, 1, 0.5] }, { p: [0.45, -0.18, 0.88], r: [0.36, 0.32, 0.26], c: '#8a3258', k: 0.1, m: true, cut: true }, { s: 'cap', p: [0.12, 0.16, 0.98], b: [0.78, 0.3, 0.72], r: [0.13, 0.09], c: '#b64a74', k: 0.08, m: true }, { p: [0.45, -0.18, 0.75], r: [0.4, 0.34, 0.3], c: '#7a2a4e', paint: 0.08, m: true },
  ...([[-0.45, 1.05, 0.62, 0.17], [0.3, 1.25, 0.55, 0.13], [0, 0.72, 0.92, 0.12], [0.7, 0.75, 0.55, 0.15], [-0.75, 0.6, 0.62, 0.11]] as const).flatMap(([x, y, z, r]): Blob[] => [{ p: [x, y, z], r: [r, r, r * 0.7], c: '#ffb0c4', k: 0.05 }]), { p: [0, -0.72, 0.8], r: [0.7, 0.34, 0.5], c: '#ffb0c4', paint: 0.18 }, { p: [0, -0.7, 0.98], r: [0.2, 0.14, 0.2], c: '#3a1430', k: 0.05, cut: true }], 0.065)
const arm = (v: number) => sculpt('tentacle' + v, [...Array.from({ length: 9 }, (_, i): Blob => { const f = (q: number): V3 => { const u = q / 9; return [0.5 + u * 1.75, 0.55 + Math.sin(u * 4.4 + v) * 0.42 - u * 0.1 + u * u * u * (v ? 1 : 0.7), Math.sin(u * 5 + v * 2) * 0.22] }; return { s: 'cap', p: f(i), b: f(i + 1), r: [0.34 - i * 0.032, 0.34 - (i + 1) * 0.032], c: i % 2 ? '#cf5f86' : '#b64a74', k: 0.05 } }),
  ...[1, 2, 3, 4, 5, 6, 7].map((i): Blob => { const u = i / 9; return { p: [0.5 + u * 1.75, 0.55 + Math.sin(u * 4.4 + v) * 0.42 - u * 0.1 + u * u * u * (v ? 1 : 0.7) - 0.1, Math.sin(u * 5 + v * 2) * 0.22 + 0.3 - u * 0.2], r: [0.09, 0.09, 0.08], c: '#ffd0dc', k: 0.02 } })], 0.055)
function Kraken() { const ref = useRef<THREE.Group>(null!); useFrame(s => ref.current.children.forEach((g, i) => { const t = s.clock.elapsedTime * 1.5 + i * 0.9; g.rotation.z = Math.sin(t) * 0.14; g.rotation.y = -(i / 8) * PI * 2 - 0.2 + Math.cos(t * 0.8) * 0.12 }))
  return <><Bob h={0.12} position={[0, 1.95, 0]}>{S(kraken(), 0.04)}<Eyes c="#ffe27a" z={0.78} y={-0.16} w={0.45} s={0.27} turn={0.4} /></Bob><group ref={ref}>{Array.from({ length: 8 }, (_, i) => <group key={i}>{S(arm(i % 2), 0.03)}</group>)}</group>
    <M g="ring" a={[1.9, 2.05, 48]} c="#8fe0ff" glow={1.2} op={0.6} p={[0, 0.03, 0]} r={[-PI / 2, 0, 0]} /><M g="ring" a={[2.4, 2.48, 48]} c="#8fe0ff" glow={1.2} op={0.4} p={[0, 0.03, 0]} r={[-PI / 2, 0, 0]} /></> }

const boiler = () => build('boiler', k => {
  k.raw(new THREE.CylinderGeometry(1.25, 1.25, 2.6, 28), '#c8573f', [0, 0, 0], [PI / 2, 0, 0], 1, 0.03); for (const z of [-1.1, -0.2, 0.9]) k.raw(new THREE.TorusGeometry(1.27, 0.09, 8, 36), '#ffcf4a', [0, 0, z]); k.raw(new THREE.CylinderGeometry(1.12, 1.2, 0.2, 28), '#4a3a56', [0, 0, 1.38], [PI / 2, 0, 0])
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.add('ball', [0.075, 8, 6], '#ffe9a8', [Math.sin(a) * 1.02, Math.cos(a) * 1.02, 1.5]) }
  k.add('cyl', [0.3, 0.38, 1.1, 16], '#4a3a56', [0, 1.65, 0.5]).add('cyl', [0.52, 0.32, 0.34, 16], '#ffcf4a', [0, 2.3, 0.5]); k.add('ball', [0.45, 18, 12], '#ffcf4a', [0, 1.2, -0.6]); k.block(0.12, 0.5, 0.12, '#ffe9a8', [0, 1.75, -0.6])
  k.block(2.2, 0.35, 3, '#5b4a6a', [0, -1.25, 0]); k.raw(new THREE.CircleGeometry(0.62, 24, PI, PI), '#2a1020', [0, -0.28, 1.5], [0, 0, 0], [1, 0.95, 1]); for (let i = 0; i < 5; i++) k.block(0.07, 0.62 - Math.abs(i - 2) * 0.13, 0.08, '#ffcf4a', [-0.4 + i * 0.2, -0.56 + Math.abs(i - 2) * 0.06, 1.55], [0, 0, 0], 0)
})
const cog = () => build('cog', k => { k.raw(new THREE.TorusGeometry(0.62, 0.15, 8, 28), '#e0a040'); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.block(0.24, 0.26, 0.26, '#ffcf4a', [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0], [0, 0, a]) } for (let i = 0; i < 3; i++) k.block(1.2, 0.12, 0.12, '#b0762c', [0, 0, 0], [0, 0, i * PI / 3]); k.add('ball', [0.2, 12, 10], '#fff1d4', [0, 0, 0.06]) })
function Engine() {
  const cogs = useRef<THREE.Group>(null!), body = useRef<THREE.Group>(null!), puff = useRef<THREE.Group>(null!)
  useFrame(s => { const t = s.clock.elapsedTime; body.current.position.y = 1.95 + Math.abs(Math.sin(t * 5)) * 0.07; body.current.rotation.z = Math.sin(t * 5) * 0.025; cogs.current.children.forEach((g, i) => { g.rotation.z = t * (i % 2 ? -1.8 : 1.8) + (i % 2) * 0.31 }); puff.current.children.forEach((g, i) => { const u = (t * 0.45 + i / 4) % 1; g.position.set(Math.sin(u * 4 + i) * 0.25, 2.6 + u * 1.9, 0.5); g.scale.setScalar(0.25 + Math.sin(u * PI) * 0.8) }) })
  return <><group ref={body} rotation={[0, -0.25, 0]}>{S(boiler())}<Eyes c="#ffb04a" z={1.58} y={0.3} w={0.44} s={0.29} turn={0} /><M g="ball" a={[0.4, 14, 10]} c="#ff8a3a" glow={1.7} p={[0, -0.5, 1.5]} s={[1.1, 0.6, 0.12]} /><group ref={puff}>{[0, 1, 2, 3].map(i => <M key={i} g="ball" a={[0.36, 12, 10]} c="#fff4ea" />)}</group></group>
    <group ref={cogs}>{([[-1.55, 0.95, 0.75], [1.55, 0.95, 0.75], [-1.6, 0.95, -0.95], [1.6, 0.95, -0.95]] as V3[]).map((p, i) => <group key={i} position={p}>{S(cog(), 0.03)}</group>)}</group></>
}

const blot = () => sculpt('blot', [{ p: [0, 0, 0], r: [1.35, 1.15, 1.1], c: '#3b2a78' }, { p: [0, -0.95, 0.05], r: [1.85, 0.4, 1.45], c: '#2c1f60', k: 0.45 }, { s: 'cap', p: [0, 0.8, 0], b: [0.35, 1.75, -0.1], r: [0.6, 0.1], c: '#4a37a0', k: 0.4 }, { s: 'cap', p: [1, 0, 0.1], b: [1.95, 0.35, 0.3], r: [0.36, 0.2], c: '#3b2a78', k: 0.25, m: true }, { p: [2.02, 0.4, 0.32], r: [0.28, 0.26, 0.26], c: '#4a37a0', k: 0.12, m: true },
  { p: [0, -0.32, 1.12], r: [0.56, 0.3, 0.3], c: '#160c38', k: 0.08, cut: true }, { p: [0, -0.32, 0.98], r: [0.6, 0.34, 0.3], c: '#160c38', paint: 0.06 }, ...([[-0.75, 0.62, 0.62, 0.26], [0.35, 0.95, 0.6, 0.16], [0.9, -0.35, 0.78, 0.2]] as const).map(([x, y, z, r]): Blob => ({ p: [x, y, z], r: [r, r, r], c: '#7d6bea', paint: 0.1 })), ...([[-1.35, -1.05, 0.95, 0.3], [1.5, -1.1, 0.7, 0.24], [0.4, -1.15, 1.4, 0.26]] as const).map(([x, y, z, r]): Blob => ({ p: [x, y, z], r: [r, r * 0.6, r], c: '#2c1f60', k: 0.25 }))], 0.06)
const quill = () => build('quill', k => { k.add('cyl', [0.05, 0.03, 2, 8], '#fff1d4', [0, 0, 0]); k.add('cone', [0.07, 0.3, 8], '#ffcf4a', [0, -1.12, 0], [PI, 0, 0]); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) k.block(0.5 - Math.abs(i - 4) * 0.05, 0.13, 0.05, i % 3 ? '#ff8a6a' : '#ffd0a0', [q * 0.2, 0.05 + i * 0.12, 0], [0, 0, q * 0.6], 0.05) })
function Blotch() {
  const ref = useRef<THREE.Group>(null!), q = useRef<THREE.Group>(null!)
  useFrame(s => { const t = s.clock.elapsedTime * 2.2; ref.current.scale.set(1 + Math.sin(t) * 0.035, 1 - Math.sin(t) * 0.05, 1 + Math.sin(t) * 0.035); q.current.children.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(t * 0.8 + i) * 0.14); g.position.y = 2.35 + Math.sin(t + i * 2) * 0.12 }) })
  return <><group ref={ref} position={[0, 1.35, 0]}>{S(blot(), 0.04)}<Eyes c="#9dffea" z={0.98} y={0.3} w={0.42} s={0.27} turn={0.25} />{[-0.3, -0.1, 0.1, 0.3].map(x => <M key={x} g="cone" a={[0.07, 0.2, 4]} c="#e8e0ff" p={[x, -0.16, 1.12]} r={[PI, 0, 0]} />)}</group>
    <group ref={q}>{[-1, 1].map(k => <group key={k} position={[k * 2.1, 2.35, 0.35]}>{S(quill(), 0.02)}</group>)}</group><M g="ring" a={[1.9, 2.35, 40]} c="#2c1f60" op={0.75} p={[0, 0.03, 0.2]} r={[-PI / 2, 0, 0]} /></>
}
const owl = () => sculpt('owl', [{ p: [0, 0, 0], r: [1.05, 1.3, 0.95], c: '#a8743f' }, { p: [0, 1.25, 0.12], r: [1, 0.78, 0.85], c: '#b9834a', k: 0.25 }, { p: [0, -0.1, 0.55], r: [0.76, 0.95, 0.55], c: '#ffe6b8', paint: 0.12 }, ...[0, 1, 2].flatMap(r => [-1, 0, 1].map((q): Blob => ({ p: [q * 0.36 + (r % 2) * 0.16, 0.42 - r * 0.42, 0.95 - r * 0.04], r: [0.13, 0.1, 0.16], c: '#c98a4a', paint: 0.03 }))), { p: [0.42, 1.32, 0.78], r: [0.47, 0.47, 0.32], c: '#fff1d4', k: 0.06, m: true }, { s: 'cap', p: [0.55, 1.8, 0.1], b: [0.95, 2.45, -0.05], r: [0.32, 0.05], c: '#7a4e2a', k: 0.16, m: true }, { s: 'cap', p: [0, 1.2, 1.05], b: [0, 0.86, 1.28], r: [0.16, 0.03], c: '#ffb52e', k: 0.03 }, { s: 'cap', p: [0.12, 1.72, 0.92], b: [0.85, 1.95, 0.65], r: [0.13, 0.09], c: '#7a4e2a', k: 0.06, m: true }, { p: [0.45, -1.28, 0.55], r: [0.3, 0.13, 0.36], c: '#ffb52e', k: 0.05, m: true }], 0.055)
const owlWing = () => sculpt('owlwing', [{ s: 'cap', p: [0, 0, 0], b: [1.1, 0.35, -0.1], r: [0.3, 0.2], c: '#7a4e2a', sq: [1, 1, 0.6] }, ...[0, 1, 2, 3, 4].map((i): Blob => ({ s: 'cap', p: [0.25 + i * 0.24, 0.02 + i * 0.07, 0], b: [0.35 + i * 0.36, -1.15 + i * 0.22, -0.05], r: [0.19, 0.1], c: i % 2 ? '#a8743f' : '#8a5a30', k: 0.05, sq: [1, 1, 0.55] }))], 0.05)
function Owl() {
  const w = useRef<THREE.Group>(null!), ring = useRef<THREE.Group>(null!)
  useFrame(s => { const t = s.clock.elapsedTime; w.current.children.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * (0.1 + Math.sin(t * 2.4) * 0.3) }); ring.current.rotation.z = t * 0.25 })
  return <Bob h={0.14} position={[0, 2, 0]}>{S(owl(), 0.04)}<Eyes c="#ffd24a" z={1.02} y={1.32} w={0.42} s={0.3} turn={0.12} />
    <group ref={w}>{[-1, 1].map(k => <group key={k} position={[k * 0.85, 0.55, -0.05]}><group scale={[k, 1, 1]}>{S(owlWing(), 0.03)}</group></group>)}</group>
    <group position={[0, 0.7, -0.95]} ref={ring}><M g="torus" a={[2.25, 0.09, 8, 60]} c="#ffcf4a" o={0.02} />{Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2, big = i % 6 === 0; return <M key={i} a={[big ? 0.12 : 0.06, big ? 0.42 : 0.24, 0.06]} c={big ? '#ff8a5a' : '#ffe9a8'} p={[Math.sin(a) * 2.05, Math.cos(a) * 2.05, 0]} r={[0, 0, -a]} /> })}</group></Bob>
}

const BOSSES: Record<BossId, () => React.ReactNode> = { splicer: Splicer, golem: Golem, moth: Moth, fog: Fog, page: Page, moon: Moon, bell: Bell, clutter: Clutter, dice: Dice, web: Web, twins: Twins, kraken: Kraken, engine: Engine, blot: Blotch, owl: Owl }

export function Boss({ id, state }: { id: BossId; state: 'idle' | 'hit' | 'lunge' | 'gone' }) {
  const B = BOSSES[id], ref = useRef<THREE.Group>(null!)
  useEffect(() => {
    if (state === 'idle') return
    const at = (y: number, x = 0) => ref.current.localToWorld(new THREE.Vector3(x, y, 0.8))
    if (state === 'hit') { emit('shard', at(2.2)); emit('ring', at(2.2), { c: '#9fe0ff' }) }
    else if (state === 'gone') { emit('smoke', at(2), { n: 22, size: 1.3 }); emit('star', at(2.2), { n: 40, v: 1.4, size: 1.3 }); emit('confetti', at(2.4)) }
    else { const t = setTimeout(() => emit('ember', at(1.4, -3), { n: 24, c: ['#ff8a6a', '#d0508a'], v: 1.5 }), 200); return () => clearTimeout(t) }
  }, [state])
  return (
    <group ref={ref}>
    <Move p={state === 'lunge' ? [-3, 0.2, 0.4] : state === 'hit' ? [0.9, 0.1, 0] : [0, 0, 0]} s={state === 'gone' ? 0.001 : state === 'hit' ? [0.85, 1.12, 0.85] : 1}
      r={state === 'hit' ? [0, 0, -0.3] : state === 'gone' ? [0, 6, 0] : [0, 0, 0]} k={state === 'gone' ? 2.5 : 8}><B /></Move>
    </group>
  )
}
