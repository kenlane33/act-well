import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame, type Coat, type Hat } from '../store'
import { sculpt, type Blob } from './sculpt'
import { huedTwo, ink as inkOf, M, mat, Model, type V3 } from './toon'

/** Real Siamese point colours: [fur, points, inner ear]. */
export const COATS: Record<Coat, { fur: string; point: string; ear: string; label: string }> = {
  seal: { fur: '#f7e9d2', point: '#4a2c2f', ear: '#d99a97', label: 'Seal point' },
  blue: { fur: '#eef1f4', point: '#5d6f8c', ear: '#d3a9b8', label: 'Blue point' },
  chocolate: { fur: '#fbf1df', point: '#8a5638', ear: '#e6a99a', label: 'Chocolate point' },
  lilac: { fur: '#fbf4f2', point: '#a48c9f', ear: '#efb9c4', label: 'Lilac point' },
  flame: { fur: '#fff3e2', point: '#e0803f', ear: '#f5b5a0', label: 'Flame point' },
}

export interface CatAnim { speed: number; air: boolean; glide: boolean; cheer: boolean; hurt: boolean }
export const restAnim = (): CatAnim => ({ speed: 0, air: false, glide: false, cheer: false, hurt: false })

const N3: V3 = [0, 0, 0]
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()

