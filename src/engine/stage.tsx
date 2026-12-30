import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, Vignette } from '@react-three/postprocessing'
import { Effect, EffectPass } from 'postprocessing'
import { create } from 'zustand'
import * as THREE from 'three'
import { calm, useGame } from '../store'
import { Bushes, Clouds, crystal, fallMat, flower, gem, Lots, rock, Trees, tuft, Wind, wind, type Spot, type TreeKind } from './nature'
import { Emitted, Particles, type LookId } from './particles'
import { Bob, build, geo, hued, M, mat, Model, NOISE, painted, type V3 } from './toon'
export { Clouds }

// One Canvas lives for the whole session. Screens put their 3D into it with <InScene>.
const useStage = create<{ node: ReactNode }>(() => ({ node: null }))
let ids = 0
export function InScene({ children }: { children: ReactNode }) {
  const id = useRef(0)
  id.current ||= ++ids
  useLayoutEffect(() => { useStage.setState({ node: <group key={id.current}>{children}</group> }) })
  useLayoutEffect(() => () => { useStage.setState({ node: null }) }, [])
  return null
}

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad
      ? <div className="nogl"><h1>This island needs WebGL</h1><p>Your browser could not start 3D graphics. Turn on hardware acceleration in its settings, or try a current version of Chrome, Edge or Firefox.</p></div>
      : this.props.children
  }
}

function Contents() { return <Suspense fallback={null}>{useStage(s => s.node)}</Suspense> }

/*
 * One pixel that is not a number is enough to turn the whole picture white, because the glow spreads it everywhere.
 * Some graphics cards make them where others do not, so they are stopped twice: as each surface is
 * drawn, and again just before the glow.
 */
const SOUND = '(c.r>=0.&&c.r<=24.)?c.r:(c.r>24.?24.:0.),(c.g>=0.&&c.g<=24.)?c.g:(c.g>24.?24.:0.),(c.b>=0.&&c.b<=24.)?c.b:(c.b>24.?24.:0.)'
THREE.ShaderChunk.colorspace_fragment += `\n{ vec4 c=gl_FragColor; gl_FragColor=vec4(${SOUND},(c.a>=0.&&c.a<=1.)?c.a:(c.a>1.?1.:0.)); }\n`
class Clean extends Effect { constructor() { super('Clean', `void mainImage(const in vec4 c, const in vec2 uv, out vec4 o){ o=vec4(${SOUND},1.); }`) } }
function Sieve() { const camera = useThree(s => s.camera), pass = useMemo(() => new EffectPass(camera, new Clean()), [camera]); return <primitive object={pass} dispose={null} /> }

/** Looks at the finished picture now and then. If it is blank white, the light renderer takes over, which has no glow to go wrong. */
function Watch() {
  const n = useRef(0), next = useRef(0), white = useRef(0)
  useFrame(({ gl }) => {
    const now = performance.now()
    if (document.hidden || now < next.current) return
    next.current = now + (n.current++ < 12 ? 500 : 4000)
    const g = gl.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(4)
    gl.setRenderTarget(null)
    for (let i = 0; i < 9; i++) {
      g.readPixels(Math.floor(w * (0.3 + 0.2 * (i % 3))), Math.floor(h * (0.3 + 0.2 * Math.floor(i / 3))), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px)
      if (Math.min(px[0], px[1], px[2]) < 246) { white.current = 0; return }
    }
    if (++white.current > 1) { useGame.setState({ quality: 'low' }); useGame.getState().say('The rich graphics did not work on this device, so the game switched to lighter ones.') }
  }, 2)
  return null
}

