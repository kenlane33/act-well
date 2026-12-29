import { useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame, type Coat, type Hat } from '../store'
import { M } from './toon'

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

function Head({ coat, hat = 'none' }: { coat: Coat; hat?: Hat }) {
  const c = COATS[coat]
  const eyes = useRef<THREE.Group>(null!), ears = useRef<THREE.Group>(null!)
  const off = useMemo(() => Math.random() * 5, [])
  useFrame(s => {
    const t = s.clock.elapsedTime + off
    eyes.current.scale.y = t % 3.7 < 0.12 ? 0.1 : 1
    ears.current.children[0].rotation.x = t % 5.3 < 0.2 ? 0.25 : 0
  })
  return (
    <group>
      <M g="ball" a={[0.46, 24, 18]} c={c.fur} s={[1.06, 0.92, 0.94]} o={0.025} />
      <M g="ball" a={[0.3, 20, 16]} c={c.point} p={[0, -0.07, 0.235]} s={[1, 0.95, 0.82]} />
      <M g="ball" a={[0.15, 16, 12]} c={c.point} p={[0, -0.13, 0.42]} s={[1.15, 0.78, 0.8]} />
      <M g="cone" a={[0.045, 0.05, 3]} c={c.ear} p={[0, -0.07, 0.545]} r={[0.5, 0, Math.PI]} />
      <group ref={eyes} position={[0, 0.045, 0]}>
        {[-1, 1].map(k => (
          <group key={k} position={[k * 0.2, 0, 0.375]} rotation={[0, k * 0.42, k * 0.16]}>
            <M g="ball" a={[0.115, 16, 14]} c="#241420" s={[1.12, 1.12, 0.42]} />
            <M g="ball" a={[0.115, 16, 14]} c="#3b9bff" glow={1.15} s={[1, 1, 0.5]} />
            <M g="ball" a={[0.06, 10, 10]} c="#0b1026" p={[0, 0, 0.05]} s={[0.62, 1.4, 0.4]} />
            <M g="ball" a={[0.026, 8, 8]} c="#ffffff" glow={1} p={[0.035, 0.05, 0.075]} />
          </group>
        ))}
      </group>
      <group ref={ears}>
        {[-1, 1].map(k => (
          <group key={k} position={[k * 0.3, 0.37, -0.02]} rotation={[0, 0, -k * 0.34]}>
            <M g="cone" a={[0.21, 0.46, 4]} c={c.point} s={[1, 1, 0.5]} r={[0, Math.PI / 4, 0]} o={0.022} />
            <M g="cone" a={[0.12, 0.3, 4]} c={c.ear} p={[0, -0.03, 0.075]} s={[1, 1, 0.4]} r={[0, Math.PI / 4, 0]} />
          </group>
        ))}
      </group>
      {[-1, 1].map(k => [0.08, -0.08].map(a =>
        <M key={k + '' + a} a={[0.3, 0.008, 0.008]} c="#fffaf0" p={[k * 0.32, -0.12 + a * 0.4, 0.42]} r={[0, -k * 0.5, k * a * 2]} />))}
      {hat === 'leaf' && <group position={[0, 0.34, 0.12]} rotation={[-0.35, 0, 0]}>
        <M g="torus" a={[0.34, 0.03, 6, 24]} c="#4f8f3a" r={[Math.PI / 2, 0, 0]} />
        {[-2, -1, 0, 1, 2].map(i => <M key={i} g="ball" a={[0.09, 8, 6]} c="#7ccf4f" p={[Math.sin(i * 0.55) * 0.34, 0.06, Math.cos(i * 0.55) * 0.34]} s={[0.5, 1.2, 0.3]} o={0.012} />)}
      </group>}
      {hat === 'wizard' && <group position={[0, 0.42, -0.02]} rotation={[-0.12, 0, 0.08]}>
        <M g="cyl" a={[0.44, 0.44, 0.04, 20]} c="#4a3fa8" o={0.02} /><M g="cone" a={[0.27, 0.66, 14]} c="#5a4dc8" p={[0, 0.34, 0]} o={0.02} />
        <M g="torus" a={[0.255, 0.035, 6, 20]} c="#ffd257" p={[0, 0.06, 0]} r={[Math.PI / 2, 0, 0]} /><M g="oct" a={[0.08, 0]} c="#ffe27a" glow={1.8} p={[0, 0.7, 0]} />
      </group>}
      {hat === 'crown' && <group position={[0, 0.43, 0]}>
        <M g="cyl" a={[0.22, 0.2, 0.12, 12]} c="#ffcf4a" o={0.016} />
        {[0, 1, 2, 3, 4].map(i => <M key={i} g="cone" a={[0.05, 0.14, 4]} c="#ffcf4a" p={[Math.sin(i * 1.257) * 0.19, 0.12, Math.cos(i * 1.257) * 0.19]} />)}
        <M g="oct" a={[0.05, 0]} c="#3b9bff" glow={1.6} p={[0, 0, 0.21]} />
      </group>}
    </group>
  )
}