const headOf = (c: Coat) => { const { fur, point, ear } = COATS[c]; return sculpt('head', [
  { p: [0, 0.01, 0], r: [0.46, 0.4, 0.42], c: fur },
  { p: [0.23, -0.12, 0.08], r: [0.24, 0.2, 0.26], c: fur, k: 0.12, m: true },
  { s: 'cap', p: [0.36, -0.13, 0.02], b: [0.55, -0.2, -0.08], r: [0.1, 0.012], c: fur, k: 0.09, m: true },
  { s: 'cap', p: [0.34, -0.22, 0.02], b: [0.47, -0.33, -0.05], r: [0.09, 0.012], c: fur, k: 0.09, m: true },
  { s: 'cap', p: [0, 0.34, 0.2], b: [0.05, 0.5, 0.3], r: [0.07, 0.01], c: fur, k: 0.07 },
  { s: 'cap', p: [0.08, 0.34, 0.18], b: [0.17, 0.46, 0.25], r: [0.06, 0.01], c: fur, k: 0.06 },
  { s: 'cap', p: [-0.07, 0.34, 0.18], b: [-0.1, 0.47, 0.27], r: [0.06, 0.01], c: fur, k: 0.06 },
  { p: [0, -0.13, 0.33], r: [0.18, 0.13, 0.15], c: point, k: 0.1 },
  { s: 'cap', p: [0, 0.1, 0.35], b: [0, -0.08, 0.45], r: [0.07, 0.055], c: point, k: 0.09 },
  { p: [0.068, -0.155, 0.43], r: [0.085, 0.068, 0.075], c: point, k: 0.035, m: true },
  { p: [0, -0.225, 0.38], r: [0.075, 0.05, 0.07], c: point, k: 0.05 },
  { s: 'cap', p: [0.27, 0.2, -0.03], b: [0.43, 0.73, -0.03], r: [0.2, 0.012], c: point, k: 0.07, m: true, sq: [1, 1, 0.55] },
  { s: 'cap', p: [0.29, 0.3, 0.12], b: [0.4, 0.62, 0.06], r: [0.115, 0.01], c: ear, k: 0.03, m: true, cut: true, sq: [1, 1, 0.8] },
  { p: [0.205, 0.03, 0.47], r: [0.14, 0.13, 0.1], c: point, k: 0.06, m: true, cut: true },
  { p: [0, -0.09, 0.42], r: [0.28, 0.24, 0.3], c: point, paint: 0.09 },
  { p: [0.17, 0.05, 0.4], r: [0.12, 0.12, 0.1], c: point, paint: 0.07, m: true },
  { s: 'cap', p: [0.3, 0.32, 0.1], b: [0.4, 0.6, 0.05], r: [0.1, 0.01], c: ear, paint: 0.03, m: true, sq: [1, 1, 0.8] },
], 0.03) }
const bodyOf = (c: Coat) => { const { fur, point } = COATS[c]; return sculpt('body', [
  { s: 'cap', p: [0, 0.44, 0], b: [0, 0.8, 0], r: [0.235, 0.165], c: fur },
  { p: [0, 0.4, -0.02], r: [0.265, 0.2, 0.25], c: fur, k: 0.1 },
  { p: [0, 0.5, 0.09], r: [0.17, 0.2, 0.16], c: '#fffaf0', k: 0.06 },
  { p: [0, 0.8, 0.09], r: [0.16, 0.13, 0.12], c: '#fffaf0', k: 0.06 },
  { s: 'cap', p: [0, 0.76, 0.17], b: [0, 0.58, 0.245], r: [0.07, 0.01], c: '#fffaf0', k: 0.04 },
  { s: 'cap', p: [0.07, 0.77, 0.15], b: [0.1, 0.63, 0.21], r: [0.055, 0.01], c: '#fffaf0', k: 0.04, m: true },
  { p: [0.13, 0.32, 0.01], r: [0.12, 0.12, 0.13], c: mix(fur, point, 0.45), k: 0.08, m: true },
], 0.026) }
const armOf = (c: Coat) => { const { fur, point } = COATS[c]; return sculpt('arm', [
  { s: 'cap', p: N3, b: [0, -0.14, 0.01], r: [0.075, 0.066], c: mix(fur, point, 0.35) }, { s: 'cap', p: [0, -0.14, 0.01], b: [0, -0.3, 0.04], r: [0.066, 0.07], c: point, k: 0.07 },
  { p: [0, -0.34, 0.055], r: [0.088, 0.075, 0.092], c: point, k: 0.03 }, ...[-0.05, 0, 0.05].map((x): Blob => ({ p: [x, -0.375, 0.12], r: [0.03, 0.035, 0.035], c: point, k: 0.02 })),
], 0.017) }
const legOf = (c: Coat) => { const { fur, point } = COATS[c]; return sculpt('leg', [
  { s: 'cap', p: [0, 0.02, 0], b: [0, -0.12, 0], r: [0.115, 0.085], c: mix(fur, point, 0.45) }, { s: 'cap', p: [0, -0.12, 0], b: [0, -0.27, 0.01], r: [0.08, 0.075], c: point, k: 0.07 },
  { p: [0, -0.3, 0.06], r: [0.1, 0.065, 0.14], c: point, k: 0.04 }, ...[-0.055, 0, 0.055].map((x): Blob => ({ p: [x, -0.31, 0.17], r: [0.034, 0.042, 0.04], c: point, k: 0.02 })),
], 0.018) }
const sitOf = (c: Coat) => { const { fur, point } = COATS[c], leg = mix(fur, point, 0.55); return sculpt('sit', [
  { p: [0, 0.36, -0.1], r: [0.4, 0.38, 0.42], c: fur }, { s: 'cap', p: [0, 0.5, 0], b: [0, 1.0, 0.12], r: [0.32, 0.17], c: fur, k: 0.14 },
  { p: [0.27, 0.25, 0.02], r: [0.18, 0.25, 0.3], c: fur, k: 0.05, m: true }, { p: [0, 0.86, 0.2], r: [0.17, 0.2, 0.14], c: '#fffaf0', k: 0.08 },
  { s: 'cap', p: [0, 0.8, 0.29], b: [0, 0.56, 0.36], r: [0.09, 0.01], c: '#fffaf0', k: 0.05 }, { s: 'cap', p: [0.09, 0.82, 0.26], b: [0.14, 0.62, 0.32], r: [0.07, 0.01], c: '#fffaf0', k: 0.05, m: true },
  { s: 'cap', p: [0.13, 0.56, 0.2], b: [0.125, 0.1, 0.35], r: [0.1, 0.075], c: leg, k: 0.05, m: true }, { p: [0.125, 0.06, 0.4], r: [0.095, 0.07, 0.13], c: point, k: 0.04, m: true },
  ...[-0.05, 0, 0.05].map((x): Blob => ({ p: [0.125 + x, 0.045, 0.51], r: [0.032, 0.04, 0.036], c: point, k: 0.02, m: true })),
  { p: [0.33, 0.06, 0.24], r: [0.1, 0.065, 0.17], c: point, k: 0.04, m: true }, { p: [0.125, 0.16, 0.36], r: [0.13, 0.2, 0.16], c: point, paint: 0.08, m: true },
], 0.036) }