export function Stage() {
  const high = useGame(s => s.quality === 'high'), still = useGame(s => s.panel === 'bench') // the bench covers the world, so save the battery
  return (
    <Guard>
      <Canvas className="stage" frameloop={still ? 'demand' : 'always'} flat shadows={high ? 'percentage' : false} dpr={high ? [1, 1.75] : 1}
        gl={{ antialias: !high, powerPreference: 'high-performance' }} camera={{ fov: 45, near: 0.1, far: 420, position: [0, 5, 14] }}>
        <Wind /><Contents /><Emitted />
        {high && <Watch />}
        {high && (
          <EffectComposer multisampling={4}>
            <Sieve />
            <Bloom luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.7} mipmapBlur />
            <HueSaturation saturation={0.04} /><BrightnessContrast brightness={0.01} contrast={0.07} />
            <Vignette offset={0.25} darkness={0.3} />
          </EffectComposer>
        )}
      </Canvas>
    </Guard>
  )
}

/** Panel beside the scene, or below it on upright screens. The same rule is written in styles.css. */
export const sideBySide = (w: number, h: number) => w > 900 || w / h > 1.2
const panelWidth = (w: number) => Math.min(444, w * 0.46) + 16

/** Eases the camera to a shot and keeps the subject centred in the space the side panel leaves free. */
export function Shot({ at, look = [0, 1.8, 0], panel = true, fov = 45, wide = 11 }: { at: V3; look?: V3; panel?: boolean; fov?: number; wide?: number }) {
  const { camera, size } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const eye = useMemo(() => new THREE.Vector3(...look), [])
  const first = useRef(true)
  const still = useMemo(calm, [])
  const side = sideBySide(size.width, size.height), taken = panelWidth(size.width)
  const freeW = panel && side ? size.width - taken : size.width
  const freeH = panel && !side ? size.height * 0.46 : size.height
  useLayoutEffect(() => {
    cam.fov = fov
    if (panel) cam.setViewOffset(size.width, size.height, side ? taken / 2 : 0, side ? 0 : size.height * 0.24, size.width, size.height)
    else cam.clearViewOffset()
    cam.updateProjectionMatrix()
    return () => { cam.clearViewOffset() }
  }, [cam, size, panel, side, taken, fov])
  useFrame((s, dt) => {
    const e = first.current ? 1 : 1 - Math.exp(-3 * Math.min(dt, 0.05))
    first.current = false
    const T = new THREE.Vector3(...look)
    eye.lerp(T, e)
    // Pull back until `wide` world units fit across the free area.
    const dir = new THREE.Vector3(...at).sub(T), d = dir.length()
    const seen = 2 * d * Math.tan((fov * Math.PI) / 360)
    const need = Math.max(1, (wide / seen) / (freeW / size.height), side || !panel ? 1 : (size.height / freeH) * 0.72)
    dir.multiplyScalar(need).add(T)
    if (!still) { dir.x += s.pointer.x * 0.5; dir.y += s.pointer.y * 0.25 }
    cam.position.lerp(dir, e)
    cam.lookAt(eye)
  })
  return null
}

export interface Theme { top: string; low: string; ground: string; rim: string; accent: string; sun?: string; /** What drifts through the air here. */ air?: LookId }

