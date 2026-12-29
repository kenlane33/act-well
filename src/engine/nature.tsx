import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sculpt, type Blob } from './sculpt'
import { build, hued, ink, painted, type V3 } from './toon'

/** One clock for everything that sways. */
export const wind = { value: 0 }
export function Wind() { useFrame((_, dt) => { wind.value += Math.min(dt, 0.05) }); return null }

const paint2d = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const once = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()) }

/* ---- leaves ---- */
const leafTex = once(() => paint2d(256, 256, x => {
  for (let i = 0; i < 46; i++) {
    const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 90)) * 86 * (1 - i / 90), L = 34 + rnd(i + 5) * 18, v = Math.round(150 + (i / 46) * 90 + rnd(i + 7) * 14)
    x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + (rnd(i + 3) - 0.5) * 1.2)
    x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(-L * 0.5, 0); x.quadraticCurveTo(0, -L * 0.42, L * 0.62, 0); x.quadraticCurveTo(0, L * 0.42, -L * 0.5, 0); x.fill()
    x.strokeStyle = `rgba(255,255,255,.28)`; x.lineWidth = 2; x.beginPath(); x.moveTo(-L * 0.4, 0); x.lineTo(L * 0.5, 0); x.stroke(); x.restore()
  }
}))
const firTex = once(() => paint2d(256, 256, x => {
  x.lineCap = 'round'
  for (let i = 0; i < 26; i++) for (const k of [-1, 1]) { const y = 8 + i * 9.2, w = (26 + i * 4.1) * (0.85 + rnd(i * 3 + k) * 0.25), v = 150 + rnd(i + k * 9) * 80; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 9; x.beginPath(); x.moveTo(128, y - 6); x.quadraticCurveTo(128 + k * w * 0.5, y + 2, 128 + k * Math.min(120, w), y + 16 + rnd(i) * 6); x.stroke() }
}))
const leafMat = (id: string, map: () => THREE.Texture, sway: number) => once(() => painted({
  id, vertexColors: true, map: map(), alphaTest: 0.42, brush: 0, rim: 0.5, uniforms: { wt: wind }, vhead: 'uniform float wt;',
  vert: `{ vec3 o = position;\n#ifdef USE_INSTANCING\no += instanceMatrix[3].xyz;\n#endif\n float s = sin(wt*1.5 + o.x*.6 + o.z*.5) + .5*sin(wt*3.7 + o.x*2.1 + o.y*1.7); transformed.x += s*${sway}*max(0.,position.y); transformed.z += s*${sway}*.6*max(0.,position.y); }`,
}))
const leaves = leafMat('leaf', leafTex, 0.011), needles = leafMat('fir', firTex, 0.007)