let eyeMap: THREE.CanvasTexture | null = null
/** Sapphire iris, slit pupil, upper lid shadow and two catchlights, painted once. */
function eyeTexture() {
  if (eyeMap) return eyeMap
  const cv = document.createElement('canvas'), S = cv.width = cv.height = 256, x = cv.getContext('2d')!
  x.fillStyle = '#1c1024'; x.fillRect(0, 0, S, S)
  x.save(); x.beginPath(); x.ellipse(128, 134, 108, 104, 0, 0, 7); x.clip()
  const g = x.createLinearGradient(0, 24, 0, 240); g.addColorStop(0, '#0f3fae'); g.addColorStop(0.45, '#2380f5'); g.addColorStop(1, '#8be6ff'); x.fillStyle = g; x.fillRect(0, 0, S, S)
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = 60 + (i * 37 % 40); x.strokeStyle = i % 2 ? 'rgba(190,240,255,.30)' : 'rgba(10,40,140,.26)'; x.lineWidth = 3; x.beginPath(); x.moveTo(128 + Math.cos(a) * 34, 134 + Math.sin(a) * 40); x.lineTo(128 + Math.cos(a) * r, 134 + Math.sin(a) * r); x.stroke() }
  x.lineWidth = 12; x.strokeStyle = 'rgba(8,24,96,.75)'; x.beginPath(); x.ellipse(128, 134, 103, 99, 0, 0, 7); x.stroke()
  x.fillStyle = '#080a1c'; x.beginPath(); x.ellipse(128, 136, 33, 68, 0, 0, 7); x.fill()
  const l = x.createLinearGradient(0, 24, 0, 110); l.addColorStop(0, 'rgba(14,8,40,.85)'); l.addColorStop(1, 'rgba(14,8,40,0)'); x.fillStyle = l; x.fillRect(0, 0, S, 120); x.restore()
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(164, 88, 25, 29, 0.4, 0, 7); x.fill(); x.globalAlpha = 0.8; x.beginPath(); x.ellipse(92, 186, 13, 11, 0, 0, 7); x.fill()
  eyeMap = new THREE.CanvasTexture(cv); eyeMap.colorSpace = THREE.SRGBColorSpace; eyeMap.anisotropy = 8
  return eyeMap
}
let eyeGeo: THREE.BufferGeometry | null = null, eyeMat: THREE.Material | null = null
function eyeParts() {
  if (!eyeGeo) {
    eyeGeo = new THREE.RingGeometry(0.0001, 1, 28, 5)
    const p = eyeGeo.attributes.position, uv = eyeGeo.attributes.uv
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r2 = Math.min(1, x * x + y * y); uv.setXY(i, x * 0.5 + 0.5, y * 0.5 + 0.5); p.setXYZ(i, x * (1 + 0.1 * y), y * (y > 0 ? 0.94 : 1), Math.sqrt(1 - r2 * 0.86) * 0.5) }
    eyeMat = new THREE.MeshBasicMaterial({ map: eyeTexture() })
  }
  return [eyeGeo, eyeMat!] as const
}

