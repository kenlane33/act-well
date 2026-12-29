import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { calm, useGame } from '../store'
import { wind } from './nature'
import { NOISE, type V3 } from './toon'

/*
 * Two tools, both moved entirely by the graphics card:
 *
 *   <Particles kind="fireflies" n={40} r={20} h={5} />   something that is always in the air
 *   emit('confetti', [0, 2, 0], { n: 40, c: '#ffe27a' })  something that happens once, from anywhere in the code
 *
 * To add a look, add a line to LOOKS or BURSTS.
 */
const SHAPES = ['glow', 'star', 'leaf', 'puff', 'ring', 'flake', 'paper', 'gem'] as const
type Shape = typeof SHAPES[number]
const PAINT = `
  // Every shape is drawn in the square of a point. p runs from -1 to 1, a is a turn, v is a random number.
  float shape(int s, vec2 q, float a, float v, float age, out float lit){
    float c=cos(a), d=sin(a); vec2 p=mat2(c,d,-d,c)*q; float r=length(q); lit=1.;
    if(s==0) return pow(max(0.,1.-r),1.8);
    if(s==1){ vec2 b=abs(q); float x=max(0.,1.-b.x)*max(0.,1.-b.y*9.)+max(0.,1.-b.y)*max(0.,1.-b.x*9.); return clamp(x+pow(max(0.,1.-r*2.2),1.5),0.,1.); }
    if(s==2){ p.y/=max(.16,abs(cos(a*1.7+v*6.))); float w=.5*(1.-p.x*p.x)*(1.+.25*p.x); lit=.8+.35*step(0.,p.y)-.2*smoothstep(.05,.0,abs(p.y)); return smoothstep(w,w-.09,abs(p.y))*step(abs(p.x),1.); }
    if(s==3){ float n=noise3(vec3(p*1.7+v*20.,age*1.4)); lit=.82+.3*q.y; return smoothstep(1.,.25,r+n*.55)*.55; }
    if(s==4){ lit=1.+.8*smoothstep(.3,.0,length(q-vec2(-.35,.4))); return smoothstep(1.,.9,r)*(.16+.84*smoothstep(.68,.9,r))+.8*smoothstep(.2,.08,length(q-vec2(-.35,.4))); }
    if(s==5){ float k=6.2832/6., an=mod(atan(q.y+1e-5,q.x)+a+k*.5,k)-k*.5; vec2 m=r*vec2(cos(an),abs(sin(an))); return smoothstep(.13,.05,m.y)*step(m.x,.95)+smoothstep(.1,.04,abs(m.y-(m.x-.5)*.8))*step(.5,m.x)*step(m.x,.82); }
    if(s==6){ p.y/=max(.12,abs(cos(a*2.3+v*9.))); lit=.7+.5*abs(cos(a*2.3+v*9.)); return step(abs(p.x),.62)*step(abs(p.y),.62); }
    vec2 b=abs(p); lit=1.25-.5*step(p.x*.6,p.y); return smoothstep(1.,.93,b.x*1.5+b.y);
  }`
const TAIL = 'if(!(al>.012)) discard; gl_FragColor=vec4(tint*lit,min(al,1.));\n#include <colorspace_fragment>\n'
/** Half the height of the picture in real pixels, so that a size means metres at any zoom. */
const half = { value: 400 }