/** Cards of leaves over soft clumps, all lit as one round crown. */
function crown(key: string, clumps: [number, number, number, number][], per: number, lo: string, hi: string, card = 0.95) {
  return build('crown' + key, k => {
    k.parts = []
    const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], a = new THREE.Color(lo), b = new THREE.Color(hi), c = new THREE.Color(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), v = new THREE.Vector3(), mid = new THREE.Vector3()
    const ys = clumps.map(o => o[1]), y0 = Math.min(...ys.map((y, i) => y - clumps[i][3])), y1 = Math.max(...ys.map((y, i) => y + clumps[i][3]))
    for (const o of clumps) mid.add(v.set(o[0], o[1], o[2]).multiplyScalar(1 / clumps.length))
    let seed = 1
    for (const [cx, cy, cz, R] of clumps) for (let i = 0; i < per; i++) {
      const y = 1 - (i + 0.5) / per * 1.85, t = i * 2.39996 + cx, r = Math.sqrt(Math.max(0, 1 - y * y)); n.set(Math.cos(t) * r, y, Math.sin(t) * r)
      q.setFromUnitVectors(z, v.copy(n).add(new THREE.Vector3(rnd(++seed) - 0.5, rnd(++seed) - 0.3, rnd(++seed) - 0.5).multiplyScalar(0.7)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(z, rnd(++seed) * 6.28))
      const S = R * card * (0.75 + rnd(++seed) * 0.4), px = cx + n.x * R * 0.86, py = cy + n.y * R * 0.8, pz = cz + n.z * R * 0.86
      const h = (py - y0) / (y1 - y0), out = Math.min(1, Math.hypot(px - mid.x, py - mid.y, pz - mid.z) / 2)
      c.copy(a).lerp(b, Math.min(1, Math.max(0, h * 0.85 + (rnd(++seed) - 0.5) * 0.35 + out * 0.15)))
      const nn = v.set(px - mid.x, (py - mid.y) * 1.1 + 0.25, pz - mid.z).normalize().lerp(n, 0.45).normalize().clone()
      for (const [ux, uy] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const e = new THREE.Vector3((ux - 0.5) * S, (uy - 0.5) * S, 0).applyQuaternion(q); P.push(px + e.x, py + e.y, pz + e.z); N.push(nn.x, nn.y, nn.z); U.push(ux, uy); C.push(c.r, c.g, c.b) }
    }
    k.parts = [raw(P, N, U, C)]
  })
}
const raw = (P: number[], N: number[], U: number[], C: number[]) => { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g }
function fir(key: string, lo: string, hi: string) {
  return build('fir' + key, k => {
    const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], a = new THREE.Color(lo), b = new THREE.Color(hi), c = new THREE.Color()
    for (let t = 0; t < 8; t++) { const y = 1.3 + t * 0.62, R = 1.75 * (1 - t / 8.6), m = 11 - Math.floor(t * 0.7), drop = 0.55 + R * 0.34
      for (let i = 0; i < m; i++) { const q = (i / m) * 6.283 + t * 0.7 + rnd(t * 20 + i) * 0.3, w = R * 0.62 + 0.12, sx = Math.cos(q), sz = Math.sin(q), v = rnd(t * 9 + i * 5)
        c.copy(a).lerp(b, Math.min(1, t / 9 + v * 0.35))
        for (const [ux, uy] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const out = (1 - uy) * R * (0.9 + v * 0.25), side = (ux - 0.5) * 2 * w * (uy ? 0.55 : 1); P.push(sx * out - sz * side, y + 0.75 - (1 - uy) * drop - Math.abs(ux - 0.5) * 0.24 * R, sz * out + sx * side); N.push(sx * 0.72, 0.62, sz * 0.72); U.push(ux, uy); const d = 0.62 + 0.38 * (1 - uy); C.push(c.r * d, c.g * d, c.b * d) } } }
    k.parts = [raw(P, N, U, C)]
  })
}

const trunk = (key: string, c: string) => sculpt('trunk' + key, [
  { s: 'cap', p: [0, -0.1, 0], b: [0.08, 1.1, 0.03], r: [0.3, 0.19], c }, { s: 'cap', p: [0.08, 1.1, 0.03], b: [-0.05, 2.4, 0], r: [0.19, 0.13], c, k: 0.1 },
  { s: 'cap', p: [0.05, 1.45, 0], b: [0.85, 2.3, 0.25], r: [0.12, 0.05], c, k: 0.12 }, { s: 'cap', p: [0.02, 1.6, 0], b: [-0.8, 2.35, -0.25], r: [0.11, 0.05], c, k: 0.12 },
  ...[0, 1, 2, 3, 4].map((i): Blob => ({ s: 'cap', p: [Math.cos(i * 1.257) * 0.12, 0.28, Math.sin(i * 1.257) * 0.12], b: [Math.cos(i * 1.257 + 0.2) * 0.62, -0.08, Math.sin(i * 1.257 + 0.2) * 0.62], r: [0.13, 0.05], c, k: 0.14 })),
], 0.15, (x, y, z) => Math.sin(Math.atan2(z, x) * 9 + y * 2) * 0.012)

