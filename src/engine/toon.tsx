import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type V3 = [number, number, number]

// Shared, cached geometry and materials: scenes stay declarative without re-uploading buffers.
const SHAPES = {
  box: THREE.BoxGeometry, rbox: RoundedBoxGeometry, ball: THREE.SphereGeometry, cyl: THREE.CylinderGeometry,
  cone: THREE.ConeGeometry, torus: THREE.TorusGeometry, ico: THREE.IcosahedronGeometry, oct: THREE.OctahedronGeometry,
  dodec: THREE.DodecahedronGeometry, cap: THREE.CapsuleGeometry, plane: THREE.PlaneGeometry, circle: THREE.CircleGeometry,
  ring: THREE.RingGeometry,
} as const
export type Shape = keyof typeof SHAPES
const geos = new Map<string, THREE.BufferGeometry>()
export function geo(g: Shape, a: number[] = []) {
  const k = g + a.join()
  let v = geos.get(k)
  if (!v) geos.set(k, v = new (SHAPES[g] as unknown as new (...n: number[]) => THREE.BufferGeometry)(...a))
  return v
}

const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1)
ramp.minFilter = ramp.magFilter = THREE.NearestFilter
ramp.needsUpdate = true
export const toonRamp = ramp

interface Look { c: string; glow?: number; op?: number; flat?: boolean; two?: boolean; add?: boolean }
const mats = new Map<string, THREE.Material>()
export function mat({ c, glow = 0, op = 1, flat = false, two = false, add = false }: Look) {
  const k = [c, glow, op, flat, two, add].join()
  let m = mats.get(k)
  if (!m) {
    const base = { transparent: op < 1 || add, opacity: op, side: two ? THREE.DoubleSide : THREE.FrontSide, depthWrite: op >= 1 && !add,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }
    if (glow) {
      m = new THREE.MeshBasicMaterial({ ...base, color: new THREE.Color(c).multiplyScalar(glow) })
    } else {
      const t = new THREE.MeshToonMaterial({ ...base, color: c, gradientMap: ramp })
      if (flat) (t as unknown as { flatShading: boolean }).flatShading = true
      m = t
    }
    mats.set(k, m)
  }
  return m
}

