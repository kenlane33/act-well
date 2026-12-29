import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Sign } from '../engine/toon'
import { Scene } from '../lesson/ui'
import { RAIN, shuffle } from './data'
import { digit, FULL, Go, Head, paused, Told, useAfter, useKeys, useRun, type GameProps } from './kit'

const X = [-3.7, 0, 3.7], TOP = 6.4, LOW = 2.75
function Shoal({ texts, secs, held, right, got, onLand }: { texts: string[]; secs: number; held: { current: boolean }; right: number; got: number | null; onLand: () => void }) {
  const ref = useRef<THREE.Group>(null!), t = useRef(0), sent = useRef(false)
  useFrame((_, dt) => {
    if (!paused() && got === null) t.current += Math.min(dt, 0.05) * (held.current ? 7 : 1) / secs
    const k = Math.min(1, t.current)
    ref.current.position.y = TOP - (TOP - LOW) * k
    if (k >= 1 && !sent.current) { sent.current = true; onLand() }
  })
  return (
    <group ref={ref} position={[0, TOP, 0]}>
      {texts.map((s, i) => { const c = got === null ? '#4aa8f0' : i === right ? '#7ed04c' : i === got ? '#e8604c' : '#6d7f95'; return (
        <group key={i} position={[X[i], 0, 0]} visible={got === null || i === right || i === got}>
          <M g="ball" a={[1, 20, 14]} c={c} s={[1.45, 0.72, 0.6]} o={0.03} /><M g="cone" a={[0.62, 0.9, 3]} c={c} p={[-1.7, 0, 0]} r={[0, 0, -Math.PI / 2]} s={[1, 1, 0.4]} o={0.03} /><M g="cone" a={[0.34, 0.6, 3]} c={c} p={[-0.1, 0.78, 0]} s={[1.5, 1, 0.4]} o={0.03} /><M g="ball" a={[0.13, 10, 8]} c="#ffffff" glow={1} p={[1.17, 0.2, 0.36]} /><M g="ball" a={[0.07, 8, 6]} c="#1a1420" glow={1} p={[1.21, 0.2, 0.47]} />
          <Sign text={s} w={2.1} h={1} max={0.62} position={[-0.15, 0, 0.66]} /></group>) })}
    </group>
  )
}

export function Rain({ theme, onDone }: GameProps) {
  const run = useRun(FULL, onDone), anim = useRef(restAnim()), held = useRef(false)
  const asks = useMemo(() => shuffle(RAIN).slice(0, FULL).map(f => { const a = f(Math.random); return { ...a, show: shuffle(a.opts) } }), [])
  const [lane, setLane] = useState(1), [got, setGot] = useState<number | null>(null), [slow, setSlow] = useState(false)
  const q = asks[run.at], right = q.show.indexOf(q.opts[0]), ok = got === right
  const go = (n: number) => { if (got === null) { setLane(Math.max(0, Math.min(2, n))) } }
  const land = () => {
    held.current = false; setGot(lane)
    if (lane === right) { run.win(); sfx('fish'); anim.current.cheer = true } else { run.miss({ q: q.ask, a: q.opts[0], why: q.why }); sfx('bad'); anim.current.hurt = true }
  }
  const next = () => { anim.current.cheer = anim.current.hurt = false; setGot(null); run.next() }
  useAfter(got !== null && ok, 1500, next)
  useKeys((c, e) => {
    if (c === 'ArrowLeft' || c === 'KeyA') go(lane - 1)
    else if (c === 'ArrowRight' || c === 'KeyD') go(lane + 1)
    else if (digit(c) >= 0 && digit(c) < 3) go(digit(c))
    else if (c === 'ArrowDown' || c === 'KeyS' || c === 'Space') { e.preventDefault(); if (got === null) held.current = true }
    else if (c === 'Enter' && got !== null && !ok) next()
  })
  const secs = (slow ? 2 : 1) * Math.max(6.5, 10 - run.streak * 0.5)
  return (
    <>
      <Scene theme={theme} at={[0, 5.6, 14.6]} look={[0, 5, 0]} wide={12.4} burst={run.points} burstAt={[X[right], 2.4, 0.4]}>
        <Sign key={q.ask} text={q.ask} w={10.4} h={1.2} max={1} position={[0, 8.1, 0]} />
        <Shoal key={run.at} texts={q.show} secs={secs} held={held} right={right} got={got} onLand={land} />
        {X.map((x, i) => <M key={i} g="cyl" a={[1.35, 1.45, 0.12, 26]} c={lane === i ? theme.accent : theme.rim} glow={lane === i ? 1.2 : 0} p={[x, 0.06, 0.4]} onClick={() => go(i)} />)}
        {X.map((x, i) => <mesh key={'t' + i} position={[x, 4, 0.8]} visible={false} onClick={() => go(i)}><boxGeometry args={[3.6, 9, 0.2]} /></mesh>)}
        <Go to={[X[lane], 0.12, 0.4]} anim={anim} speed={17} turn scale={1.1}><Hero anim={anim} /></Go>
      </Scene>
      <section className="panel">
        <Head run={run} name="Fish Rain" what="Fish" />
        <p className="ask">{q.ask}</p>
        <div className="lanes" role="group" aria-label="Stand under a fish">{q.show.map((s, i) => <button key={i} className={'chip' + (lane === i ? ' on' : '')} aria-pressed={lane === i} disabled={got !== null} onClick={() => { sfx('tap'); go(i) }}>{s}</button>)}</div>
        {got === null ? <><p>Stand under the fish that is right.</p><button className="btn quiet" onClick={() => { held.current = true }}>I’m ready, drop them</button>
          <label className="toggle"><span>Gentle rain<small>Fish fall at half the speed</small></span><input type="checkbox" checked={slow} onChange={e => setSlow(e.target.checked)} /></label></>
          : <Told right={ok} onNext={ok ? undefined : next} last={run.at + 1 === FULL}>{ok ? 'Caught it. ' : <>It was <b>{q.opts[0]}</b>. </>}{q.why}</Told>}
      </section>
    </>
  )
}