function Head({ coat, hat = 'none' }: { coat: Coat; hat?: Hat }) {
  const c = COATS[coat], [eg, em] = eyeParts()
  const eyes = useRef<THREE.Group>(null!)
  const off = useMemo(() => Math.random() * 5, [])
  useFrame(s => { const t = (s.clock.elapsedTime + off) % 4.1; eyes.current.scale.y = t < 0.14 ? Math.max(0.06, Math.abs(t - 0.07) / 0.07) : 1 })
  return (
    <group>
      <Model of={headOf(coat)} o={0.02} />
      <M g="ball" a={[0.034, 12, 10]} c={c.ear} p={[0, -0.095, 0.505]} s={[1.25, 0.8, 0.8]} />
      <group ref={eyes} position={[0, 0.035, 0]}>
        {[-1, 1].map(k => <mesh key={k} geometry={eg} material={em} position={[k * 0.2, 0, 0.312]} rotation={[-0.04, k * 0.4, k * 0.13]} scale={[0.132, 0.125, 0.15]} raycast={() => null} />)}
      </group>
      {[-1, 1].map(k => [0.5, 0, -0.5].map(a =>
        <M key={k + '' + a} g="cyl" a={[0.0015, 0.006, 0.34, 4]} c="#fffaf0" glow={1} p={[k * 0.3, -0.15 + a * 0.07, 0.42]} r={[0, -k * 0.55, -k * (Math.PI / 2 - a * 0.34)]} />))}
      {hat === 'leaf' && <group position={[0, 0.31, 0.08]} rotation={[-0.3, 0, 0]}>
        <M g="torus" a={[0.36, 0.028, 8, 30]} c="#4f7f3a" r={[Math.PI / 2, 0, 0]} />
        {Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.36; return <M key={i} g="ball" a={[0.095, 10, 8]} c={['#7ccf4f', '#5fb544', '#a5e05c'][i % 3]} p={[Math.sin(a) * 0.37, 0.05, Math.cos(a) * 0.37]} r={[0.5, a, (i % 2 ? 0.4 : -0.4)]} s={[0.45, 1.25, 0.2]} o={0.01} /> })}
        {[-0.5, 0.5].map(a => <M key={a} g="ball" a={[0.04, 10, 8]} c="#e8465a" p={[Math.sin(a) * 0.4, 0.05, Math.cos(a) * 0.4]} />)}
      </group>}
      {hat === 'wizard' && <group position={[0, 0.36, -0.02]} rotation={[-0.12, 0, 0.08]}><Model of={sculpt('wizard', [
        { p: N3, r: [0.52, 0.045, 0.5], c: '#4a3fa8', e: 0 }, { s: 'cap', p: [0, 0.05, 0], b: [0.02, 0.4, -0.04], r: [0.25, 0.12], c: '#5a4dc8', k: 0.08 }, { s: 'cap', p: [0.02, 0.4, -0.04], b: [0.2, 0.68, -0.12], r: [0.12, 0.02], c: '#6d60dc', k: 0.05 }], 0.026)} o={0.018} />
        <M g="torus" a={[0.265, 0.032, 8, 24]} c="#ffd257" p={[0, 0.07, 0]} r={[Math.PI / 2, 0, 0]} /><M g="oct" a={[0.08, 0]} c="#ffe27a" glow={1.8} p={[0.2, 0.7, -0.12]} /><M g="oct" a={[0.06, 0]} c="#ffe27a" glow={1.5} p={[0, 0.1, 0.28]} />
      </group>}
      {hat === 'crown' && <group position={[0, 0.4, 0]}>
        <M g="cyl" a={[0.24, 0.21, 0.12, 24]} c="#ffcf4a" o={0.014} /><M g="torus" a={[0.225, 0.022, 8, 24]} c="#fff0b0" p={[0, -0.05, 0]} r={[Math.PI / 2, 0, 0]} />
        {[0, 1, 2, 3, 4, 5].map(i => <group key={i} position={[Math.sin(i * 1.047) * 0.215, 0.12, Math.cos(i * 1.047) * 0.215]}><M g="cone" a={[0.055, 0.16, 6]} c="#ffcf4a" /><M g="ball" a={[0.026, 10, 8]} c="#fff0b0" p={[0, 0.1, 0]} /></group>)}
        <M g="oct" a={[0.055, 0]} c="#3b9bff" glow={1.6} p={[0, 0, 0.23]} />
      </group>}
    </group>
  )
}

const RINGS = 18, SIDES = 9
/** One smooth tapering tube that follows a swaying curve. */
/** Lean of the tail at u (0 root, 1 tip). Always negative, so it only ever travels away from the head. */
export const tailLean = (u: number, base: number) => { const k = Math.min(1, u / 0.6), q = Math.max(0, (u - 0.6) / 0.4); return base + (-0.2 - base) * k * k * (3 - 2 * k) - 0.95 * q * q }
function Tail({ c, base = -1.4, sway = 0.16, len = 1.08, flow }: { c: string; base?: number; sway?: number; len?: number; flow?: RefObject<{ w: number; glide: number }> }) {
  const g = useMemo(() => {
    const b = new THREE.BufferGeometry(), idx: number[] = []
    b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3))
    for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, d = i * SIDES + (j + 1) % SIDES; idx.push(a, a + SIDES, d, d, a + SIDES, d + SIDES) }
    b.setIndex(idx); b.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.6); return b
  }, [])
  useEffect(() => () => g.dispose(), [g])
  useFrame(s => {
    const P = g.attributes.position as THREE.BufferAttribute, Q = g.attributes.normal as THREE.BufferAttribute, t = s.clock.elapsedTime, step = len / RINGS
    let y = 0, z = 0, x = 0
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1), a = tailLean(u, base) - Math.max(0, (flow?.current.w ?? 0) - 0.15) * 1.1 * u, side = Math.sin(t * 2 - u * 4.6) * sway * (0.3 + u * 1.6), r = i === RINGS - 1 ? 0.004 : (0.058 - 0.012 * u) * Math.min(1, (1 - u) * 9 + 0.35)
      const cy = Math.cos(a), sz = Math.sin(a)
      for (let j = 0; j < SIDES; j++) { const q = j / SIDES * Math.PI * 2, n1 = Math.cos(q), n2 = Math.sin(q); P.setXYZ(i * SIDES + j, x + n1 * r, y - sz * n2 * r, z + cy * n2 * r); Q.setXYZ(i * SIDES + j, n1, -sz * n2, cy * n2) }
      y += cy * step; z += sz * step; x += side * step
    }
    P.needsUpdate = Q.needsUpdate = true
  })
  return <mesh geometry={g} material={mat({ c, two: true })} castShadow frustumCulled={false}><mesh geometry={g} material={inkOf(0.016)} frustumCulled={false} /></mesh>
}

