import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Tablet, type V3 } from '../engine/toon'
import { Scene } from '../lesson/ui'
import { HUNT, shuffle } from './data'
import { FULL, Head, Told, useAfter, useKeys, useRun, type GameProps } from './kit'

function Moth({ to, caught }: { to: V3 | null; caught: boolean }) {
  const ref = useRef<THREE.Group>(null!), l = useRef<THREE.Group>(null!), r = useRef<THREE.Group>(null!)
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime, e = 1 - Math.exp(-4 * Math.min(dt, 0.05)), g = ref.current, w = Math.sin(t * (to ? 5 : 22)) * 0.9
    const x = to ? to[0] : Math.sin(t * 0.9) * 5, y = to ? to[1] + 0.75 : 3.6 + Math.sin(t * 1.7) * 2.2, z = to ? to[2] + 0.6 : 1.2 + Math.cos(t * 1.1) * 0.5
    g.position.x += (x - g.position.x) * e; g.position.y += (y - g.position.y) * e; g.position.z += (z - g.position.z) * e
    l.current.rotation.y = w; r.current.rotation.y = -w
  })
  return (
    <group ref={ref} position={[4, 6, 1]} scale={to ? 0.6 : 1}>
      <M g="cap" a={[0.12, 0.4, 5, 10]} c="#6a4a7a" o={0.02} />
      {[[l, -1], [r, 1]].map(([q, k]) => <group key={k as number} ref={q as React.RefObject<THREE.Group>}><M g="ball" a={[0.42, 14, 10]} c="#c8a6ff" glow={1.2} p={[(k as number) * 0.45, 0.14, 0]} s={[1, 1, 0.12]} /><M g="ball" a={[0.28, 14, 10]} c="#e8d8ff" glow={1.2} p={[(k as number) * 0.34, -0.3, 0]} s={[1, 1, 0.12]} /></group>)}
      {caught && <M g="ball" a={[0.95, 20, 16]} c="#bfe8ff" glow={1} op={0.35} />}
    </group>
  )
}
const strip = (w: string) => w.replace(/[.,?!]+$/, '')
/** Sets the words out in centred rows. */
function rows(words: string[]) {
  const out: { x: number; y: number; w: number }[] = [], lines: number[][] = [[]], W = words.map(w => 0.6 + w.length * 0.3); let sum = 0
  words.forEach((_, i) => { if (sum + W[i] > 11 && lines[lines.length - 1].length) { lines.push([]); sum = 0 } lines[lines.length - 1].push(i); sum += W[i] + 0.2 })
  lines.forEach((l, j) => { const all = l.reduce((n, i) => n + W[i] + 0.2, -0.2); let x = -all / 2; for (const i of l) { out[i] = { x: x + W[i] / 2, y: 3.9 + ((lines.length - 1) / 2 - j) * 1.5, w: W[i] }; x += W[i] + 0.2 } })
  return out
}

export function Hunt({ theme, onDone }: GameProps) {
  const run = useRun(FULL, onDone), anim = useRef(restAnim())
  // Three of the twelve are clean, so "nothing is wrong" is always worth considering, as it is on the test.
  const bugs = useMemo(() => shuffle([...shuffle(HUNT.filter(h => h.bad)).slice(0, FULL - 3), ...shuffle(HUNT.filter(h => !h.bad)).slice(0, 3)]), [])
  const [tried, setTried] = useState<number[]>([]), [told, setTold] = useState<null | 'right' | 'wrong'>(null)
  const q = bugs[run.at], words = q.text.split(' '), spots = useMemo(() => rows(q.text.split(' ')), [q]), badAt = q.bad ? words.findIndex(w => strip(w) === q.bad) : -1
  const full = q.bad ? `${q.fix.startsWith('(') ? 'Cut “' + q.bad + '.”' : `“${q.bad}” should be “${q.fix}.”`}` : 'This sentence was clean.'
  /** -1 means "nothing is wrong". */
  const net = (i: number) => {
    if (told || tried.includes(i)) return
    if (i === badAt) { if (!tried.length) run.win(); setTold('right'); sfx('good'); anim.current.cheer = true; return }
    if (!tried.length) run.miss({ q: q.text, a: q.bad ? `${q.bad} → ${q.fix}` : 'nothing wrong', why: q.why })
    sfx('bad'); setTried(t => [...t, i])
    if (tried.length >= 1) setTold('wrong')
  }
  const next = () => { anim.current.cheer = false; setTold(null); setTried([]); run.next() }
  const clean = told === 'right' && !tried.length
  useAfter(clean, 2600, next)
  useKeys(c => { if (c === 'Enter' && told) next() })
  return (
    <>
      <Scene theme={theme} at={[0, 4.2, 13]} look={[0, 3.3, 0]} wide={12.6} burst={run.points} burstAt={badAt >= 0 ? [spots[badAt].x, spots[badAt].y, 0.6] : [0, 4, 0.6]}>
        {words.map((w, i) => { const s = spots[i], hit = told && i === badAt; return (
          <Move key={run.at + '-' + i} from={[s.x, 9, -1]} p={[s.x, s.y, hit ? 0.5 : 0]} k={5}>
            <Tablet text={hit ? (q.fix.startsWith('(') ? '✕' : q.fix) + w.slice(strip(w).length) : w} w={Math.max(s.w, hit ? 0.6 + q.fix.length * 0.24 : 0)} h={1.1} d={0.2} max={0.6} c={hit ? '#bfeaa0' : tried.includes(i) ? '#c9a4a0' : '#fdf1dc'} ink="#2b1a22" onClick={() => net(i)} />
          </Move>) })}
        <Moth key={'m' + run.at} to={told && badAt >= 0 ? [spots[badAt].x + spots[badAt].w / 2 + 0.15, spots[badAt].y - 0.2, 0.4] : null} caught={told === 'right'} />
        <group position={[-3.4, 0, 2.4]} rotation={[0, 0.5, 0]}><Hero anim={anim} /></group>
      </Scene>
      <section className="panel">
        <Head run={run} name="Moth Hunt" what="Sentence" />
        <p>A grammar moth may have spoiled one word. Touch it, or say that the sentence is clean.</p>
        <p className="line pickline">{words.map((w, i) => <button key={i} className={'plain' + (told && i === badAt ? ' ok' : tried.includes(i) ? ' no' : '')} disabled={!!told || tried.includes(i)} onClick={() => net(i)}>{w}</button>)}</p>
        <button className="btn quiet" disabled={!!told || tried.includes(-1)} onClick={() => net(-1)}>Nothing is wrong</button>
        {!told && tried.length > 0 && <div className="say bad" role="status">{tried[0] === -1 ? 'There is a moth here. Check each verb, pronoun and apostrophe.' : `“${strip(words[tried[0]])}” is fine. One more try.`}</div>}
        {told && <Told right={told === 'right'} onNext={clean ? undefined : next} last={run.at + 1 === FULL}><b>{full}</b> {q.why}</Told>}
      </section>
    </>
  )
}