export type TreeKind = 'round' | 'pine' | 'violet' | 'blossom'
const CLUMPS: [number, number, number, number][] = [[0, 3.55, 0, 1.25], [1.05, 2.85, 0.35, 1], [-1, 2.8, -0.35, 1.05], [0.15, 2.7, 1.05, 0.92], [-0.2, 2.85, -1.05, 0.95], [0.75, 3.35, -0.7, 0.8], [-0.7, 3.4, 0.65, 0.82]]
const TALL = CLUMPS.map(([x, y, z, r]): [number, number, number, number] => [x * 1.18, y * 1.02 + 0.35, z * 1.18, r * 1.04])
const LOOK: Record<TreeKind, () => [THREE.BufferGeometry, THREE.BufferGeometry, THREE.Material]> = {
  round: () => [trunk('a', '#8a5a3c'), crown('green', CLUMPS, 30, '#2c7f4a', '#a8dc4a'), leaves()],
  violet: () => [trunk('b', '#6b4a63'), crown('violet', TALL, 30, '#5a3fae', '#e6a2f0'), leaves()],
  blossom: () => [trunk('c', '#7a4c40'), crown('pink', CLUMPS, 30, '#d8628e', '#ffe0ea'), leaves()],
  pine: () => [sculpt('pinetrunk', [{ s: 'cap', p: [0, -0.1, 0], b: [0, 3.4, 0], r: [0.24, 0.07], c: '#6f4a35' }, ...[0, 1, 2, 3].map((i): Blob => ({ s: 'cap', p: [0, 0.2, 0], b: [Math.cos(i * 1.57) * 0.42, -0.08, Math.sin(i * 1.57) * 0.42], r: [0.12, 0.04], c: '#6f4a35', k: 0.12 }))], 0.16), fir('a', '#14573f', '#5fae62'), needles()],
}
export interface Spot { x: number; y: number; z: number; s: number; r?: number; tint?: number }

/** Any model, many times over, for the cost of one. */
export function Lots({ of, m = hued, at, o = 0, cast = true, tint = 0 }: { of: THREE.BufferGeometry; m?: THREE.Material; at: Spot[]; o?: number; cast?: boolean; tint?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!), line = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const d = new THREE.Object3D(), c = new THREE.Color()
    at.forEach((q, i) => { d.position.set(q.x, q.y, q.z); d.rotation.set(0, q.r ?? i * 1.7, 0); d.scale.setScalar(q.s); d.updateMatrix(); ref.current.setMatrixAt(i, d.matrix); line.current?.setMatrixAt(i, d.matrix)
      if (tint) { const v = (rnd(i + 50) - 0.5) * tint; ref.current.setColorAt(i, c.setRGB(1 + v * 1.1, 1 + v * 0.5, 1 - v * 0.6)) } })
    ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere()
    if (line.current) { line.current.instanceMatrix.needsUpdate = true; line.current.computeBoundingSphere() }
  }, [at, tint])
  return <><instancedMesh ref={ref} args={[of, m, at.length]} castShadow={cast} receiveShadow raycast={() => null} />{o > 0 && <instancedMesh ref={line} args={[of, ink(o), at.length]} raycast={() => null} />}</>
}
export function Trees({ kind, at }: { kind: TreeKind; at: Spot[] }) {
  const [t, c, m] = useMemo(() => LOOK[kind](), [kind])
  return <><Lots of={t} at={at} o={0.025} /><Lots of={c} m={m} at={at} tint={0.34} /></>
}
export function Bushes({ at, lo = '#2f8a48', hi = '#b6e255', id = 'bush' }: { at: Spot[]; lo?: string; hi?: string; id?: string }) {
  const g = useMemo(() => crown(id + lo + hi, [[0, 0.28, 0, 0.5], [0.45, 0.2, 0.1, 0.38], [-0.42, 0.2, -0.08, 0.4], [0.05, 0.18, 0.42, 0.34]], 20, lo, hi, 0.95), [lo, hi, id])
  return <Lots of={g} m={leaves()} at={at} tint={0.3} />
}