const SKY_SUN = new THREE.Vector3(-0.42, 0.3, -0.86).normalize()
/** Deep to pale, with a sun, its glow, and brushed high cloud. */
export function Sky({ top, low, r = 300, sun = SKY_SUN, warm = '#ffe6b8' }: { top: string; low: string; r?: number; sun?: THREE.Vector3; warm?: string }) {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) }, w: { value: new THREE.Color(warm) }, sd: { value: sun }, t: wind },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 a; uniform vec3 b; uniform vec3 w; uniform vec3 sd; uniform float t;
      ${NOISE}
      float fbm(vec3 p){ return noise3(p)*.5+noise3(p*2.1)*.27+noise3(p*4.3)*.15+noise3(p*8.7)*.08; }
      void main(){ vec3 d=normalize(v); float h=clamp(d.y,0.,1.); vec3 c=mix(b,a,smoothstep(0.,.62,pow(h,.72))); c=mix(c,a*a*1.05,smoothstep(.45,1.,h)*.45);
        float s=max(dot(d,sd),0.); c=mix(c,w,smoothstep(.28,0.,h)*(.18+.5*pow(max(s,1e-4),3.)));
        c+=w*(pow(max(s,1e-4),9.)*.16+pow(max(s,1e-4),60.)*.35); c=mix(c,vec3(1.5,1.38,1.12),smoothstep(.9972,.9979,s));
        vec2 q=d.xz/(d.y+.16); float n=fbm(vec3(q.x*1.1+t*.006,q.y*2.6,1.7)); float k=smoothstep(.52,.74,n)*smoothstep(.04,.26,d.y)*.72; vec3 cl=mix(vec3(1.02,.99,.98),mix(a,vec3(1.),.62),smoothstep(.55,.86,n)*.55); c=mix(c,cl+w*pow(max(s,1e-4),5.)*.12,k);
        gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  }), [top, low, sun, warm])
  return <mesh geometry={geo('ball', [r, 48, 32])} material={m} raycast={() => null} frustumCulled={false} renderOrder={-10} />
}

export function Sun({ at = [9, 16, 10], c = '#fff0d2', reach = 14, power = 2.75 }: { at?: V3; c?: string; reach?: number; power?: number }) {
  return (
    <>
      <hemisphereLight args={['#cfe2ff', '#a98a9c', 1.28]} />
      <directionalLight position={at} color={c} intensity={power} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.5, 60]} />
      </directionalLight>
    </>
  )
}

const blend = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()
/** The broken rock under a floating island, with turf hanging over its lip. */
const crag = (key: string, R: number, turf: string, rim: string, seed = 0) => build(`crag${key}${R}${turf}${rim}`, k => {
  const A = Math.round(30 + R * 7), prof = [[1, 0], [1.045, -0.06], [1.03, -0.17], [0.955, -0.25], [0.93, -0.36], [0.965, -0.5], [0.88, -0.72], [0.7, -0.98], [0.72, -1.16], [0.5, -1.55], [0.36, -1.7], [0.3, -2.05], [0.12, -2.5], [0.01, -2.75]], q = Math.min(1, R / 8.4)
  const P: number[] = [], C: number[] = [], I: number[] = [], t = new THREE.Color(turf), dark = new THREE.Color(blend(rim, '#3a2350', 0.62)), c = new THREE.Color(), base = new THREE.Color(rim), pale = new THREE.Color(blend(rim, '#ffe9d0', 0.35))
  prof.forEach(([r, y], j) => { for (let i = 0; i < A; i++) { const a = i / A * Math.PI * 2, n = Math.sin(a * 5 + seed) * 0.04 + Math.sin(a * 11 + j * 1.3 + seed) * 0.05 + Math.sin(a * 23 + j * 2.1) * 0.03, w = j < 1 ? 0 : j < 3 ? n * 0.35 : n * (1 + j * 0.16), drip = j === 2 ? Math.max(0, Math.sin(a * 17 + seed) + Math.sin(a * 29)) * 0.055 : 0
    P.push(Math.sin(a) * R * (r + w * r), (y - drip) * R * (0.52 + 0.1 * q) + (j > 3 ? Math.sin(a * 7 + j) * R * 0.035 : 0), Math.cos(a) * R * (r + w * r))
    if (j < 3) c.copy(t).multiplyScalar(1 - j * 0.1); else { c.copy(j % 3 === 1 ? pale : base).lerp(dark, Math.min(0.85, (j - 3) / 11)); c.multiplyScalar(0.92 + Math.sin(a * 13 + j * 3) * 0.08) }
    C.push(c.r, c.g, c.b) } })
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A; I.push(a, a + A, b, b, a + A, b + A) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); k.raw(g, null)
})

