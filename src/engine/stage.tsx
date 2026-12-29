import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { create } from 'zustand'
import * as THREE from 'three'
import { calm, useGame } from '../store'
import { M, mat, geo, type V3 } from './toon'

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

export function Stage() {
  const high = useGame(s => s.quality === 'high')
  return (
    <Guard>
      <Canvas className="stage" flat shadows={high ? 'percentage' : false} dpr={high ? [1, 1.75] : 1}
        gl={{ antialias: !high, powerPreference: 'high-performance' }} camera={{ fov: 45, near: 0.1, far: 420, position: [0, 5, 14] }}>
        <Contents />
        {high && (
          <EffectComposer multisampling={4}>
            <Bloom luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.75} mipmapBlur />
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

export interface Theme { top: string; low: string; ground: string; rim: string; accent: string; sun?: string }

export function Sky({ top, low, r = 300 }: { top: string; low: string; r?: number }) {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 a; uniform vec3 b;
      void main(){ float t = smoothstep(-.05,.62,v.y); gl_FragColor = vec4(mix(b,a,floor(t*14.)/14.*.5+t*.5),1.);
      #include <colorspace_fragment>
      }`,
  }), [top, low])
  return <mesh geometry={geo('ball', [r, 32, 24])} material={m} raycast={() => null} frustumCulled={false} />
}

/** Fat cel-shaded cumulus drifting round the horizon. */
export function Clouds({ n = 12, r = 90, y = 24, c = '#ffffff', size = 1 }: { n?: number; r?: number; y?: number; c?: string; size?: number }) {
  const ref = useRef<THREE.Group>(null!)
  const puffs = useMemo(() => Array.from({ length: n }, (_, i) => {
    const rnd = (k: number) => { const s = Math.sin(i * 91.7 + k * 17.3) * 4373.1; return s - Math.floor(s) }
    const ang = (i / n) * Math.PI * 2 + rnd(1) * 0.4, rad = r * (0.85 + rnd(2) * 0.4)
    return { p: [Math.cos(ang) * rad, y * (0.7 + rnd(3) * 0.8), Math.sin(ang) * rad] as V3, ang, s: (0.8 + rnd(4)) * size }
  }), [n, r, y, size])
  useFrame((_, dt) => { ref.current.rotation.y += dt * 0.004 })
  return (
    <group ref={ref}>
      {puffs.map((q, i) => (
        <group key={i} position={q.p} rotation={[0, -q.ang + Math.PI / 2, 0]} scale={q.s}>
          {[[0, 0, 5], [-5, -1, 3.6], [5, -0.8, 4], [-9, -2, 2.4], [9.4, -1.8, 2.6]].map(([x, yy, s], j) =>
            <mesh key={j} geometry={geo('ball', [1, 14, 10])} material={mat({ c })} position={[x, yy, 0]} scale={[s * 1.25, s * 0.72, s * 0.8]} />)}
        </group>
      ))}
    </group>
  )
}

/** Drifting motes of light. */
export function Motes({ n = 60, r = 12, h = 8, c = '#fff3b0', size = 0.07, fall = 0.25, front = r }: { front?: number; n?: number; r?: number; h?: number; c?: string; size?: number; fall?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const seeds = useMemo(() => Array.from({ length: n }, () => [(Math.random() - 0.5) * 2 * r, Math.random() * h, front - Math.random() * (r + front), Math.random() * 6]), [n, r, h, front])
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(s => {
    const t = s.clock.elapsedTime
    seeds.forEach(([x, y, z, k], i) => {
      const yy = (((y + t * fall) % h) + h) % h
      o.position.set(x + Math.sin(t * 0.6 + k) * 0.6, yy, z + Math.cos(t * 0.5 + k) * 0.6)
      o.scale.setScalar(size * (0.6 + 0.4 * Math.sin(t * 2 + k)) * Math.min(1, yy, h - yy))
      o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo('oct', [1, 0]), mat({ c, glow: 1.8 }), n]} frustumCulled={false} raycast={() => null} />
}

/** A ring of sparks. Change `go` to fire it. */
export function Burst({ go, p = [0, 2, 0], c = '#ffe27a', n = 34 }: { go: number; p?: V3; c?: string; n?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const age = useRef(9)
  const dirs = useMemo(() => Array.from({ length: n }, () => new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 3.4)), [n])
  const o = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => { if (go) age.current = 0 }, [go])
  useFrame((_, dt) => {
    age.current += Math.min(dt, 0.05)
    const t = age.current
    ref.current.visible = t < 1.3
    if (t >= 1.3) return
    dirs.forEach((d, i) => {
      o.position.copy(d).multiplyScalar(1 - Math.exp(-3 * t)); o.position.y -= t * t * 1.6
      o.rotation.set(t * 5 + i, t * 4, 0); o.scale.setScalar(0.17 * Math.max(0, 1 - t / 1.3)); o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} position={p} visible={false} args={[geo('oct', [1, 0]), mat({ c, glow: 2.2 }), n]} frustumCulled={false} raycast={() => null} />
}

export function Sun({ at = [9, 16, 10], c = '#fff2d8', reach = 14, power = 2.6 }: { at?: V3; c?: string; reach?: number; power?: number }) {
  return (
    <>
      <hemisphereLight args={['#dfefff', '#8a6f8f', 1.5]} />
      <directionalLight position={at} color={c} intensity={power} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.5, 60]} />
      </directionalLight>
    </>
  )
}

/** The floating rock where each lesson takes place. */
export function Arena({ theme, children, disc = true }: { theme: Theme; children?: ReactNode; disc?: boolean }) {
  return (
    <>
      <Sky top={theme.top} low={theme.low} />
      <fog attach="fog" args={[theme.low, 30, 150]} />
      <Sun c={theme.sun} />
      <Clouds n={10} r={60} y={2} size={1.1} />
      <Clouds n={7} r={46} y={-16} size={1.3} />
      <Motes c={theme.accent} front={3.5} />
      {disc && (
        <group>
          <M g="cyl" a={[8.4, 8, 0.7, 40]} c={theme.ground} p={[0, -0.35, 0]} o={0.05} />
          <M g="cyl" a={[8, 5.6, 1.6, 11]} c={theme.rim} p={[0, -1.5, 0]} flat />
          <M g="cone" a={[5.6, 6, 9]} c={theme.rim} p={[0, -5.3, 0]} r={[Math.PI, 0.4, 0]} flat />
          <M g="ring" a={[7.4, 7.65, 64]} c={theme.accent} glow={1.25} p={[0, 0.012, 0]} r={[-Math.PI / 2, 0, 0]} />
          {Array.from({ length: 7 }, (_, i) => {
            const a = Math.PI + (i / 6) * Math.PI
            return (
              <group key={i} position={[Math.cos(a) * 7.8, 0, Math.sin(a) * 7.4]} rotation={[0, -a, 0]}>
                <M g="cyl" a={[0.28, 0.38, 1.5 + (i % 3) * 0.7, 7]} c={theme.rim} p={[0, 0.8, 0]} o={0.03} flat />
                <M g="oct" a={[0.16, 0]} c={theme.accent} glow={1.8} p={[0, 2.1 + (i % 3) * 0.35, 0]} />
              </group>
            )
          })}
        </group>
      )}
      {children}
    </>
  )
}