/* ---- stones and flowers ---- */
/** Colours whatever faces up, as if moss or snow had settled there. */
export function moss(g: THREE.BufferGeometry, c: string, from = 0.55) {
  const n = g.attributes.normal, p = g.attributes.position, a = g.attributes.color, m = new THREE.Color(c), q = new THREE.Color()
  for (let i = 0; i < n.count; i++) { const k = n.getY(i) + Math.sin(p.getX(i) * 7 + p.getZ(i) * 5) * 0.12, t = Math.min(1, Math.max(0, (k - from) / 0.18)); q.fromBufferAttribute(a, i).lerp(m, t); a.setXYZ(i, q.r, q.g, q.b) }
  return g
}
export const rock = (i: number, c = '#a9a3b4', top: string | null = '#7fc04e') => { const key = 'rock' + i + c + top; return build(key, k => {
  const r = (n: number) => rnd(i * 13 + n), g = sculpt(key, [
    { s: 'box', p: [0, 0.32, 0], r: [0.55, 0.42, 0.46], e: 0.12, t: [r(1) * 0.5, r(2) * 3, r(3) * 0.5], c }, { s: 'box', p: [0.4 - r(4) * 0.8, 0.2, 0.25], r: [0.36, 0.28, 0.34], e: 0.09, t: [r(5), r(6) * 3, r(7) * 0.6], c, k: 0.06 },
    { s: 'box', p: [-0.35, 0.16, -0.2 + r(8) * 0.4], r: [0.3, 0.26, 0.3], e: 0.08, t: [r(9), r(10) * 3, 0.3], c, k: 0.06 }], 0.115, (x, y, z) => Math.sin(x * 9 + i) * Math.sin(y * 8) * Math.sin(z * 9) * 0.02)
  k.raw(top ? moss(g, top) : g, null)
}) }
const petal = new THREE.OctahedronGeometry(1).scale(0.07, 0.016, 0.05), stem = new THREE.CylinderGeometry(0.012, 0.018, 1, 3, 1, true), pip = new THREE.OctahedronGeometry(0.034)
export const flower = (c: string, mid = '#ffd84a') => build('flower' + c, k => {
  for (const [x, z, h] of [[0, 0, 0.42], [0.2, 0.1, 0.3], [-0.14, 0.17, 0.34]] as const) {
    k.raw(stem, '#4f9a3c', [x, h / 2, z], undefined, [1, h, 1]); k.raw(petal, '#5fb044', [x + 0.06, h * 0.35, z], [0, 0, 0.7], 1.3)
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 9; k.raw(petal, c, [x + Math.cos(a) * 0.075, h + 0.015, z + Math.sin(a) * 0.075], [0, -a, 0.35], 1, 0.06) }
    k.raw(pip, mid, [x, h + 0.03, z])
  }
})
export const mushroom = (c: string) => build('mush' + c, k => { for (const [x, z, s] of [[0, 0, 1], [0.22, 0.12, 0.6], [-0.14, 0.2, 0.45]] as const) { k.add('cyl', [0.06 * s, 0.085 * s, 0.3 * s, 8], '#f5ead6', [x, 0.15 * s, z]); k.add('ball', [0.2 * s, 14, 8, 0, 6.2832, 0, 1.7], c, [x, 0.27 * s, z], [0.1, 0, 0.1], [1, 0.85, 1]); for (let i = 0; i < 5; i++) k.add('ball', [0.032 * s, 6, 5], '#fff6e4', [x + Math.cos(i * 1.4) * 0.13 * s, (0.27 + 0.11) * s, z + Math.sin(i * 1.4) * 0.13 * s]) } })
export const crystal = (c: string, hi: string) => build('crys' + c, k => { for (const [x, z, h, t] of [[0, 0, 1.5, 0.05], [0.3, 0.1, 0.9, -0.35], [-0.28, 0.14, 1.05, 0.32], [0.05, -0.26, 0.7, 0.1], [-0.1, 0.34, 0.55, 0.1]] as const) { const r = 0.1 + h * 0.09; k.raw(flat(new THREE.CylinderGeometry(r, r * 0.8, h * 0.7, 6)), c, [x, h * 0.32, z], [z * 0.8, 0, t]); k.raw(flat(new THREE.ConeGeometry(r, h * 0.36, 6)), hi, [x - Math.sin(t) * h * 0.53, h * 0.32 + h * 0.53 * Math.cos(t), z + Math.sin(z * 0.8) * h * 0.53], [z * 0.8, 0, t]) } })
export const flat = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n }
/** Glassy, lit from inside. */
export const gem = painted({ id: 'gem', vertexColors: true, rim: 2.2, brush: 0.4, end: 'outgoingLight = outgoingLight*.75 + diffuseColor.rgb*.5;' })
export const tuft = build('tuft', k => { for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.28 + rnd(i) * 0.3, g = new THREE.ConeGeometry(0.035, h, 3, 2); g.translate(0, h / 2, 0); const c = new THREE.Color(), n = g.toNonIndexed(), p = n.attributes.position, col = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { c.setScalar(0.72 + p.getY(j) / h * 0.62).toArray(col, j * 3) } n.setAttribute('color', new THREE.BufferAttribute(col, 3)); k.raw(n, null, [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]) } })