/** Laid stone in rings, worn into turf at the edge. Drawn by the shader, so it costs nothing in shapes. */
const floors = new Map<string, THREE.Material>()
const floor = (c: string, turf: string, glow: string) => {
  const key = c + turf + glow; let m = floors.get(key)
  if (!m) floors.set(key, m = painted({ id: 'floor', color: c, rim: 0, brush: 0, uniforms: { turf: { value: new THREE.Color(turf) }, lit: { value: new THREE.Color(glow) }, t: wind }, head: 'uniform vec3 turf; uniform vec3 lit; uniform float t; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }',
    frag: `{ vec2 w=vObj.xz; float r=length(w), a=atan(w.y,w.x)/6.28318+.5; float n=noise3(vec3(w*.8,1.)), n2=noise3(vec3(w*3.3,4.)), n3=noise3(vec3(w*9.,2.));
      float row=floor(r/1.02), f=fract(r/1.02), cnt=max(5.,floor(row*6.2+5.)), ta=a*cnt+hh(vec2(row,3.))*7., id=hh(vec2(floor(mod(ta,cnt)),row)); float j=min(min(f,1.-f)*1.02,min(fract(ta),1.-fract(ta))*6.28*max(r,.4)/cnt);
      vec3 stone=diffuseColor.rgb*(.90+.2*id)+vec3(.055,.03,.0)*(hh(vec2(id,2.))-.5)*2.; stone=mix(stone,vec3(1.),.10); stone*=.93+.14*n2; stone*=mix(.62,1.,smoothstep(.015+.03*n3,.075+.04*n3,j)); stone+=vec3(.07)*smoothstep(.075,.11,j)*(1.-smoothstep(.12,.2,j));
      float ring=smoothstep(.05,.025,abs(r-3.06))+smoothstep(.05,.025,abs(r-6.12)); stone=mix(stone,lit*(1.12+.12*sin(t*1.4)),clamp(ring,0.,1.)*.9);
      vec3 g=turf*(.84+.34*n)*(.92+.18*n3); g=mix(g,g*vec3(1.2,1.12,.75),smoothstep(.55,.75,n2)*.5);
      float e=smoothstep(-.05,.12,r-6.75+(n-.5)*1.5+(n2-.5)*.7); float mossy=smoothstep(.70,.76,n+n2*.22)*smoothstep(1.5,5.,r); diffuseColor.rgb=mix(mix(stone,g*.9,mossy*.75),g,e); }` }))
  return m
}