export const CU = 15, CV = 9
/** How hard the air pulls on the cloth (w, glide), and how far its two ripples have travelled (fold, wave). */
export interface Flow { w: number; glide: number; fold: number; wave: number }
export const still = (): Flow => ({ w: 0.12, glide: 0, fold: 0, wave: 0 })
/** The ripples add up a little each frame. Working them out as time * speed would make them leap whenever the speed changed. */
export function blow(f: Flow, dt: number, w: number, glide: number) {
  f.w += (w - f.w) * (1 - Math.exp(-5 * dt)); f.glide += (glide - f.glide) * (1 - Math.exp(-9 * dt))
  f.fold += dt * (3 + f.w * 3.5); f.wave += dt * (3 + f.w * 4)
}
export function capePoint(i: number, j: number, { w, glide, fold: p, wave: q }: Flow): V3 {
  const v = j === CV - 1 ? 1 : j / (CV - 2) * 0.93, a = (i / (CU - 1) - 0.5) * (3.5 + glide * 0.3), fold = Math.sin(a * 5.2 + 1) * 0.034 + Math.sin(a * 5 - p + v * 4) * (0.012 + 0.018 * w)
  const R = 0.185 + v * (0.2 + 0.07 * w + glide * 0.12) + fold * v * 1.5, wave = Math.sin(v * 5 - q) * v * (0.018 + 0.04 * w)
  return [Math.sin(a) * R * (1 + glide * 0.5 * v), -0.53 * v + Math.cos(a) * 0.01, -Math.cos(a) * R * 0.86 + 0.02 - wave - v * v * 0.05]
}
/** The cape is a sheet of cloth whose folds move with the wind and with speed. */
function Cape({ c, flow }: { c: string; flow: RefObject<Flow> }) {
  const g = useMemo(() => {
    const b = new THREE.PlaneGeometry(1, 1, CU - 1, CV - 1), col = new Float32Array(CU * CV * 3), a = new THREE.Color(c), d = a.clone().multiplyScalar(0.62), gold = new THREE.Color('#ffd257'), q = new THREE.Color()
    for (let j = 0; j < CV; j++) for (let i = 0; i < CU; i++) { q.copy(a).lerp(d, 0.55 * j / CV); if (j === CV - 1) q.copy(gold); q.toArray(col, (j * CU + i) * 3) }
    b.setAttribute('color', new THREE.BufferAttribute(col, 3)); return b
  }, [c])
  useEffect(() => () => g.dispose(), [g])
  useFrame(() => {
    const P = g.attributes.position
    for (let j = 0; j < CV; j++) for (let i = 0; i < CU; i++) P.setXYZ(j * CU + i, ...capePoint(i, j, flow.current))
    P.needsUpdate = true; g.computeVertexNormals()
  })
  return <mesh geometry={g} material={huedTwo} castShadow frustumCulled={false} />
}