const inks = new Map<string, THREE.Material>()
/** Inverted-hull ink line. Hard-edged boxes grow along corners, everything else along normals. */
function ink(w: number, box: boolean) {
  const k = w + ',' + box
  let m = inks.get(k)
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: '#241420', side: THREE.BackSide })
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed = position + ${box ? 'sign(position)' : 'normal'} * ${w.toFixed(4)};`)
        .replace('#include <beginnormal_vertex>', '')
    }
    m.customProgramCacheKey = () => 'ink' + k
    inks.set(k, m)
  }
  return m
}

export type MeshProps = Omit<ThreeElements['mesh'], 'args'> & Look & { g?: Shape; a?: number[]; o?: number; p?: V3; r?: V3; s?: number | V3; cast?: boolean }
/** One cel-shaded mesh: g = shape, a = shape args, c = colour, o = ink outline width, glow = unlit brightness. */
export function M({ g = 'box', a, c, glow, op, flat, two, add, o = 0, p, r, s, cast = true, children, ...rest }: MeshProps) {
  const shape = geo(g, a)
  return (
    <mesh geometry={shape} material={mat({ c, glow, op, flat, two, add })} position={p} rotation={r} scale={s}
      castShadow={cast && !glow && !add} receiveShadow={!glow && !add} {...rest}>
      {o > 0 && <mesh geometry={shape} material={ink(o, g === 'box')} raycast={() => null} />}
      {children}
    </mesh>
  )
}

/** Eases its group toward the given position / rotation / scale whenever they change. */
export function Move({ p = [0, 0, 0], r = [0, 0, 0], s = 1, k = 6, from, children, ...rest }: Omit<ThreeElements['group'], 'position'> &
  { p?: V3; r?: V3; s?: number | V3; k?: number; from?: V3; children?: ReactNode }) {
  const ref = useRef<THREE.Group>(null!)
  const start = useRef(from ?? p)
  const scale = typeof s === 'number' ? [s, s, s] : s
  useFrame((_, dt) => {
    const g = ref.current, d = Math.min(dt, 0.05), e = 1 - Math.exp(-k * d)
    g.position.x += (p[0] - g.position.x) * e; g.position.y += (p[1] - g.position.y) * e; g.position.z += (p[2] - g.position.z) * e
    g.rotation.x += (r[0] - g.rotation.x) * e; g.rotation.y += (r[1] - g.rotation.y) * e; g.rotation.z += (r[2] - g.rotation.z) * e
    g.scale.x += (scale[0] - g.scale.x) * e; g.scale.y += (scale[1] - g.scale.y) * e; g.scale.z += (scale[2] - g.scale.z) * e
  })
  return <group ref={g => { if (g && !ref.current) g.position.set(...start.current); ref.current = g! }} {...rest}>{children}</group>
}

/** Bobs and optionally spins its children. */
export function Bob({ h = 0.12, w = 1.6, spin = 0, children, ...rest }: ThreeElements['group'] & { h?: number; w?: number; spin?: number }) {
  const ref = useRef<THREE.Group>(null!)
  const off = useMemo(() => Math.random() * 6, [])
  useFrame((s, dt) => { ref.current.position.y = Math.sin(s.clock.elapsedTime * w + off) * h; ref.current.rotation.y += spin * dt })
  return <group {...rest}><group ref={ref}>{children}</group></group>
}

const FONT = { display: '"Grenze Gotisch"', body: '"Alegreya Sans"' }
export interface SignProps { text: string; w: number; h: number; c?: string; font?: keyof typeof FONT; max?: number; weight?: number; bg?: string; edge?: boolean }
/** Text drawn to a canvas texture, shrunk until it fits its w x h plane. */
export function Sign({ text, w, h, c = '#fff6e4', font = 'body', max = 0.6, weight = 700, bg, edge = true, ...rest }: SignProps & Omit<ThreeElements['mesh'], 'args'>) {
  const material = useMemo(() => {
    const U = 128, cv = document.createElement('canvas')
    cv.width = Math.round(w * U); cv.height = Math.round(h * U)
    const x = cv.getContext('2d')!
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height) }
    x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'
    let size = max * U, lines: string[] = []
    for (; size > 10; size *= 0.92) {
      x.font = `${weight} ${size}px ${FONT[font]}, serif`
      lines = []
      let line = ''
      for (const word of text.split(' ')) {
        const next = line ? line + ' ' + word : word
        if (x.measureText(next).width > cv.width * 0.94 && line) { lines.push(line); line = word } else line = next
      }
      lines.push(line)
      if (lines.length * size * 1.08 < cv.height && lines.every(l => x.measureText(l).width <= cv.width * 0.97)) break
    }
    x.strokeStyle = '#241420'; x.lineJoin = 'round'; x.lineWidth = size * 0.2
    lines.forEach((l, i) => {
      const y = cv.height / 2 + (i - (lines.length - 1) / 2) * size * 1.08
      if (edge) x.strokeText(l, cv.width / 2, y)
      x.fillText(l, cv.width / 2, y)
    })
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
  }, [text, w, h, c, font, max, weight, bg, edge])
  return <mesh geometry={geo('plane', [w, h])} material={material} raycast={() => null} {...rest} />
}

/** A stone tablet with text on its face. */
export function Tablet({ text, w = 2, h = 0.9, d = 0.3, c = '#6f7f95', ink: tc, onClick, glow, max, ...rest }: Omit<ThreeElements['group'], 'args'> &
  { text: string; w?: number; h?: number; d?: number; c?: string; ink?: string; glow?: string; max?: number }) {
  return (
    <group {...rest}>
      <M g="rbox" a={[w, h, d, 3, 0.08]} c={c} o={0.035} onClick={onClick}
        onPointerOver={onClick ? () => { document.body.style.cursor = 'pointer' } : undefined}
        onPointerOut={onClick ? () => { document.body.style.cursor = '' } : undefined} />
      {glow && <M g="rbox" a={[w + 0.16, h + 0.16, d * 0.6, 3, 0.1]} c={glow} glow={1.7} />}
      <Sign text={text} w={w * 0.94} h={h * 0.9} position={[0, 0, d / 2 + 0.012]} c={tc} max={max} edge={false} />
    </group>
  )
}