/* ---- always in the air ---- */
interface Look {
  shape: Shape; c: [string, string]; size: number; glow?: number; add?: boolean; op?: number
  /** box: drifts and wraps round. jet: leaves a point again and again. orbit: circles while it climbs. */
  move?: 'box' | 'jet' | 'orbit'
  /** Metres a second sideways, up and forward. */ go: V3
  sway?: number; twinkle?: number; spin?: number
  /** Seconds a jet's particle lives, how wide it opens, and how much it grows. */ life?: number; open?: number; grow?: number
}
export const LOOKS = {
  pollen: { shape: 'glow', c: ['#fff6bf', '#ffe08a'], size: 0.36, glow: 1.5, add: true, go: [0.25, 0.12, 0], sway: 0.8, twinkle: 0.6 },
  fireflies: { shape: 'glow', c: ['#e8ff8a', '#ffe27a'], size: 0.62, glow: 1.9, add: true, go: [0, 0.05, 0], sway: 1.5, twinkle: 1 },
  sparkle: { shape: 'star', c: ['#ffffff', '#fff0b0'], size: 0.6, glow: 1.7, add: true, go: [0, 0.18, 0], sway: 0.25, twinkle: 1 },
  petals: { shape: 'leaf', c: ['#ffc4d8', '#ff93b8'], size: 0.3, go: [0.9, -0.55, 0.3], sway: 0.9, spin: 1.3 },
  leaves: { shape: 'leaf', c: ['#c8e06a', '#7fbf4a'], size: 0.3, go: [1.1, -0.6, 0.4], sway: 1.1, spin: 1.6 },
  autumn: { shape: 'leaf', c: ['#ffb04a', '#e8643a'], size: 0.32, go: [0.8, -0.6, 0.2], sway: 1, spin: 1.5 },
  papers: { shape: 'paper', c: ['#fff6de', '#e8d6ff'], size: 0.36, go: [0.35, 0.3, 0], sway: 1, spin: 0.7 },
  numbers: { shape: 'gem', c: ['#ffd257', '#ffffff'], size: 0.26, glow: 1.35, go: [0, 0.4, 0], sway: 0.3, twinkle: 0.4 },
  bubbles: { shape: 'ring', c: ['#c8f6ff', '#ffffff'], size: 0.46, op: 0.75, go: [0, 0.65, 0], sway: 0.5 },
  snow: { shape: 'flake', c: ['#ffffff', '#dcecff'], size: 0.26, glow: 1.1, go: [0.3, -0.5, 0.1], sway: 0.7, spin: 0.5 },
  cinders: { shape: 'glow', c: ['#ffb04a', '#ff6a2a'], size: 0.32, glow: 2, add: true, go: [0.25, 0.75, 0], sway: 0.8, twinkle: 0.8 },
  glitter: { shape: 'star', c: ['#ffffff', '#dff4ff'], size: 1.1, glow: 1.6, add: true, go: [0, 0, 0], twinkle: 1 },
  stars: { shape: 'star', c: ['#cfe4ff', '#ffffff'], size: 0.62, glow: 1.6, add: true, go: [0, 0.08, 0], sway: 0.3, twinkle: 1 },
  embers: { shape: 'glow', c: ['#ffd76a', '#ff6a2a'], size: 0.3, glow: 2.2, add: true, move: 'jet', go: [0.15, 2.1, 0], sway: 0.35, life: 2.4, open: 0.5, grow: -0.7 },
  smoke: { shape: 'puff', c: ['#fff4ea', '#d8d2e2'], size: 0.85, op: 0.8, move: 'jet', go: [0.5, 1.1, 0.1], sway: 0.2, life: 5, open: 0.2, grow: 3.2 },
  spray: { shape: 'puff', c: ['#ffffff', '#c8efff'], size: 0.7, op: 0.6, move: 'jet', go: [0, 0.9, 0], sway: 0.1, life: 1.7, open: 1.2, grow: 1.6 },
  magic: { shape: 'star', c: ['#ffffff', '#9fd0ff'], size: 0.5, glow: 1.8, add: true, move: 'orbit', go: [0, 0.8, 0], life: 5, twinkle: 0.7 },
  rise: { shape: 'gem', c: ['#ffffff', '#ffe27a'], size: 0.24, glow: 1.7, add: true, move: 'orbit', go: [0, 1, 0], life: 4, twinkle: 0.4 },
} satisfies Record<string, Look>
export type LookId = keyof typeof LOOKS