type G = Omit<ThreeElements['group'], 'args'>
/** The hero: a small upright Siamese in a travelling cape. Faces +z. */
export function Hero({ anim, coat, cape, hat, ...rest }: G & { anim?: RefObject<CatAnim>; coat?: Coat; cape?: string; hat?: Hat }) {
  const s = useGame()
  const ct = coat ?? s.coat, cp = cape ?? s.cape, c = COATS[ct]
  const own = useRef(restAnim())
  const a = anim ?? own, flow = useRef<Flow>(null!)
  flow.current ??= { ...still(), fold: Math.random() * 6, wave: Math.random() * 6 }
  const root = useRef<THREE.Group>(null!), legL = useRef<THREE.Group>(null!), legR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!), armR = useRef<THREE.Group>(null!), cloak = useRef<THREE.Group>(null!), head = useRef<THREE.Group>(null!), bag = useRef<THREE.Group>(null!)
  const ph = useRef(Math.random() * 6), land = useRef(0), was = useRef(false)
  useFrame((st, dt) => {
    const d = Math.min(dt, 0.05), A = a.current, t = st.clock.elapsedTime, e = 1 - Math.exp(-14 * d)
    ph.current += d * (4 + A.speed * 1.35)
    const w = Math.min(1, A.speed / 6), sw = Math.sin(ph.current) * w * 0.95
    const to = (o: THREE.Object3D, k: 'x' | 'y' | 'z', v: number) => { o.rotation[k] += (v - o.rotation[k]) * e }
    to(legL.current, 'x', A.air ? 0.5 : sw); to(legR.current, 'x', A.air ? -0.6 : -sw)
    to(armL.current, 'x', A.cheer ? -2.7 : A.glide ? -0.2 : A.air ? -1 : -sw); to(armR.current, 'x', A.cheer ? -2.7 : A.glide ? -0.2 : A.air ? -1 : sw)
    to(armL.current, 'z', A.glide ? -1.5 : A.cheer ? -0.3 : -0.3); to(armR.current, 'z', A.glide ? 1.5 : A.cheer ? 0.3 : 0.3)
    blow(flow.current, d, Math.max(w, A.air ? 0.8 : 0.12), A.glide ? 1 : 0)
    cloak.current.rotation.x += ((A.glide ? 1.05 : 0.08 + w * 0.75 + (A.air ? 0.3 : 0)) - cloak.current.rotation.x) * (1 - Math.exp(-7 * d))
    to(root.current, 'x', A.hurt ? -0.5 : A.glide ? 0.35 : w * 0.16); to(root.current, 'z', Math.sin(ph.current) * w * 0.05)
    // stretch in the air, squash on landing, breathe at rest
    if (was.current && !A.air) land.current = 1
    was.current = A.air; land.current = Math.max(0, land.current - d * 5)
    const q = Math.sin(land.current * Math.PI) * 0.16, up = (A.air && !A.glide ? 1.05 : 1) - q + (w < 0.05 && !A.air ? Math.sin(t * 2.2) * 0.008 : 0)
    root.current.scale.set(1 + (1 - up) * 0.6, up, 1 + (1 - up) * 0.6)
    root.current.position.y = A.cheer ? Math.abs(Math.sin(t * 7)) * 0.35 : Math.abs(Math.sin(ph.current)) * 0.07 * w
    to(head.current, 'z', A.hurt ? 0.4 : Math.sin(t * 0.9) * 0.05); to(head.current, 'y', w < 0.05 ? Math.sin(t * 0.43) * 0.14 : 0); to(head.current, 'x', -w * 0.12)
    bag.current.rotation.z = Math.sin(ph.current * 2) * w * 0.16
  })
  return (
    <group name="cat" {...rest}>
      <group ref={root}>
        <Model of={bodyOf(ct)} o={0.018} />
        {[[legL, -1], [legR, 1]].map(([r, k]) => <group key={k as number} ref={r as RefObject<THREE.Group>} position={[(k as number) * 0.13, 0.36, 0]}><Model of={legOf(ct)} o={0.015} /></group>)}
        {[[armL, -1], [armR, 1]].map(([r, k]) => <group key={k as number} ref={r as RefObject<THREE.Group>} position={[(k as number) * 0.19, 0.79, 0.02]}><Model of={armOf(ct)} o={0.014} /></group>)}
        <M g="torus" a={[0.248, 0.024, 8, 30]} c="#6d4028" p={[0, 0.47, 0.01]} r={[Math.PI / 2 - 0.06, 0, 0]} s={[1.02, 1.02, 1.6]} /><M g="rbox" a={[0.1, 0.085, 0.035, 2, 0.015]} c="#ffcf4a" p={[0, 0.48, 0.265]} o={0.008} />
        <group ref={bag} position={[0.24, 0.47, 0.06]}><M g="rbox" a={[0.1, 0.17, 0.19, 3, 0.045]} c="#9a6238" p={[0.02, -0.07, 0]} o={0.012} /><M g="rbox" a={[0.115, 0.075, 0.2, 3, 0.035]} c="#7a4826" p={[0.022, -0.01, 0]} /><M g="ball" a={[0.018, 8, 8]} c="#ffcf4a" p={[0.082, -0.045, 0]} /></group>
        <group ref={cloak} position={[0, 0.9, -0.02]}><Cape c={cp} flow={flow} /></group>
        <Model of={sculpt('scarf', [0, 1, 2, 3, 4, 5, 6, 7].map((i): Blob => { const q = i / 8 * Math.PI * 2, r = (i + 1) / 8 * Math.PI * 2; return { s: 'cap', p: [Math.sin(q) * 0.185, 0.9 + Math.cos(q * 2) * 0.018, Math.cos(q) * 0.175], b: [Math.sin(r) * 0.185, 0.9 + Math.cos(r * 2) * 0.018, Math.cos(r) * 0.175], r: [0.066, 0.066], c: cp, k: 0.02 } }), 0.022)} o={0.013} />
        <M g="oct" a={[0.068, 0]} c="#ffd257" p={[0, 0.88, 0.25]} s={[1, 1.15, 0.6]} o={0.01} /><M g="oct" a={[0.036, 0]} c="#7fe0ff" glow={1.4} p={[0, 0.88, 0.28]} />
        <group position={[0, 0.34, -0.19]}><Tail c={c.point} base={-1.75} flow={flow} /></group>
        <group ref={head} position={[0, 1.27, 0.03]}><Head coat={ct} hat={hat ?? s.hat} /></group>
      </group>
    </group>
  )
}