function Tail({ c, base = -0.7, curl = 0.28, sway = 0.16 }: { c: string; base?: number; curl?: number; sway?: number }) {
  const segs = useRef<THREE.Group[]>([])
  useFrame(s => segs.current.forEach((g, i) => {
    g.rotation.y = 0
    g.rotation.z = Math.sin(s.clock.elapsedTime * 2 - i * 0.7) * sway
    g.rotation.x = i === 0 ? base : curl
  }))
  const seg = (i: number): React.ReactNode => i > 6 ? null : (
    <group ref={g => { if (g) segs.current[i] = g }} position={[0, i ? 0.16 : 0, 0]}>
      <M g="cap" a={[0.055 - i * 0.003, 0.15, 4, 8]} c={c} p={[0, 0.08, 0]} o={0.018} />
      {seg(i + 1)}
    </group>
  )
  return <>{seg(0)}</>
}

type G = Omit<ThreeElements['group'], 'args'>
/** The hero: a small upright Siamese in a travelling cape. Faces +z. */
export function Hero({ anim, coat, cape, hat, ...rest }: G & { anim?: RefObject<CatAnim>; coat?: Coat; cape?: string; hat?: Hat }) {
  const s = useGame()
  const ct = coat ?? s.coat, cp = cape ?? s.cape, c = COATS[ct]
  const own = useRef(restAnim())
  const a = anim ?? own
  const root = useRef<THREE.Group>(null!), legL = useRef<THREE.Group>(null!), legR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!), armR = useRef<THREE.Group>(null!), cloak = useRef<THREE.Group>(null!), head = useRef<THREE.Group>(null!)
  const ph = useRef(0)
  useFrame((st, dt) => {
    const d = Math.min(dt, 0.05), A = a.current, t = st.clock.elapsedTime, e = 1 - Math.exp(-14 * d)
    ph.current += d * (4 + A.speed * 1.35)
    const w = Math.min(1, A.speed / 6), sw = Math.sin(ph.current) * w * 0.95
    const to = (o: THREE.Object3D, k: 'x' | 'z', v: number) => { o.rotation[k] += (v - o.rotation[k]) * e }
    to(legL.current, 'x', A.air ? 0.5 : sw); to(legR.current, 'x', A.air ? -0.6 : -sw)
    to(armL.current, 'x', A.cheer ? -2.7 : A.glide ? -0.2 : A.air ? -1 : -sw); to(armR.current, 'x', A.cheer ? -2.7 : A.glide ? -0.2 : A.air ? -1 : sw)
    to(armL.current, 'z', A.glide ? -1.5 : A.cheer ? -0.3 : -0.22); to(armR.current, 'z', A.glide ? 1.5 : A.cheer ? 0.3 : 0.22)
    to(cloak.current, 'x', A.glide ? 1.05 : 0.12 + w * 0.75 + Math.sin(t * 5) * 0.05 * (1 + w) + (A.air ? 0.5 : 0))
    cloak.current.scale.x += ((A.glide ? 2.3 : 1) - cloak.current.scale.x) * e
    to(root.current, 'x', A.hurt ? -0.5 : A.glide ? 0.35 : w * 0.14)
    root.current.position.y = A.cheer ? Math.abs(Math.sin(t * 7)) * 0.35 : Math.abs(Math.sin(ph.current)) * 0.07 * w + (w < 0.05 ? Math.sin(t * 2.2) * 0.012 : 0)
    to(head.current, 'z', A.hurt ? 0.4 : Math.sin(t * 0.9) * 0.05)
  })
  return (
    <group {...rest}>
      <group ref={root}>
        <M g="cap" a={[0.25, 0.26, 6, 16]} c={c.fur} p={[0, 0.56, 0]} o={0.022} />
        <M g="ball" a={[0.2, 14, 12]} c="#fffaf0" p={[0, 0.6, 0.12]} s={[0.85, 1.2, 0.7]} />
        {[[legL, -1], [legR, 1]].map(([r, k]) => (
          <group key={k as number} ref={r as RefObject<THREE.Group>} position={[(k as number) * 0.13, 0.36, 0]}>
            <M g="cap" a={[0.085, 0.16, 4, 10]} c={c.point} p={[0, -0.16, 0]} o={0.018} />
            <M g="ball" a={[0.11, 12, 10]} c={c.point} p={[0, -0.28, 0.05]} s={[1, 0.7, 1.3]} o={0.018} />
          </group>
        ))}
        {[[armL, -1], [armR, 1]].map(([r, k]) => (
          <group key={k as number} ref={r as RefObject<THREE.Group>} position={[(k as number) * 0.25, 0.77, 0.03]}>
            <M g="cap" a={[0.068, 0.24, 4, 10]} c={c.point} p={[0, -0.18, 0]} o={0.018} />
          </group>
        ))}
        <group ref={cloak} position={[0, 0.88, -0.05]}>
          <M g="cyl" a={[0.17, 0.42, 0.74, 14, 1, 1, Math.PI / 2, Math.PI] as number[]} c={cp} two p={[0, -0.36, -0.06]} />
          <M g="cyl" a={[0.425, 0.44, 0.06, 14, 1, 1, Math.PI / 2, Math.PI] as number[]} c="#ffd257" two p={[0, -0.71, -0.06]} />
        </group>
        <M g="torus" a={[0.19, 0.065, 8, 20]} c={cp} p={[0, 0.9, 0]} r={[Math.PI / 2 - 0.1, 0, 0]} o={0.016} />
        <M g="oct" a={[0.07, 0]} c="#ffd257" p={[0, 0.86, 0.24]} o={0.012} />
        <group position={[0, 0.42, -0.2]}><Tail c={c.point} base={-1.1} curl={0.34} /></group>
        <group ref={head} position={[0, 1.28, 0.03]}><Head coat={ct} hat={hat ?? s.hat} /></group>
      </group>
    </group>
  )
}