/* ---- clouds ---- */
const cloudTex = once(() => [0, 1, 2, 3].map(n => paint2d(1024, 512, x => {
  const r = (i: number) => rnd(i + n * 311), puff = (px: number, py: number, R: number) => {
    const g = x.createRadialGradient(px - R * 0.28, py - R * 0.42, R * 0.08, px, py, R)
    g.addColorStop(0, '#fffefa'); g.addColorStop(0.55, '#fffbf6'); g.addColorStop(0.86, 'rgba(246,243,252,.96)'); g.addColorStop(1, 'rgba(238,238,250,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill()
  }
  const H = Array.from({ length: 5 }, (_, i) => [180 + i * 165 + (r(i) - 0.5) * 80, 150 + r(i + 9) * 150] as const), all: [number, number, number][] = []
  for (let i = 0; i < 150; i++) { const [hx, top] = H[Math.floor(r(i + 20) * 5)], v = Math.pow(r(i + 200), 0.8), py = 430 - v * (400 - top), wide = 50 + (1 - v) * 150; all.push([Math.min(900, Math.max(124, hx + (r(i + 400) - 0.5) * 2 * wide)), Math.min(420, py), 26 + (1 - v * 0.55) * 52 * (0.55 + r(i + 600) * 0.6)]) }
  all.sort((a, b) => a[1] - b[1]).forEach(p => puff(...p))
  x.globalCompositeOperation = 'source-atop'; const sh = x.createLinearGradient(0, 130, 0, 450); sh.addColorStop(0, 'rgba(190,196,236,0)'); sh.addColorStop(0.45, 'rgba(186,192,234,.22)'); sh.addColorStop(1, 'rgba(150,160,220,.75)'); x.fillStyle = sh; x.fillRect(0, 0, 1024, 512)
  x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, 335, 0, 470); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = f; x.fillRect(0, 335, 1024, 177)
})))
/** Painted cumulus standing round the horizon, always facing in. */
export function Clouds({ n = 12, r = 90, y = 24, c = '#ffffff', size = 1 }: { n?: number; r?: number; y?: number; c?: string; size?: number }) {
  const ref = useRef<THREE.Group>(null!)
  const mats = useMemo(() => cloudTex().map(map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, color: c, side: THREE.DoubleSide })), [c])
  const list = useMemo(() => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(i + r) * 0.5, R = r * (0.85 + rnd(i * 3 + r) * 0.4), s = size * (0.75 + rnd(i * 7 + r) * 0.8); return { p: [Math.cos(a) * R, y * (0.55 + rnd(i * 5 + r) * 0.9), Math.sin(a) * R] as V3, a, s, f: i % 2 ? 1 : -1, m: i % 4, R } }).sort((a, b) => b.R - a.R), [n, r, y, size])
  useFrame((_, dt) => { ref.current.rotation.y += dt * 0.0035 })
  return <group ref={ref}>{list.map((q, i) => <mesh key={i} position={q.p} rotation={[0, -q.a - Math.PI / 2, 0]} scale={[q.s * 34 * q.f, q.s * 17, 1]} material={mats[q.m]} renderOrder={-5 + i * 0.01} raycast={() => null}><planeGeometry /></mesh>)}</group>
}