const VERT = `
  attribute vec4 seed; uniform float t; uniform float px; uniform vec3 box; uniform vec3 go; uniform vec4 k; uniform vec4 j; uniform int mv; uniform vec3 ca; uniform vec3 cb; uniform float calm;
  varying vec3 tint; varying float al; varying float turn; varying float sd; varying float ag;
  void main(){
    vec3 p; float s=1.; al=1.; ag=t*.2; float T=t*calm;
    if(mv==0){
      vec3 q=fract(seed.xyz+go*T/(box*vec3(2.,1.,2.))*(.7+.6*seed.w)); p=vec3((q.x-.5)*2.*box.x,q.y*box.y,(q.z-.5)*2.*box.z);
      vec3 e=smoothstep(vec3(0.),vec3(.12),q)*smoothstep(vec3(1.),vec3(.88),q); al=e.x*e.y*e.z;
      p.x+=sin(T*.7+seed.w*40.)*k.x*.5; p.z+=cos(T*.55+seed.x*40.)*k.x*.5; p.y+=sin(T*.9+seed.z*30.)*k.x*.22;
    } else {
      float a=fract(T/j.x*(.8+.4*seed.w)+seed.x), w=seed.y*6.2832; ag=a*j.x;
      if(mv==1){ float o=sqrt(seed.z)*box.x; p=vec3(cos(w)*o,0.,sin(w)*o)+go*a*j.x*(.7+.6*seed.w)+vec3(cos(w),0.,sin(w))*j.y*a+vec3(sin(a*7.+w),0.,cos(a*6.+w))*k.x*a; }
      else { float o=box.x*(1.-.35*a), b=w+a*(5.+3.*seed.w); p=vec3(cos(b)*o,a*box.y,sin(b)*o); }
      al=smoothstep(0.,.12,a)*smoothstep(1.,.55,a); s=1.+j.z*a;
    }
    s*=.6+.8*seed.w; float tw=.5+.5*sin(T*(1.5+2.5*seed.z)+seed.x*60.); al*=1.-k.y*(1.-tw*tw); turn=seed.y*6.3+T*k.z*(seed.x>.5?1.:-1.); sd=seed.w; tint=mix(ca,cb,seed.z);
    vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float z=max(.05,-m.z); al*=mv==0?smoothstep(1.4,4.,z):smoothstep(.3,1.6,z);
    gl_PointSize=clamp(s*k.w*length(modelMatrix[0].xyz)*projectionMatrix[1][1]*px/z,1.5,420.);
  }`
const FRAG = `varying vec3 tint; varying float al; varying float turn; varying float sd; varying float ag; uniform float op; uniform int sh; ${NOISE} ${PAINT}
  void main(){ float lit; float al2=shape(sh,vec2(gl_PointCoord.x*2.-1.,1.-gl_PointCoord.y*2.),turn,sd,ag,lit)*op*al; float al=al2; ${TAIL} }`
const hdr = (c: string, glow = 1) => new THREE.Color(c).multiplyScalar(glow)

export function Particles({ kind, n = 40, r = 8, d = r, h = 6, c, size = 1, ...rest }:
  { kind: LookId; /** How many. Halved in light graphics. */ n?: number; /** Half width, half depth and height. */ r?: number; d?: number; h?: number; c?: string | [string, string]; size?: number } & Omit<ThreeElements['group'], 'ref' | 'scale'> & { scale?: number }) {
  const high = useGame(s => s.quality === 'high'), look: Look = LOOKS[kind], still = useMemo(calm, []), count = Math.max(3, Math.round(n * (high ? 1 : 0.45) * (still ? 0.5 : 1)))
  const [ca, cb] = c ? (typeof c === 'string' ? [c, c] : c) : look.c
  const cloud = useMemo(() => {
    const g = new THREE.BufferGeometry(), s = new Float32Array(count * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4))
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: look.add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: VERT, fragmentShader: FRAG, uniforms: {
      t: wind, px: half, calm: { value: still ? 0.35 : 1 }, box: { value: new THREE.Vector3(r, h, d) }, go: { value: new THREE.Vector3(...look.go) }, mv: { value: ['box', 'jet', 'orbit'].indexOf(look.move ?? 'box') }, sh: { value: SHAPES.indexOf(look.shape) },
      k: { value: new THREE.Vector4(look.sway ?? 0, look.twinkle ?? 0, look.spin ?? 0, look.size * size) }, j: { value: new THREE.Vector4(look.life ?? 1, look.open ?? 0, look.grow ?? 0, 0) },
      ca: { value: hdr(ca, look.glow) }, cb: { value: hdr(cb, look.glow) }, op: { value: look.op ?? 1 } } })
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.raycast = () => {}; p.renderOrder = 3; return p
  }, [kind, count, r, d, h, ca, cb, size])
  useEffect(() => () => { cloud.geometry.dispose(); (cloud.material as THREE.Material).dispose() }, [cloud])
  return <group {...rest}><primitive object={cloud} dispose={null} /></group>
}