/** A shrine guardian: a Siamese sitting tall, tail wrapped round. */
export function Sitter({ coat = 'seal', hat, ...rest }: G & { coat?: Coat; hat?: Hat }) {
  const c = COATS[coat], head = useRef<THREE.Group>(null!), chest = useRef<THREE.Group>(null!), off = useMemo(() => Math.random() * 9, [])
  useFrame(s => { const t = s.clock.elapsedTime + off; head.current.rotation.y = Math.sin(t * 0.5) * 0.25; head.current.rotation.z = Math.sin(t * 0.31) * 0.07; chest.current.scale.y = 1 + Math.sin(t * 1.9) * 0.01 })
  return (
    <group name="cat" {...rest}>
      <group ref={chest}>
        <Model of={sitOf(coat)} o={0.02} />
        <M g="torus" a={[0.205, 0.034, 10, 26]} c="#c8364e" p={[0, 1.04, 0.13]} r={[Math.PI / 2 - 0.24, 0, 0]} /><M g="ball" a={[0.062, 14, 12]} c="#ffcf4a" p={[0, 0.96, 0.345]} o={0.01} />
        <group ref={head} position={[0, 1.37, 0.15]}><Head coat={coat} hat={hat} /></group>
      </group>
      <group position={[0.06, 0.14, -0.44]} rotation={[0, -0.35, 0]}><Tail c={c.point} base={-1.5} sway={0.1} /></group>
    </group>
  )
}

/** Flat portrait for dialogue boxes. */
export function CatFace({ coat, size = 56 }: { coat: Coat; size?: number }) {
  const c = COATS[coat]
  return (
    <svg className="face" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M7 5l17 14h16L57 5l-3 32c0 14-10 22-22 22S10 51 10 37z" fill={c.point} />
      <path d="M12 11l9 8-7 5zM52 11l-9 8 7 5z" fill={c.ear} />
      <path d="M13 34c2-11 10-15 19-15s17 4 19 15c-2 7-5 11-9 13H22c-4-2-7-6-9-13z" fill={c.fur} />
      <ellipse cx="32" cy="43" rx="12.5" ry="12" fill={c.point} />
      <g transform="rotate(10 21 34)"><ellipse cx="21" cy="34" rx="6" ry="6.4" fill="#2f8cff" /><ellipse cx="21" cy="34" rx="1.7" ry="5" fill="#0b1026" /></g>
      <g transform="rotate(-10 43 34)"><ellipse cx="43" cy="34" rx="6" ry="6.4" fill="#2f8cff" /><ellipse cx="43" cy="34" rx="1.7" ry="5" fill="#0b1026" /></g>
      <circle cx="23" cy="31.5" r="1.5" fill="#fff" /><circle cx="45" cy="31.5" r="1.5" fill="#fff" />
      <path d="M29 42h6l-3 3.6z" fill={c.ear} />
    </svg>
  )
}
