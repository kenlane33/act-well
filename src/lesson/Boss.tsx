import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Bob, M, Move, Sign } from '../engine/toon'
import type { BossId } from './types'

const Eyes = ({ c = '#ff5a4d', w = 0.32, s = 0.16, y = 0, z = 0.8 }: { c?: string; w?: number; s?: number; y?: number; z?: number }) =>
  <>{[-1, 1].map(k => <M key={k} g="ball" a={[s, 12, 10]} c={c} glow={2} p={[k * w, y, z]} r={[0, 0, k * 0.5]} s={[1.2, 0.62, 0.5]} />)}</>

function Splicer() {
  const ref = useRef<THREE.Group>(null!)
  useFrame(s => ref.current.children.forEach((c, i) => { c.position.x = Math.sin(s.clock.elapsedTime * 1.7 - i * 0.5) * (0.5 - i * 0.02) * (i > 0 ? 1 : 0.7) }))
  // Two clauses fused with nothing but a comma: a serpent with a head at each end.
  return (
    <group ref={ref}>
      <group position={[0, 3.3, 0.9]}><M g="ball" a={[0.66, 18, 14]} c="#3e7a58" s={[1, 0.8, 1.25]} o={0.04} /><Eyes z={0.66} y={0.18} />
        <M g="cone" a={[0.1, 0.4, 5]} c="#f6efd8" p={[-0.22, -0.5, 0.6]} r={[Math.PI, 0, 0]} /><M g="cone" a={[0.1, 0.4, 5]} c="#f6efd8" p={[0.22, -0.5, 0.6]} r={[Math.PI, 0, 0]} /></group>
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} position={[0, 2.8 - i * 0.4, 0.5 - i * 0.2]}><M g="ball" a={[0.52 + (i % 2) * 0.06, 14, 12]} c={i % 2 ? '#57a06f' : '#3e7a58'} o={0.035} />
          {i === 3 && <Sign text="," w={1} h={1.2} max={1.5} position={[0, 0.25, 0.62]} c="#ff8a7a" font="display" />}</group>
      ))}
    </group>
  )
}
const Golem = () => (
  <group>
    <M g="rbox" a={[2, 1.7, 1.2, 3, 0.16]} c="#8c93a8" p={[0, 1.9, 0]} o={0.045} />
    <M g="rbox" a={[1.1, 0.85, 1, 3, 0.14]} c="#a2a9bd" p={[0, 3.2, 0.1]} o={0.04} /><group position={[0, 3.25, 0]}><Eyes c="#ffb52e" z={0.6} w={0.25} /></group>
    {[-1, 1].map(k => <group key={k}>
      <M g="rbox" a={[0.7, 1.7, 0.7, 3, 0.14]} c="#777e95" p={[k * 1.45, 1.6, 0.15]} r={[0, 0, k * 0.18]} o={0.04} />
      <M g="rbox" a={[0.75, 1, 0.8, 3, 0.14]} c="#777e95" p={[k * 0.55, 0.5, 0]} o={0.04} /></group>)}
    <Sign text="y = ?" w={1.6} h={0.8} max={0.7} position={[0, 1.95, 0.63]} c="#ffd98a" font="display" />
    <M g="ball" a={[0.4, 8, 6]} c="#6da35a" p={[-0.8, 2.75, 0]} s={[1.4, 0.5, 1]} flat />
  </group>
)
function Moth() {
  const l = useRef<THREE.Group>(null!), r = useRef<THREE.Group>(null!)
  useFrame(s => { const a = Math.sin(s.clock.elapsedTime * 6) * 0.45; l.current.rotation.y = a; r.current.rotation.y = -a })
  return (
    <Bob h={0.25} position={[0, 2.4, 0]}>
      <M g="cap" a={[0.36, 1, 6, 14]} c="#2b2440" o={0.035} /><group position={[0, 0.72, 0]}><M g="ball" a={[0.4, 14, 12]} c="#3b3158" o={0.03} /><Eyes c="#b98cff" z={0.36} w={0.18} s={0.14} /></group>
      {[[l, -1], [r, 1]].map(([ref, k]) => (
        <group key={k as number} ref={ref as React.RefObject<THREE.Group>}>
          <M g="ball" a={[1, 18, 12]} c="#5b4b8a" p={[(k as number) * 1.2, 0.5, -0.1]} s={[1.05, 0.85, 0.09]} r={[0, 0, (k as number) * 0.4]} o={0.035} />
          <M g="ball" a={[0.7, 18, 12]} c="#4a3d73" p={[(k as number) * 0.95, -0.6, -0.1]} s={[1, 0.85, 0.09]} o={0.035} />
          <M g="ball" a={[0.3, 14, 12]} c="#b98cff" glow={1.1} p={[(k as number) * 1.35, 0.6, 0.02]} s={[1, 1, 0.12]} />
        </group>
      ))}
    </Bob>
  )
}
const Fog = () => (
  <Bob h={0.2} position={[0, 1.7, 0]}>
    {[[0, 0, 0, 1.15], [-0.95, -0.3, 0.1, 0.8], [0.95, -0.25, 0.1, 0.85], [0.4, 0.85, 0, 0.75], [-0.5, 0.75, 0, 0.7], [0, -0.7, 0.2, 0.8]].map(([x, y, z, s], i) =>
      <Bob key={i} h={0.08} w={1 + i * 0.2} position={[x, y, z]}><M g="ball" a={[s, 16, 12]} c={i % 2 ? '#7d6fb0' : '#6a5d9c'} o={0.03} /></Bob>)}
    <group position={[0, 0.35, 0.45]}><Eyes c="#8effd8" z={0.72} w={0.36} s={0.2} /></group>
    <M g="ball" a={[0.12, 10, 8]} c="#8effd8" glow={2} p={[0.75, 0.95, 0.68]} /><M g="ball" a={[0.09, 10, 8]} c="#8effd8" glow={2} p={[-0.95, 0.1, 0.9]} />
  </Bob>
)
const Page = () => (
  <Bob h={0.22} position={[0, 2.2, 0]}>
    <group rotation={[0.05, 0, 0.06]}>
      <M g="rbox" a={[2.3, 3, 0.12, 2, 0.05]} c="#f4f1ea" o={0.045} />
      {[0.4, 0, -0.4, -0.8].map(y => <M key={y} a={[1.7, 0.03, 0.02]} c="#b9c6dd" p={[0, y - 0.15, 0.07]} />)}
      {[-1, 1].map(k => <M key={k} g="ball" a={[0.26, 14, 12]} c="#241420" p={[k * 0.45, 0.85, 0.07]} s={[0.8, 1.2, 0.3]} />)}
      <Eyes c="#ff7a3c" z={0.18} w={0.45} s={0.1} y={0.82} /><M g="ball" a={[0.3, 14, 10]} c="#241420" p={[0, -0.05, 0.07]} s={[1.3, 0.7, 0.25]} />
    </group>
  </Bob>
)
const Moon = () => (
  <Bob h={0.18} position={[0, 2.5, 0]}>
    <M g="ball" a={[1.4, 24, 18]} c="#2c3f77" o={0.05} /><M g="torus" a={[1.9, 0.07, 8, 48]} c="#9fd0ff" glow={1.6} r={[1.3, 0.3, 0]} />
    <group position={[0, 0.2, 0.55]}><Eyes c="#9fd0ff" z={0.8} w={0.45} s={0.24} /></group>
    {[-1, 1].map(k => <M key={k} g="cone" a={[0.5, 1, 4]} c="#223264" p={[k * 0.85, 1.35, 0]} r={[0, 0.8, -k * 0.4]} o={0.04} />)}
  </Bob>
)
const Bell = () => {
  const ref = useRef<THREE.Group>(null!)
  useFrame(s => { ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 1.8) * 0.16 })
  return (
    <group position={[0, 4.5, 0]}><M g="cyl" a={[0.12, 0.12, 3.4, 8]} c="#5a4a68" r={[0, 0, Math.PI / 2]} o={0.03} />
      <group ref={ref}><M g="cyl" a={[0.5, 1, 1.6, 22]} c="#c98f3c" p={[0, -1.2, 0]} o={0.045} /><M g="ball" a={[0.5, 18, 12]} c="#c98f3c" p={[0, -0.4, 0]} s={[1, 0.6, 1]} o={0.04} /><M g="cyl" a={[1, 1.38, 0.6, 22]} c="#b0762c" p={[0, -2.25, 0]} o={0.045} /><M g="torus" a={[0.92, 0.07, 8, 30]} c="#f0c060" p={[0, -1.8, 0]} r={[Math.PI / 2, 0, 0]} />
        <M g="ball" a={[0.3, 14, 10]} c="#8a5638" p={[0, -2.75, 0]} o={0.03} /><group position={[0, -1.35, 0]}><Eyes c="#ff5a4d" z={0.82} w={0.32} s={0.2} /></group>
        {[[0.42, -1.95, 1], [0.5, -2.2, 1.12], [0.38, -2.42, 1.26]].map(([x, y, z], i) => <M key={i} a={[0.06, 0.34, 0.05]} c="#2b1a22" p={[x, y, z]} r={[0, 0, i % 2 ? 0.6 : -0.6]} />)}</group></group>
  )
}
const Clutter = () => (
  <group>
    {([[0, 0.7, 0, 2.6, '#8a5638'], [-0.3, 1.75, 0.1, 2.1, '#5f86b8'], [0.25, 2.6, 0, 1.7, '#c8553d'], [-0.1, 3.35, 0.05, 1.3, '#d9a45f']] as const).map(([x, y, z, w, c], i) => <group key={i} position={[x, y, z]} rotation={[0, i * 0.35 - 0.4, (i % 2 ? 1 : -1) * 0.06]}><M g="rbox" a={[w, 0.95, w * 0.75, 2, 0.08]} c={c} o={0.045} /><M a={[w + 0.02, 0.96, 0.16]} c="#f0d9b0" /></group>)}
    <group position={[-0.05, 2.65, 0.05]}><Eyes c="#ffe27a" z={0.8} w={0.36} s={0.2} /></group>
    {[-1, 1].map(k => <Bob key={k} position={[k * 1.7, 2, 0.3]} h={0.12}><M g="cap" a={[0.16, 0.9, 5, 10]} c="#6b4630" r={[0, 0, k * 0.9]} o={0.03} /><M g="cyl" a={[0.42, 0.42, 0.12, 18]} c="#c9cede" p={[k * 0.6, 0.4, 0.1]} r={[Math.PI / 2, 0, 0]} o={0.03} /></Bob>)}
    <M g="cone" a={[0.42, 0.7, 10]} c="#3fae6a" p={[-0.1, 4.2, 0]} r={[0, 0, 0.25]} o={0.03} />
  </group>
)
const PIPS: [number, number][] = [[-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [0.5, 0.5]]
const Dice = () => (
  <Bob h={0.2} position={[0, 2.3, 0]}>
    <group rotation={[0.12, 0.35, 0.1]}><M g="rbox" a={[2.2, 2.2, 2.2, 4, 0.26]} c="#f4f1ea" o={0.05} />
      <group position={[0, 0.12, 0.34]}><Eyes c="#d6476a" z={0.8} w={0.46} s={0.28} /></group><M g="cap" a={[0.07, 0.8, 4, 10]} c="#2b1a22" p={[0, -0.5, 1.1]} r={[0, 0, 1.4]} />
      {PIPS.map(([x, y], i) => <M key={i} g="ball" a={[0.17, 12, 10]} c="#2b1a22" p={[1.1, y, x]} s={[0.3, 1, 1]} />)}{PIPS.slice(0, 2).map(([x, y], i) => <M key={i} g="ball" a={[0.17, 12, 10]} c="#2b1a22" p={[x, 1.1, y]} s={[1, 0.3, 1]} />)}</group>
    {[0, 1, 2].map(i => <Bob key={i} position={[Math.cos(i * 2.1) * 2, -0.7 + i * 0.5, Math.sin(i * 2.1) * 0.9]} spin={1.5}><M g="rbox" a={[0.42, 0.42, 0.42, 3, 0.07]} c={['#ff6b5e', '#4fa8ff', '#ffd257'][i]} o={0.025} /></Bob>)}
  </Bob>
)
const Web = () => (
  <group>
    <Bob h={0.16} position={[0, 2.3, 0]}>
      <M g="oct" a={[1, 0]} c="#3d3570" o={0.05} flat s={[1.15, 0.9, 1]} /><M g="oct" a={[0.62, 0]} c="#574c96" p={[0, 0.05, 0.75]} o={0.04} flat /><group position={[0, 0.12, 0.6]}><Eyes c="#8effd8" z={0.62} w={0.2} s={0.15} /><Eyes c="#8effd8" z={0.6} y={0.2} w={0.1} s={0.08} /></group>
      <M g="oct" a={[0.24, 0]} c="#ffd98a" glow={1.6} p={[0, 0.9, 0]} />
      {[-1, 1].map(k => [0, 1, 2, 3].map(j => <group key={k + '' + j} position={[k * 0.8, 0, 0.5 - j * 0.35]} rotation={[0, k * (0.4 - j * 0.28), 0]}><M g="cyl" a={[0.06, 0.07, 1.3, 6]} c="#6a5fae" p={[k * 0.5, 0.38, 0]} r={[0, 0, -k * 0.9]} o={0.02} /><M g="cyl" a={[0.03, 0.06, 2.3, 6]} c="#6a5fae" p={[k * 1.35, -0.35, 0]} r={[0, 0, k * 0.35]} o={0.02} /></group>))}
    </Bob>
    {[1.5, 2.3, 3.1].map(r => <M key={r} g="torus" a={[r, 0.025, 4, 3]} c="#e6fbff" glow={1.2} p={[0, 2.6, -1.4]} r={[0, 0, Math.PI / 2]} />)}
  </group>
)
const Twins = () => (
  <>{([[-1, '#f4f1ea', '#2f6fe0', 0.2], [1, '#3b3158', '#ff9a6b', -0.2]] as const).map(([k, c, e, z]) => <Bob key={k} h={0.18} w={1.4 + k * 0.2} position={[k * 0.95, 2.4 + k * 0.15, z]}><group rotation={[0, -k * 0.35, k * 0.1]}>
    <M g="ball" a={[0.95, 24, 18]} c={c} s={[0.92, 1.25, 0.32]} o={0.045} /><group position={[0, 0.25, -0.42]}><Eyes c={e} z={0.8} w={0.34} s={0.19} /></group>
    <M g="torus" a={[0.34, 0.06, 8, 20, Math.PI]} c={e} glow={1.3} p={[0, k > 0 ? -0.35 : -0.75, 0.27]} r={[0, 0, k > 0 ? Math.PI : 0]} />{[-0.5, 0, 0.5].map(x => <M key={x} g="cone" a={[0.16, 0.7, 5]} c={e} p={[x, 1.25 - Math.abs(x) * 0.4, 0]} r={[0, 0, -x * 0.7]} o={0.02} />)}
  </group></Bob>)}</>
)
const Kraken = () => (
  <group>
    <Bob h={0.14} position={[0, 2.6, 0]}><M g="ball" a={[1.15, 24, 18]} c="#c25a7a" s={[1, 1.25, 0.95]} o={0.05} /><Eyes c="#ffe27a" z={0.98} w={0.42} s={0.27} y={-0.1} />{[[-0.4, 0.85], [0.3, 1.05], [0.05, 0.6]].map(([x, y], i) => <M key={i} g="ball" a={[0.14, 10, 8]} c="#e88aa4" p={[x, y, 0.72 - y * 0.2]} s={[1, 1, 0.5]} />)}</Bob>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <Bob key={i} h={0.1} w={1.2 + (i % 3) * 0.4}><group rotation={[0, -a, 0]}><M g="torus" a={[0.8, 0.2, 8, 18, Math.PI]} c={i % 2 ? '#c25a7a' : '#a9486a'} p={[1.3, 0.75, 0]} s={[1, 1.1, 1]} o={0.03} /><M g="ball" a={[0.2, 10, 8]} c="#e88aa4" p={[2.1, 0.72, 0]} /></group></Bob> })}
  </group>
)
const BOSSES: Record<BossId, () => React.ReactNode> = { splicer: Splicer, golem: Golem, moth: Moth, fog: Fog, page: Page, moon: Moon, bell: Bell, clutter: Clutter, dice: Dice, web: Web, twins: Twins, kraken: Kraken }

export function Boss({ id, state }: { id: BossId; state: 'idle' | 'hit' | 'lunge' | 'gone' }) {
  const B = BOSSES[id]
  return (
    <Move p={state === 'lunge' ? [-3, 0.2, 0.4] : state === 'hit' ? [0.9, 0.1, 0] : [0, 0, 0]} s={state === 'gone' ? 0.001 : state === 'hit' ? [0.85, 1.12, 0.85] : 1}
      r={state === 'hit' ? [0, 0, -0.3] : state === 'gone' ? [0, 6, 0] : [0, 0, 0]} k={state === 'gone' ? 2.5 : 8}><B /></Move>
  )
}