/* ---- happens once ---- */
interface Pop { shape: Shape; c: string[]; n: number; size: number; life: number; /** How fast it flies apart, and extra speed upward. */ v: number; up?: number; g?: number; /** How quickly the air slows it. */ drag?: number; glow?: number; grow?: number; flat?: boolean; spread?: number; spin?: number }
export const BURSTS = {
  spark: { shape: 'glow', c: ['#ffe27a', '#ffffff'], n: 30, size: 0.42, life: 1.1, v: 5, g: 3, drag: 2.6, glow: 2.2, grow: -0.8 },
  star: { shape: 'star', c: ['#fff0b0', '#ffffff'], n: 22, size: 0.84, life: 1.3, v: 4.2, up: 1, g: 1.2, drag: 2.4, glow: 1.9, grow: -0.6 },
  confetti: { shape: 'paper', c: ['#ff7a8a', '#ffd257', '#7dd8ff', '#a5e88a', '#d0a8ff'], n: 70, size: 0.28, life: 3.2, v: 6, up: 4.5, g: 3.4, drag: 1.7, spin: 7, glow: 1 },
  petal: { shape: 'leaf', c: ['#ffc4d8', '#ff93b8'], n: 24, size: 0.31, life: 2.4, v: 3.4, up: 2, g: 1.7, drag: 1.8, spin: 4 },
  dust: { shape: 'puff', c: ['#fff4dc', '#e4d4b4'], n: 7, size: 0.7, life: 0.6, v: 1.5, up: 0.3, drag: 3, grow: 1.3, flat: true, spread: 0.12 },
  splash: { shape: 'glow', c: ['#ffffff', '#9fe6ff'], n: 40, size: 0.26, life: 1, v: 3.6, up: 5.4, g: 13, drag: 0.6, glow: 1.25, grow: -0.5, spread: 0.3 },
  smoke: { shape: 'puff', c: ['#ffffff', '#cfc6dc'], n: 14, size: 0.9, life: 1.3, v: 2.4, up: 0.8, drag: 2.8, grow: 1.6, spread: 0.3 },
  ember: { shape: 'glow', c: ['#ffd76a', '#ff6a2a'], n: 16, size: 0.34, life: 0.9, v: 2.2, up: 1.4, g: -1, drag: 1.4, glow: 2.2, grow: -0.7, spread: 0.25 },
  shard: { shape: 'gem', c: ['#ffffff', '#bfe8ff'], n: 22, size: 0.45, life: 1, v: 6.5, up: 1.6, g: 9, drag: 1, glow: 1.4, spin: 9, grow: -0.4 },
  ring: { shape: 'glow', c: ['#ffffff', '#fff0b0'], n: 40, size: 0.26, life: 0.75, v: 7, drag: 2.4, glow: 1.9, flat: true, grow: -0.7 },
  bubble: { shape: 'ring', c: ['#c8f6ff', '#ffffff'], n: 16, size: 0.5, life: 1.7, v: 1.6, up: 1.4, g: -1.6, drag: 1.4, spread: 0.4 },
  trail: { shape: 'star', c: ['#ffffff', '#bfe8ff'], n: 1, size: 0.42, life: 0.8, v: 0.35, g: 0.4, drag: 1, glow: 1.6, grow: -0.6, spread: 0.2 },
  heart: { shape: 'leaf', c: ['#ff9ab8', '#ffc4d8'], n: 8, size: 0.24, life: 1.4, v: 1.2, up: 1.6, g: -0.6, drag: 1.6, spin: 2, spread: 0.25 },
} satisfies Record<string, Pop>
export type BurstId = keyof typeof BURSTS

const MAX = 900, FIELDS = { origin: 3, vel: 3, info: 4, look: 4, hue: 3 } as const
const pool = Object.fromEntries(Object.entries(FIELDS).map(([k, n]) => [k, new Float32Array(MAX * n)])) as Record<keyof typeof FIELDS, Float32Array>
pool.info.fill(-99)
let head = 0, dirty = 0, busy = -1
const tmp = new THREE.Color(), dir = new THREE.Vector3()
/** Throws particles from a point in the world. Safe to call from anywhere, as often as you like: the oldest ones give way. */
export function emit(kind: BurstId, at: ArrayLike<number> | THREE.Vector3, o: { n?: number; c?: string | string[]; size?: number; v?: number } = {}) {
  const b: Pop = BURSTS[kind], hues = o.c ? (typeof o.c === 'string' ? [o.c, '#ffffff', o.c] : o.c) : b.c, [x, y, z] = at instanceof THREE.Vector3 ? [at.x, at.y, at.z] : [at[0], at[1], at[2]]
  const low = useGame.getState().quality !== 'high', n = Math.max(1, Math.round((o.n ?? b.n) * (low ? 0.6 : 1) * (calm() ? 0.4 : 1)))
  for (let q = 0; q < n; q++) {
    const i = head; head = (head + 1) % MAX; dirty = Math.min(MAX, dirty + 1)
    if (b.flat) { const a = (q + Math.random() * 0.6) / n * 6.2832; dir.set(Math.cos(a), Math.random() * 0.15, Math.sin(a)) } else dir.randomDirection()
    const sp = b.v * (o.v ?? 1) * (b.flat ? 0.85 + Math.random() * 0.3 : 0.4 + Math.random() * 0.8), s = b.spread ?? 0.05, life = b.life * (0.7 + Math.random() * 0.5)
    pool.origin.set([x + dir.x * s + (Math.random() - 0.5) * s, y + dir.y * s, z + dir.z * s + (Math.random() - 0.5) * s], i * 3)
    pool.vel.set([dir.x * sp, dir.y * sp + (b.up ?? 0) * (0.7 + Math.random() * 0.6), dir.z * sp], i * 3)
    pool.info.set([wind.value, life, b.g ?? 0, b.drag ?? 0.01], i * 4); pool.look.set([SHAPES.indexOf(b.shape), b.size * (o.size ?? 1) * (0.7 + Math.random() * 0.6), b.grow ?? 0, (b.spin ?? 0) * (Math.random() - 0.5) * 2], i * 4)
    tmp.set(hues[q % hues.length]).multiplyScalar(b.glow ?? 1); pool.hue.set([tmp.r, tmp.g, tmp.b], i * 3)
    busy = Math.max(busy, wind.value + life)
  }
}

