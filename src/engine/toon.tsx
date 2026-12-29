import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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

// How light falls on everything: a crisp edge with a warm bleed along it, then cool shade beyond.
const LIGHT = `
  vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection){
    float x = dot(normal, lightDirection);
    float k = smoothstep(-.03,.09,x)*(.80+.2*smoothstep(.35,.75,x));
    vec3 warm = vec3(.34,.07,-.03)*smoothstep(-.05,.04,x)*(1.-smoothstep(.05,.34,x));
    return max(vec3(k)+warm, vec3(0.));
  }`
export const NOISE = `
  float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }`
interface Paint extends THREE.MeshToonMaterialParameters {
  id?: string
  /** Strength of the rim light and of the brush texture. */
  rim?: number; brush?: number; scale?: number
  /** Extra shader code. vert runs on `transformed`, frag on `diffuseColor`. */
  uniforms?: Record<string, THREE.IUniform>; head?: string; vert?: string; frag?: string; vhead?: string; end?: string
}
/** The one lit material. Violet shade, a warm terminator, a sky-coloured rim and a faint brush grain. */
export function painted({ id = '', rim = 1, brush = 1, scale = 3, uniforms, head = '', vert = '', frag = '', vhead = '', end = '', ...rest }: Paint) {
  const m = new THREE.MeshToonMaterial(rest)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vWorld;\n' + vhead)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position;\n${vert}\n{ vec4 wp = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix*wp;\n#endif\nvWorld = (modelMatrix*wp).xyz; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vWorld;\n' + NOISE + head)
      .replace('#include <gradientmap_pars_fragment>', LIGHT)
      .replace('#include <alphamap_fragment>', `${brush ? `{ vec3 bp=vObj*${scale.toFixed(2)}; float bn=noise3(bp*vec3(1.,1.7,1.))*.65+noise3(bp*3.1)*.35-.5; diffuseColor.rgb*=1.+bn*vec3(.17,.13,.20)*${brush.toFixed(2)}; }` : ''}\n${frag}\n#include <alphamap_fragment>`)
      .replace('#include <opaque_fragment>', `{ float f=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.); float up=dot(normal,(viewMatrix*vec4(.35,.9,.25,0.)).xyz)*.5+.5;
        outgoingLight += smoothstep(.55,.92,f)*up*up*(diffuseColor.rgb*.75+vec3(.05,.08,.13))*${rim.toFixed(2)}; }\n${end}\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => ['paint', id, rim, brush, scale].join()
  return m
}

interface Look { c: string; glow?: number; op?: number; flat?: boolean; two?: boolean; add?: boolean }
const mats = new Map<string, THREE.Material>()
export function mat({ c, glow = 0, op = 1, flat = false, two = false, add = false }: Look) {
  const k = [c, glow, op, flat, two, add].join()
  let m = mats.get(k)
  if (!m) {
    const base = { transparent: op < 1 || add, opacity: op, side: two ? THREE.DoubleSide : THREE.FrontSide, depthWrite: op >= 1 && !add,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }
    if (glow) m = new THREE.MeshBasicMaterial({ ...base, color: new THREE.Color(c).multiplyScalar(glow) })
    else { m = painted({ ...base, color: c }); if (flat) (m as unknown as { flatShading: boolean }).flatShading = true }
    mats.set(k, m)
  }
  return m
}
/** For meshes that carry their own colours: sculpted forms and merged models. */
export const hued = painted({ vertexColors: true, id: 'hued' }), huedTwo = painted({ vertexColors: true, side: THREE.DoubleSide, id: 'hued2' })

/** Collects many shapes into one mesh, so a building of three hundred stones still draws once. */
export class Kit {
  parts: THREE.BufferGeometry[] = []
  private n = 0
  /** Repeatable random number, 0 to 1. */
  rnd() { this.n++; const s = Math.sin(this.n * 127.1) * 43758.5453; return s - Math.floor(s) }
  raw(src: THREE.BufferGeometry, c: string | null, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1, vary = 0.1) {
    const g = src.index ? src.toNonIndexed() : src.clone(), k = typeof s === 'number' ? [s, s, s] : s
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && !(a === 'color' && !c)) g.deleteAttribute(a)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(k as V3))))
    if (c) {
      const col = new THREE.Color(c), v = 1 + (this.rnd() - 0.5) * 2 * vary, n = g.attributes.position.count, a = new Float32Array(n * 3)
      col.r *= v; col.g *= v; col.b *= 1 + (v - 1) * 0.6
      for (let i = 0; i < n; i++) col.toArray(a, i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    }
    this.parts.push(g); return this
  }
  add(g: Shape, a: number[], c: string, p?: V3, r?: V3, s?: number | V3, vary?: number) { return this.raw(geo(g, a), c, p, r, s, vary) }
  /** A rounded block. */
  block(w: number, h: number, d: number, c: string, p: V3, r?: V3, vary = 0.1) { return this.raw(geo('rbox', [w, h, d, 1, Math.min(w, h, d) * 0.16]), c, p, r, 1, vary) }
  /** A course of blocks following an arc, the way a round wall is laid. */
  ring(R: number, y: number, n: number, h: number, d: number, c: string, from = 0, to = Math.PI * 2, vary = 0.12) {
    const L = (to - from) * R / n
    for (let i = 0; i < n; i++) { const a = from + (i + 0.5) / n * (to - from); this.block(L * 0.97, h * 0.97, d, c, [Math.sin(a) * R, y, Math.cos(a) * R], [0, a, 0], vary) }
    return this
  }
}
const built = new Map<string, THREE.BufferGeometry>()
export function build(key: string, f: (k: Kit) => void) {
  let g = built.get(key)
  if (!g) { const k = new Kit(); f(k); g = mergeGeometries(k.parts)!; g.computeBoundingSphere(); built.set(key, g) }
  return g
}
/** Draws a sculpted or merged model, with an ink line of width o. */
export function Model({ of, o = 0.02, m = hued, cast = true, children, ...rest }: Omit<ThreeElements['mesh'], 'args'> & { of: THREE.BufferGeometry; o?: number; m?: THREE.Material; cast?: boolean }) {
  return <mesh geometry={of} material={m} castShadow={cast} receiveShadow {...rest}>{o > 0 && <mesh geometry={of} material={ink(o, false)} raycast={() => null} />}{children}</mesh>
}

const inks = new Map<string, THREE.Material>()
/** Inverted-hull ink line. Hard-edged boxes grow along corners, everything else along normals. */
export function ink(w: number, box = false) {
  const k = w + ',' + box
  let m = inks.get(k)
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: '#3a1f3a', side: THREE.BackSide })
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