/** A shrine guardian: a Siamese sitting tall, tail wrapped round. */
export function Sitter({ coat = 'seal', hat, ...rest }: G & { coat?: Coat; hat?: Hat }) {
  const c = COATS[coat], head = useRef<THREE.Group>(null!)
  useFrame(s => { head.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.25 })
  return (
    <group {...rest}>
      <M g="ball" a={[0.42, 20, 16]} c={c.fur} p={[0, 0.36, -0.06]} s={[0.95, 0.95, 1.1]} o={0.024} />
      <M g="cap" a={[0.25, 0.42, 6, 16]} c={c.fur} p={[0, 0.72, 0.08]} r={[-0.18, 0, 0]} o={0.024} />
      <M g="ball" a={[0.2, 14, 12]} c="#fffaf0" p={[0, 0.78, 0.24]} s={[0.9, 1.4, 0.6]} />
      {[-1, 1].map(k => <group key={k}>
        <M g="cap" a={[0.075, 0.5, 4, 10]} c={c.point} p={[k * 0.12, 0.32, 0.36]} o={0.018} />
        <M g="ball" a={[0.1, 10, 8]} c={c.point} p={[k * 0.12, 0.06, 0.42]} s={[1, 0.7, 1.3]} o={0.018} />
        <M g="ball" a={[0.12, 10, 8]} c={c.point} p={[k * 0.33, 0.08, 0.22]} s={[0.9, 0.6, 1.5]} o={0.018} />
      </group>)}
      <M g="torus" a={[0.21, 0.04, 8, 20]} c="#ffd257" p={[0, 1.02, 0.13]} r={[Math.PI / 2 - 0.2, 0, 0]} />
      <group position={[0, 0.14, -0.42]}><Tail c={c.point} base={-0.9} curl={0.4} sway={0.1} /></group>
      <group ref={head} position={[0, 1.36, 0.16]}><Head coat={coat} hat={hat} /></group>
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