const ruin = (i: number, c: string, hi: string) => build(`ruin${i}${c}`, k => {
  const h = [5, 2.6, 6.4, 3.4, 6.4, 2.2, 5][i], pale = blend(c, '#fff1da', 0.42)
  k.block(1.35, 0.32, 1.35, pale, [0, 0.16, 0]).block(1.1, 0.24, 1.1, c, [0, 0.42, 0], [0, 0.06, 0]); let y = 0.54
  for (let d = 0; y < h - 0.5; d++) { const q = 0.62 + k.rnd() * 0.3, r = 0.42 - y * 0.012; k.add('cyl', [r, r + 0.012, q - 0.03, 14], d % 2 ? c : pale, [(k.rnd() - 0.5) * 0.05, y + q / 2, (k.rnd() - 0.5) * 0.05], [0, k.rnd(), 0]); k.add('torus', [r - 0.005, 0.028, 5, 16], hi, [0, y + 0.01, 0], [Math.PI / 2, 0, 0], 1, 0.02); y += q }
  if (h > 4) { k.add('cyl', [0.62, 0.44, 0.3, 14], pale, [0, y + 0.13, 0]); k.block(1.25, 0.26, 1.25, c, [0, y + 0.4, 0]) } else for (let q = 0; q < 5; q++) k.block(0.3, 0.26, 0.26, pale, [Math.cos(q * 1.3) * 0.22, y + 0.04, Math.sin(q * 1.3) * 0.22], [k.rnd(), k.rnd() * 3, k.rnd()])
  for (let q = 0; q < 3; q++) k.block(0.5 - q * 0.1, 0.34, 0.42, q % 2 ? c : pale, [0.9 + q * 0.42 - (i % 2) * 2.6, 0.16, 0.5 - q * 0.5], [k.rnd() * 0.6, k.rnd() * 3, 0.2])
})
/** The floating island where each lesson takes place. */
export function Arena({ theme, children, disc = true }: { theme: Theme; children?: ReactNode; disc?: boolean }) {
  const turf = useMemo(() => blend(theme.ground, '#7cc84a', 0.42), [theme]), stone = useMemo(() => blend(theme.ground, '#e2d3c6', 0.42), [theme]), high = useGame(s => s.quality === 'high')
  const edge = useMemo(() => { const r = (i: number) => { const s = Math.sin(i * 53.7 + 3) * 9371.3; return s - Math.floor(s) }, ring = (n: number, k: number, lo: number, hi: number, back: boolean): Spot[] => Array.from({ length: n }, (_, i) => { const a = back ? Math.PI * (0.62 + 0.76 * ((i + r(i + k)) / n)) : ((i + r(i + k)) / n) * Math.PI * 2, R = lo + (hi - lo) * r(i * 3 + k); return { x: Math.sin(a) * R, y: 0, z: Math.cos(a) * R, s: 0.75 + r(i * 7 + k) * 0.6, r: r(i + 9) * 6 } })
    return { grass: ring(high ? 260 : 90, 1, 7.15, 8.25, false), flowers: ring(26, 2, 7.2, 8.1, false), bush: ring(9, 3, 7.3, 8, true), rocks: [...ring(5, 4, 7.3, 8, true), ...ring(5, 8, 7.7, 8.2, false)].map(q => ({ ...q, s: q.s * 0.72 })), gems: ring(4, 5, 7, 7.6, true) } }, [high])
  const isles = useMemo(() => [[-23, -3, -30, 4.2], [21, 2.5, -36, 5], [-9, 5.5, -52, 4], [36, -5, -22, 3.4], [-40, 6, -44, 5.4], [7, -7, -29, 2.6]] as const, [])
  const grass = useMemo(() => painted({ id: 'tuft' + turf, color: new THREE.Color(turf).multiplyScalar(1.02), vertexColors: true, brush: 0, rim: 0.3, uniforms: { wt: wind }, vhead: 'uniform float wt;', vert: 'transformed.x += sin(wt*2.+instanceMatrix[3].x*1.3+instanceMatrix[3].z)*.12*position.y;' }), [turf])
  return (
    <>
      <Sky top={theme.top} low={theme.low} />
      <fog attach="fog" args={[theme.low, 26, 120]} />
      <Sun c={theme.sun} />
      <Clouds n={11} r={120} y={16} size={2.3} c={blend('#ffffff', theme.low, 0.22)} />
      <Clouds n={9} r={64} y={-20} size={1.8} c={blend('#ffffff', theme.low, 0.4)} />
      <Particles kind="pollen" c={theme.accent} n={60} r={13} d={8} h={9} size={1.3} position={[0, 0, -4]} />
      {theme.air && <Particles kind={theme.air} n={80} r={12} d={8} h={9} position={[0, -0.5, -4.4]} />}
      {isles.map(([x, y, z, R], i) => <Bob key={i} position={[x, y, z]} h={0.35} w={0.35 + i * 0.05}><mesh geometry={crag('isle' + (i % 2), R, turf, theme.rim, i)} material={hued} raycast={() => null} /><mesh geometry={geo('circle', [R * 1.01, 30])} material={mat({ c: turf })} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} />
        {i !== 5 && <mesh material={fallMat()} position={[R * 0.45, -R * 1.5, R * 0.93]} rotation={[0, 0.3, 0]} raycast={() => null}><planeGeometry args={[R * 0.32, R * 3]} /></mesh>}</Bob>)}
      <Trees kind={i2k(theme)} at={isles.flatMap(([x, y, z, R], i) => [0, 1, 2].slice(0, R > 3 ? 3 : 1).map(j => ({ x: x + Math.cos(j * 2.3 + i) * R * 0.5, y: y - 0.1, z: z + Math.sin(j * 2.3 + i) * R * 0.45, s: R * (0.2 + ((i + j) % 3) * 0.05), r: j + i })))} />
      {disc && (
        <group>
          <Floor m={floor(stone, turf, theme.accent)} />
          <Model of={crag('main', 8.4, turf, theme.rim)} o={0} cast={false} />
          <Lots of={tuft} m={grass} at={edge.grass} cast={false} /><Lots of={flower('#ffffff')} at={edge.flowers.slice(0, 13)} cast={false} /><Lots of={flower(blend(theme.accent, '#ffffff', 0.25), '#fff3b0')} at={edge.flowers.slice(13)} cast={false} />
          <Bushes at={edge.bush} lo={blend(turf, '#1f5a52', 0.55)} hi={blend(turf, '#e6f27a', 0.4)} id="arena" />
          <Lots of={rock(1, blend(theme.rim, '#d8d0dc', 0.45), turf)} at={edge.rocks} o={0.03} /><Lots of={crystal(theme.accent, blend(theme.accent, '#ffffff', 0.6))} m={gem} at={edge.gems.map(q => ({ ...q, s: q.s * 0.5 }))} />
          {Array.from({ length: 7 }, (_, i) => {
            const a = Math.PI + (i / 6) * Math.PI
            return (
              <group key={i} position={[Math.cos(a) * 7.8, 0, Math.sin(a) * 7.4]} rotation={[0, -a + Math.PI / 2, 0]}>
                <Model of={ruin(i, blend(theme.rim, '#cfc4cf', 0.5), theme.accent)} o={0.025} />
                <Bob position={[0, [6.2, 3.6, 7.6, 4.5, 7.6, 3.2, 6.2][i], 0]} spin={0.6}><M g="oct" a={[0.24, 0]} c={theme.accent} glow={1.7} s={[0.8, 1.5, 0.8]} /></Bob>
              </group>
            )
          })}
        </group>
      )}
      {children}
    </>
  )
}
const pools = new Map<string, THREE.ShaderMaterial>()
const pool = (deep: string, pale: string, R: number) => { const key = deep + pale + R; let m = pools.get(key); if (!m) pools.set(key, m = new THREE.ShaderMaterial({ uniforms: { t: wind, a: { value: new THREE.Color(deep) }, b: { value: new THREE.Color(pale) }, R: { value: R } },
  vertexShader: 'varying vec2 w; varying vec3 e; void main(){ w=position.xz; vec4 p=modelMatrix*vec4(position,1.); e=cameraPosition-p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: `varying vec2 w; varying vec3 e; uniform float t; uniform vec3 a; uniform vec3 b; uniform float R; ${NOISE}
    vec2 h(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
    float cell(vec2 p){ vec2 i=floor(p), f=fract(p); float c=8., d=8.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=.5+.5*sin(t*.7+6.28*h(i+g)); float q=length(g+o-f); if(q<c){d=c;c=q;} else if(q<d) d=q; } return d-c; }
    void main(){ float r=length(w)/R, n=noise3(vec3(w*.7+t*.12,t*.2)), m=noise3(vec3(w*2.2-t*.2,t*.3)); vec3 c=mix(a,b,smoothstep(.35,1.05,r+n*.25)); c*=.86+.26*n; float l=1.-smoothstep(.01,.11,cell(w*.55+vec2(n,m)*.35)); c=mix(c,mix(b,vec3(1.),.6),l*(.22+.35*smoothstep(.5,1.,r)));
      float s=smoothstep(.80,.88,m)*smoothstep(.5,.7,n); c+=vec3(.6,.58,.5)*s; float f=smoothstep(.955,.975,r+(m-.5)*.05)+(smoothstep(.90,.91,r+(n-.5)*.05)-smoothstep(.92,.935,r+(n-.5)*.05))*.6; c=mix(c,vec3(1.),clamp(f,0.,1.)*.85); c=mix(c,vec3(.8,.92,1.),pow(clamp(1.-normalize(e).y,0.,1.),3.)*.4); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); return m }
/** An island holding a pool, for the chambers that are played over water. */
export function Basin({ theme, y, r = 9.2, deep = '#0f4f9a', pale = '#3fc4d8' }: { theme: Theme; y: number; r?: number; deep?: string; pale?: string }) {
  const turf = blend(theme.ground, '#7cc84a', 0.42), stone = blend(theme.rim, '#cfc4cf', 0.5)
  const g = useMemo(() => new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), [r])
  const falls = [2.5, 3.9]
  return <group position={[0, y, 0]}><mesh geometry={g} material={pool(deep, pale, r)} raycast={() => null} /><Model of={crag('basin', r + 0.55, turf, theme.rim, 2)} o={0} cast={false} position={[0, 0.05, 0]} />
    <Model of={build('kerb' + r + stone, k => { k.ring(r + 0.22, 0.02, Math.round(r * 5.2), 0.5, 0.62, stone); k.ring(r + 0.24, 0.26, Math.round(r * 4), 0.1, 0.5, blend(stone, '#fff1da', 0.5)) })} o={0.025} />
    {falls.map(a => <mesh key={a} material={fallMat()} position={[Math.sin(a) * (r + 0.62), -4.2, Math.cos(a) * (r + 0.62)]} rotation={[0, a, 0]} raycast={() => null}><planeGeometry args={[1.7, 9]} /></mesh>)}
    {[2.2, 2.75, 3.55, 4.1].map((a, i) => <group key={a} position={[Math.sin(a) * (r + 0.1), 0, Math.cos(a) * (r + 0.1)]} rotation={[0, a + Math.PI, 0]}><Model of={ruin([1, 2, 4, 3][i], stone, theme.accent)} o={0.025} /></group>)}
    <Lots of={lily} at={LILIES.map(([a, q, s]) => ({ x: Math.sin(a) * r * q, y: 0.02, z: Math.cos(a) * r * q, s, r: a * 3 }))} cast={false} /></group>
}
const LILIES = [[0.7, 0.9, 1], [0.85, 0.82, 0.7], [2.0, 0.88, 1.1], [2.9, 0.9, 0.9], [3.4, 0.86, 1.2], [4.4, 0.9, 1], [5.5, 0.9, 0.9], [5.65, 0.82, 0.65]] as const
const lily = build('lily', k => { k.raw(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 18, 1, false, 0.3, 5.7), '#4fa85a', [0, 0, 0]); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = i * 1.047 + j * 0.5; k.raw(new THREE.OctahedronGeometry(1), j ? '#fff0f6' : '#ff9ac0', [0.12 + Math.cos(a) * (0.13 - j * 0.05), 0.09 + j * 0.05, Math.sin(a) * (0.13 - j * 0.05)], [0, -a, 0.6 + j * 0.4], [0.12, 0.022, 0.06]) } k.add('ball', [0.04, 8, 6], '#ffd23f', [0.12, 0.17, 0]) })

/** A flat disc whose object space lies along x and z, which is what the paving shader expects. */
const discGeo = new THREE.CircleGeometry(8.42, 72).rotateX(-Math.PI / 2)
const Floor = ({ m }: { m: THREE.Material }) => <mesh geometry={discGeo} material={m} receiveShadow />
const i2k = (t: Theme): TreeKind => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(t.ground).getHSL(h); return h.h > 0.6 && h.h < 0.92 ? 'violet' : h.h < 0.1 || h.h >= 0.92 ? 'blossom' : h.h > 0.45 ? 'pine' : 'round' }