const HOT = `attribute vec3 origin; attribute vec3 vel; attribute vec4 info; attribute vec4 look; attribute vec3 hue; uniform float t; uniform float px;
  varying vec3 tint; varying float al; varying float turn; varying float sd; varying float ag; varying float sh;
  void main(){ float a=t-info.x, k=a/info.y; if(k<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
    vec3 p=origin+vel*(1.-exp(-info.w*a))/info.w; p.y-=info.z*a*a*.5/(1.+info.w*a*.5);
    tint=hue; al=smoothstep(1.,.6,k)*smoothstep(0.,.04,k); sd=fract(origin.x*7.3+vel.y*3.1); turn=sd*6.3+look.w*a; ag=a; sh=look.x;
    vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(look.y*(1.+look.z*k)*projectionMatrix[1][1]*px/max(.05,-m.z),1.,420.); }`
const HOTF = `varying vec3 tint; varying float al; varying float turn; varying float sd; varying float ag; varying float sh; ${NOISE} ${PAINT}
  void main(){ float lit; float al2=shape(int(sh+.5),vec2(gl_PointCoord.x*2.-1.,1.-gl_PointCoord.y*2.),turn,sd,ag,lit)*al; float al=al2; ${TAIL} }`
/** Draws everything `emit` throws, in a single call. Lives in the stage, once. */
export function Emitted() {
  const ref = useRef<THREE.Points>(null!)
  const [g, m] = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pool.origin, 3))
    for (const [k, n] of Object.entries(FIELDS)) { const a = new THREE.BufferAttribute(pool[k as keyof typeof FIELDS], n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a) }
    return [g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: HOT, fragmentShader: HOTF, uniforms: { t: wind, px: half } })] as const
  }, [])
  useFrame(s => {
    half.value = s.gl.domElement.height / 2; ref.current.visible = busy > wind.value
    if (!dirty) return
    for (const [k, n] of Object.entries(FIELDS)) {
      const a = g.getAttribute(k) as THREE.BufferAttribute, from = (head - dirty + MAX) % MAX; a.clearUpdateRanges()
      if (from + dirty <= MAX) a.addUpdateRange(from * n, dirty * n); else { a.addUpdateRange(from * n, (MAX - from) * n); a.addUpdateRange(0, (from + dirty - MAX) * n) }
      a.needsUpdate = true
    }
    dirty = 0
  })
  return <points ref={ref} geometry={g} material={m} frustumCulled={false} raycast={() => null} renderOrder={4} />
}
/** Fires a burst where it stands whenever `go` changes. */
export function Burst({ go, p = [0, 2, 0], c, kind = 'star', n }: { go: number; p?: V3; c?: string; kind?: BurstId | BurstId[]; n?: number }) {
  const ref = useRef<THREE.Group>(null!)
  useEffect(() => { if (!go) return; const w = ref.current.getWorldPosition(new THREE.Vector3()); for (const k of [kind].flat()) emit(k, w, k === 'confetti' || k === 'smoke' ? { n } : { c, n }) }, [go])
  return <group ref={ref} position={p} />
}