/* ---- fire, light, water ---- */
const FLAME_V = 'varying vec3 o; varying float f; uniform float t; void main(){ o=position; vec3 p=position; float h=clamp(p.y,0.,2.); p.x+=sin(t*5.+h*4.)*.12*h; p.z+=cos(t*4.3+h*3.7)*.1*h; vec4 v=modelViewMatrix*vec4(p,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))); gl_Position=projectionMatrix*v; }'
const flames = new Map<string, THREE.Material>()
const flameMat = (c: string) => { let m = flames.get(c); if (!m) flames.set(c, m = fire(new THREE.Color(c))); return m }
const fire = (c: THREE.Color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: wind, a: { value: c.clone().offsetHSL(-0.03, 0.1, -0.08) }, b: { value: c.clone().multiplyScalar(1.5) }, w: { value: c.clone().lerp(new THREE.Color('#fff6c8'), 0.72).multiplyScalar(1.8) } }, vertexShader: FLAME_V, fragmentShader: `varying vec3 o; varying float f; uniform float t; uniform vec3 a; uniform vec3 b; uniform vec3 w;
  void main(){ float h=o.y/1.7, n=sin(o.x*9.+t*3.)*.5+sin(o.y*8.-t*11.+o.z*5.)*.5; float k=f*1.25-h*.75+n*.12; vec3 c=mix(a,b,smoothstep(.1,.42,k)); c=mix(c,w,smoothstep(.45,.75,k)); gl_FragColor=vec4(c,smoothstep(.02,.16,k));\n#include <colorspace_fragment>\n}` })
const flameGeo = once(() => sculptFlame())
function sculptFlame() { const p = [0, 0.32, 0.46, 0.48, 0.38, 0.24, 0.12, 0.01].map((x, i) => new THREE.Vector2(x, i * 0.243)); return new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(22), 20) }
export function Flame({ s = 1, c = '#ff8a24', ...rest }: { s?: number; c?: string; position?: V3 }) { return <group {...rest} scale={s}><mesh geometry={flameGeo()} material={flameMat(c)} raycast={() => null} renderOrder={3} /><mesh geometry={flameGeo()} material={flameMat(c)} scale={[0.55, 0.7, 0.55]} rotation={[0, 1, 0]} raycast={() => null} renderOrder={4} /></group> }

const beams = new Map<string, THREE.ShaderMaterial>()
/** A soft shaft of light, brightest at its foot. */
export function Beam({ c, r = 1.3, h = 46, op = 0.5, ...rest }: { c: string; r?: number; h?: number; op?: number; position?: V3 }) {
  let m = beams.get(c + op)
  if (!m) beams.set(c + op, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, op: { value: op }, t: wind },
    vertexShader: 'varying float h; varying float f; varying float a; void main(){ h=uv.y; a=uv.x; vec4 v=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'varying float h; varying float f; varying float a; uniform vec3 c; uniform float op; uniform float t; void main(){ float s=.75+.25*sin(a*37.7+t*.7)*sin(a*62.8-t*.5); gl_FragColor=vec4(c*1.15,op*pow(clamp(f,0.,1.),1.6)*pow(clamp(1.-h,0.,1.),1.4)*s); }' }))
  return <mesh position={rest.position} scale={[r, h, r]} material={m} raycast={() => null} renderOrder={2}><cylinderGeometry args={[0.8, 1, 1, 26, 1, true]} /></mesh>
}
export const fallMat = once(() => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: wind }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float t; float h(float n){ return fract(sin(n*91.3)*4373.7); } void main(){ float s=0.; for(int i=0;i<3;i++){ float k=float(i)*7.+5.; float c=floor(u.x*k); s+=smoothstep(.35,1.,sin((u.y*(2.+h(c)*2.)+t*(1.1+h(c+3.)*.6))*6.28+h(c)*6.28))*.4; } vec3 c=mix(vec3(.45,.82,.98),vec3(1.08),clamp(s,0.,1.)); float a=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(0.,.35,u.y)*.92; gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}` }))
