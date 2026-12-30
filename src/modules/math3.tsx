import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign, type V3 } from '../engine/toon'
import { bench } from '../algebra/Rounds'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/** A straight rod between two points that share the same z. */
const Rod = ({ a, b, r = 0.06, c, glow, z = 0 }: { a: [number, number]; b: [number, number]; r?: number; c: string; glow?: number; z?: number }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  return <M g="cyl" a={[r, r, 1, 8]} c={c} glow={glow} p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} r={[0, 0, -Math.atan2(dx, dy)]} s={[1, Math.hypot(dx, dy), 1]} />
}

/* ---------- Chamber 1: cut a rope that just reaches ---------- */
const WALLS = [
  { a: 3, b: 4, c: 5, u: 1, find: 'rope', q: 'The hook is 4 paces up, and you stand 3 paces from the wall. How long a rope?', why: '3² + 4² = 9 + 16 = 25, and 5² = 25. The rope is 5.' },
  { a: 5, b: 12, c: 13, u: 0.4, find: 'rope', q: 'A tower this time: 12 up, 5 out. How long a rope?', why: '25 + 144 = 169 = 13². Adding 5 and 12 would have cut a rope four paces too long.' },
  { a: 6, b: 8, c: 10, u: 0.58, find: 'hook', q: 'Now the rope is already cut: 10 paces. You stand 6 from the wall. How high is the hook you can just reach?', why: 'The rope is the long side, so subtract: 100 − 36 = 64, and 8² = 64.' },
]
function Rope({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [v, setV] = useState(2), [thrown, setThrown] = useState(false), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const W = WALLS[i], hook = W.find === 'hook', done = won > i, b = hook && !done ? v : W.b, rope = hook ? W.c : v, need = Math.hypot(W.a, b)
  const x0 = -W.a * W.u / 2, x1 = x0 + W.a * W.u, top = b * W.u, k = Math.min(1, rope / need), slack = Math.max(0, rope - need) * W.u
  const toss = () => {
    setThrown(true); sfx('dash')
    if (rope * rope === W.a * W.a + b * b) { setTimeout(() => sfx('good'), 300); setWon(i + 1); setNote({ t: W.why, k: 'good' }); if (i === 2 && !solved) setTimeout(solve, 900) }
    else { sfx('bad'); setNote({ t: rope < need ? 'It falls short of the hook. Compare the squares below.' : 'It reaches, but it hangs slack. A cat would swing into the wall.', k: 'bad' }) }
  }
  const pts = Array.from({ length: 13 }, (_, j) => { const t = j / 12 * k; return [x0 + (x1 - x0) * t, 0.7 + (top - 0.7) * t - Math.sin(j / 12 * Math.PI) * slack * 0.7] as [number, number] })
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 13]} look={[0.6, 2.7, 0]} wide={10} burst={won} burstAt={[x1, W.b * W.u, 0.5]}>
        <M g="rbox" a={[1.6, 6, 2.4, 2, 0.1]} c={theme.rim} p={[x1 + 0.95, 3, 0]} o={0.05} />{Array.from({ length: 5 }, (_, j) => <M key={j} a={[1.64, 0.05, 2.44]} c={theme.ground} p={[x1 + 0.95, 1 + j, 0]} />)}
        <Move p={[x1, top, 0]} k={7}><M g="torus" a={[0.26, 0.08, 8, 20]} c="#ffd257" glow={1.7} r={[0, 0.5, 0]} /></Move>
        <Rod a={[x0, 0.04]} b={[x1, 0.04]} c="#5ab4ff" glow={1.3} z={1} /><Rod a={[x1 + 0.02, 0.04]} b={[x1 + 0.02, top]} c="#ffb84d" glow={1.3} z={1} />
        <Sign text={String(W.a)} w={1} h={0.8} max={0.75} font="display" position={[(x0 + x1) / 2, 0.45, 1.7]} c="#cfe8ff" /><Sign text={hook && !done ? '?' : String(W.b)} w={1.2} h={0.8} max={0.75} font="display" position={[x1 + 0.7, top / 2 + 0.3, 1.4]} c="#ffe2b0" />
        {thrown && pts.slice(1).map((p, j) => <Rod key={j} a={pts[j]} b={p} r={0.07} c={done ? '#fff3a0' : '#f0d9b0'} glow={done ? 1.7 : undefined} />)}
        {!thrown && <Bob position={[x0 - 0.7, 0.4, 0.6]} h={0.03}><M g="torus" a={[0.36, 0.13, 8, 20]} c="#f0d9b0" r={[1.3, 0, 0]} o={0.02} /></Bob>}
        <Move key={i} p={done ? [x1 - 0.3, Math.max(0, top - 1.1), 0.3] : [x0, 0, -0.12]} k={2.4}><group rotation={[0, Math.PI / 2, 0]}><Hero /></group></Move>
      </Scene>
      <p className="claim"><small>Wall {i + 1} of 3</small>{W.q}</p>
      <Dial id="rope" label={hook ? 'Height of the hook' : 'Length of rope'} value={v} min={1} max={18} disabled={done} onChange={n => { setV(n); setThrown(false); setNote(null) }} />
      <p className="formula"><span className="blue"><b>{W.a}²</b></span>+ <span className="gold"><b>{b}²</b></span>= <b>{W.a * W.a + b * b}</b><br />rope² = {rope}² = <b>{rope * rope}</b></p>
      {!done && <button className="btn" onClick={toss}>Throw the rope</button>}
      <Say note={note} /><Help k="rope" at={i} off={done} /><Tally have={won} of={3} what="walls climbed" />
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setV(i ? 3 : 17); setThrown(false); setNote(null) }}>Next wall</button>}
    </>
  )
}

/* ---------- Chamber 2: the same triangle looks different from each corner ---------- */
type Tri = [number, number, number]   // BC, AC, AB; the right angle is at C
const TURNS: { tri: Tri; kind: 'stand' | 'build'; at?: 'A' | 'B'; fn: 'sin' | 'cos' | 'tan'; ans: [number, number]; corner?: 'A' | 'B'; q: string; why: string }[] = [
  { tri: [3, 4, 5], kind: 'stand', fn: 'sin', ans: [3, 5], corner: 'A', q: 'Send your cat to the corner where sine is 3/5.', why: 'From corner A, the side across from you is 3 and the longest side is 5. Sine is opposite over hypotenuse.' },
  { tri: [3, 4, 5], kind: 'build', at: 'B', fn: 'tan', ans: [4, 3], q: 'Your cat moved to corner B, and the names moved too. Build the tangent.', why: 'From B, the opposite side is 4 and the adjacent side is 3. Tangent is opposite over adjacent.' },
  { tri: [5, 12, 13], kind: 'build', at: 'A', fn: 'cos', ans: [12, 13], q: 'A new triangle. Build the cosine of corner A.', why: 'Cosine is adjacent over hypotenuse: 12 over 13.' },
  { tri: [5, 12, 13], kind: 'stand', fn: 'cos', ans: [5, 13], corner: 'B', q: 'Find the corner where cosine is 5/13.', why: 'At B the adjacent side is 5. Notice that sine at A is also 5/13. The sine of one sharp corner is always the cosine of the other.' },
]
const roles = (c: 'A' | 'B') => c === 'A' ? ['opposite', 'adjacent', 'hypotenuse'] : ['adjacent', 'opposite', 'hypotenuse']
const HUE = { opposite: '#ff7a6b', adjacent: '#5ab4ff', hypotenuse: '#ffd257' } as Record<string, string>
const PA: V3 = [3.6, 0, 1.9], PB: V3 = [-3, 0, -2.6], PC: V3 = [-3, 0, 1.9]
function Plank({ a, b, c }: { a: V3; b: V3; c: string }) {
  const dx = b[0] - a[0], dz = b[2] - a[2]
  return <M g="rbox" a={[1, 0.22, 0.42, 2, 0.08]} c={c} glow={1.15} p={[(a[0] + b[0]) / 2, 0.12, (a[2] + b[2]) / 2]} r={[0, -Math.atan2(dz, dx), 0]} s={[Math.hypot(dx, dz), 1, 1]} />
}
function Corner({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [at, setAt] = useState<'A' | 'B' | null>(null), [top, setTop] = useState<number | null>(null), [bot, setBot] = useState<number | null>(null), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const T = TURNS[i], here = T.kind === 'build' ? T.at! : at, names = here ? roles(here) : null, done = won > i
  const hue = (k: number) => names ? HUE[names[k]] : '#b9b0d0'
  const win = () => { sfx('good'); setWon(i + 1); setNote({ t: T.why, k: 'good' }); if (i === TURNS.length - 1 && !solved) solve() }
  const check = () => {
    if (T.kind === 'stand') { if (at === T.corner) win(); else { sfx('bad'); setNote({ t: `From ${at}, which side is ${T.fn === 'sin' ? 'across from you' : 'beside you'}? Look at the colored names.`, k: 'bad' }) } return }
    if (top === T.ans[0] && bot === T.ans[1]) win()
    else { sfx('bad'); const nm = (n: number | null) => names![T.tri.indexOf(n!)]; setNote({ t: `You built ${nm(top)} over ${nm(bot)}. ${T.fn === 'tan' ? 'Tangent is opposite over adjacent.' : T.fn === 'cos' ? 'Cosine is adjacent over hypotenuse.' : 'Sine is opposite over hypotenuse.'}`, k: 'bad' }) }
  }
  const mid = (a: V3, b: V3, dx: number, dz: number): V3 => [(a[0] + b[0]) / 2 + dx, 0.9, (a[2] + b[2]) / 2 + dz]
  const spots: [V3, number][] = [[mid(PB, PC, -1.3, 0.2), 0], [mid(PA, PC, 0.2, 1.1), 1], [mid(PA, PB, 1.3, -0.9), 2]]
  const cat: V3 = here === 'A' ? [PA[0] + 0.1, 0.2, PA[2]] : here === 'B' ? [PB[0], 0.2, PB[2]] : [0.2, 0, 0.6]
  return (
    <>
      <Scene theme={theme} at={[0, 9.5, 9]} look={[0.2, 0.4, 0]} wide={11.6} burst={won} burstAt={[cat[0], 1.6, cat[2]]}>
        <Plank a={PB} b={PC} c={hue(0)} /><Plank a={PA} b={PC} c={hue(1)} /><Plank a={PA} b={PB} c={hue(2)} /><M a={[0.5, 0.1, 0.5]} c="#fff6e4" p={[PC[0] + 0.45, 0.06, PC[2] - 0.45]} />
        {spots.map(([p, k]) => <group key={k} position={p} rotation={[-0.8, 0, 0]}><Sign text={String(T.tri[k])} w={1.4} h={1} max={0.95} font="display" position={[0, 0.35, 0]} />{names && <Sign text={names[k]} w={2.4} h={0.5} max={0.46} position={[0, -0.35, 0]} c={HUE[names[k]]} />}</group>)}
        {([['A', PA], ['B', PB]] as const).map(([l, p]) => <group key={l} position={p}><M g="cyl" a={[0.62, 0.7, 0.3, 16]} c={here === l ? theme.accent : theme.rim} p={[0, 0.1, 0]} o={0.04} /><group position={[l === 'A' ? 1.05 : -0.9, 0.7, l === 'A' ? 0.2 : -0.6]} rotation={[-0.8, 0, 0]}><Sign text={l} w={0.9} h={0.9} max={0.9} font="display" /></group></group>)}
        <Move p={cat} k={4}><group rotation={[0, here === 'A' ? -1.4 : 0.5, 0]}><Hero /></group></Move>
      </Scene>
      <p className="claim"><small>Triangle {i + 1} of 4</small>{T.q}</p>
      <p className="formula defs">sine = opposite ÷ hypotenuse<br />cosine = adjacent ÷ hypotenuse<br />tangent = opposite ÷ adjacent</p>
      {T.kind === 'stand' ? <Chips label="Stand at corner" options={[{ v: 'A', t: 'A' }, { v: 'B', t: 'B' }] as const as { v: 'A' | 'B'; t: string }[]} value={at} disabled={done} onPick={v => { setAt(v); setNote(null) }} />
        : <><Chips label="Top of the fraction" options={T.tri.map(n => ({ v: n, t: n }))} value={top} disabled={done} onPick={v => { setTop(v); setNote(null) }} /><Chips label="Bottom of the fraction" options={T.tri.map(n => ({ v: n, t: n }))} value={bot} disabled={done} onPick={v => { setBot(v); setNote(null) }} />
          <p className="formula">{T.fn} {T.at} = <b>{top ?? '?'}</b> / <b>{bot ?? '?'}</b></p></>}
      {!done && <button className="btn" disabled={T.kind === 'stand' ? !at : top === null || bot === null} onClick={check}>{T.kind === 'stand' ? 'This is the corner' : 'Check the ratio'}</button>}
      <Say note={note ?? { t: '“Opposite” is the side across from your cat. “Adjacent” is the short side beside it. The hypotenuse is always the longest.', k: 'hint' }} /><Help k="corner" at={i} off={done} /><Tally have={won} of={4} what="triangles read" />
      {done && i < TURNS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setAt(null); setTop(null); setBot(null); setNote(null) }}>Next triangle</button>}
    </>
  )
}

/* ---------- Chamber 3: a yarn ball that touches the ground at the roots ---------- */
const LOBS: { p: number; q: number; clouds?: boolean; eq?: string; t: string; why: string; hint: string }[] = [
  { p: -3, q: 2, t: 'Toss the yarn so that it leaves the ground at one bowl and lands in the other.', why: 'The arc touches zero at −3 and 2, yet the factors read (x + 3)(x − 2). The signs flip.', hint: 'The bowls sit at −3 and 2.' },
  { p: 2, q: 5, clouds: true, eq: 'x² − 7x + 10 = 0', t: 'Clouds hide the bowls. The equation knows where they are.', why: 'Two numbers that multiply to 10 and add to 7: 2 and 5.', hint: 'Which two numbers multiply to 10 and add to 7?' },
  { p: -3, q: 4, clouds: true, eq: 'x² − x − 12 = 0', t: 'Clouds again, and this time the last number is negative.', why: '(x + 3)(x − 4) gives −12 at the end and −x in the middle.', hint: 'The product is −12, so one bowl is on each side of zero. They add to 1.' },
  { p: 1, q: 7, clouds: true, t: 'One bowl is at 1. The yarn is highest at x = 4. Where is the other bowl?', why: 'An arc is symmetric. From 1 to 4 is three steps, and three more reach 7.', hint: 'The highest point is always halfway between the bowls.' },
]
const U3 = 0.78, X3 = (x: number) => (x - 1.5) * U3
const fac = (n: number) => n === 0 ? 'x' : `(x ${n > 0 ? '−' : '+'} ${Math.abs(n)})`
function Yarn({ p, q, peak, go, end }: { p: number; q: number; peak: number; go: number; end: () => void }) {
  const ref = useRef<THREE.Group>(null!), t = useRef(-1), cb = useRef(end); cb.current = end
  useEffect(() => { if (go) t.current = 0 }, [go])
  useFrame((_, dt) => {
    const s = Math.max(0, t.current), g = ref.current
    if (t.current >= 0 && t.current < 1) { t.current = Math.min(1, t.current + Math.min(dt, 0.05) * 0.8); if (t.current >= 1) { cb.current(); t.current = 1 } }
    g.position.set(X3(p + (q - p) * s), 0.35 + peak * 4 * s * (1 - s), 0.2); g.rotation.z = -s * 14
  })
  return <group ref={ref}><M g="ball" a={[0.34, 16, 12]} c="#ff8fb0" o={0.03} />{[0, 1, 2].map(i => <M key={i} g="torus" a={[0.34, 0.035, 6, 20]} c="#ffd0de" r={[i, i * 1.1, 0]} />)}</group>
}
function Lob({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [a, setA] = useState(-1), [b, setB] = useState(4), [go, setGo] = useState(0), [fly, setFly] = useState(false), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const L = LOBS[i], done = won > i, p = Math.min(a, b), q = Math.max(a, b), peak = p === q ? 0 : Math.min(4, 1 + (q - p) * 0.42), show = !L.clouds || done
  const end = () => { setFly(false); if (p === L.p && q === L.q) { sfx('good'); setWon(i + 1); setNote({ t: L.why, k: 'good' }); if (i === LOBS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: 'It misses a bowl. ' + L.hint, k: 'bad' }) } }
  const chg = (f: (n: number) => void) => (n: number) => { f(n); setNote(null) }
  const sum = p + q, prod = p * q, mid = sum === 0 ? '' : ` ${sum > 0 ? '−' : '+'} ${Math.abs(sum) === 1 ? '' : Math.abs(sum)}x`, last = prod === 0 ? '' : ` ${prod > 0 ? '+' : '−'} ${Math.abs(prod)}`
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 13]} look={[0, 2.1, 0]} wide={12.4} burst={won} burstAt={[X3(q), 1, 0.3]}>
        <M g="rbox" a={[13.4 * U3 + 0.6, 0.18, 1.5, 2, 0.06]} c="#e8cf95" p={[X3(1.5), 0.05, 0.2]} />
        {Array.from({ length: 14 }, (_, k) => k - 5).map(n => <Sign key={n} text={String(n).replace('-', '−')} w={0.75} h={0.55} max={n === 0 ? 0.55 : 0.44} position={[X3(n), 0.42, 1.25]} c={n === 0 ? '#ffe07a' : '#fff6e4'} />)}
        {[L.p, L.q].map((x, k) => <group key={i + '-' + k} position={[X3(x), 0.14, 0.2]}>{show && <><M g="cyl" a={[0.46, 0.3, 0.3, 18]} c="#4f86c8" p={[0, 0.15, 0]} o={0.03} /><M g="torus" a={[0.44, 0.06, 8, 24]} c={theme.accent} glow={1.5} p={[0, 0.3, 0]} r={[Math.PI / 2, 0, 0]} /></>}</group>)}
        {!show && [-4, -2, 0, 2.2, 4.4, 6.6].map((x, k) => <Bob key={x} position={[X3(x), 0.95 + (k % 2) * 0.2, -0.9]} h={0.08}>{[0, 0.7, -0.7].map(d => <M key={d} g="ball" a={[0.62 - Math.abs(d) * 0.2, 14, 10]} c="#ffffff" p={[d, 0, 0]} s={[1.1, 0.75, 0.6]} />)}</Bob>)}
        {p !== q && Array.from({ length: 17 }, (_, k) => { const s = (k + 0.5) / 17; return <M key={k} g="ball" a={[0.07, 8, 6]} c="#ff8fb0" glow={1.5} p={[X3(p + (q - p) * s), 0.35 + peak * 4 * s * (1 - s), 0.2]} /> })}
        <Yarn p={p} q={q} peak={peak} go={go} end={end} />
        <group position={[X3(p) - 0.9, 0, -1.8]} rotation={[0, 1.2, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Toss {i + 1} of 4</small>{L.t}</p>{L.eq && <p className="formula"><b>{L.eq}</b></p>}
      <Dial id="pa" label="First bowl" value={a} min={-5} max={8} disabled={done || fly} onChange={chg(setA)} /><Dial id="pb" label="Second bowl" value={b} min={-5} max={8} disabled={done || fly} onChange={chg(setB)} />
      <p className="formula"><b>{fac(p)}{fac(q)}</b><br />= x²{mid}{last}</p>
      {!done && <button className="btn" disabled={fly || p === q} onClick={() => { setFly(true); setNote(null); setGo(g => g + 1); sfx('dash') }}>Toss the yarn</button>}
      <Say note={note} /><Help k="lob" at={i} off={done} /><Tally have={won} of={4} what="tosses landed" />
      {done && i < LOBS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setA(0); setB(3); setNote(null) }}>Next toss</button>}
    </>
  )
}

export const math3: Module = {
  id: 'math', hall: 'math3', section: 'Math', shrine: 'Observatory of Angles', topic: 'right triangles, trigonometry and quadratics',
  guide: { name: 'Juniper', coat: 'blue' }, greeting: 'The stars are only triangles, very far apart. Come up, and mind the third step. It is an irrational one.',
  boss: { id: 'web', name: 'The Weaver of Angles', taunt: 'Six and eight make fourteen, little cat. Cut your rope to match, and jump.' },
  relic: { name: 'Comet the kitten', gives: 'A lilac point kitten who was caught in the web. He will follow you around the island.', how: 'He only walks in straight lines.', kitten: 'lilac' },
  theme: { top: '#141e52', low: '#e58fa8', ground: '#7f86b8', rim: '#4c4f82', accent: '#ffd98a', sun: '#ffe2d0', air: 'stars' },
  format: 'Geometry, trigonometry and quadratics bring in most of the harder ACT Math questions.', pace: 67,
  steps: [
    { id: 'rope', name: 'The Taut Rope', hook: 'Three paces out, four paces up. Why is the rope five, and not seven?', Play: Rope,
      rule: { title: 'a² + b² = c²', body: 'In a right triangle, square the two short sides and add them to get the square of the longest side. If you already have the longest side, subtract.', example: 'Learn these by sight: 3-4-5, 5-12-13, 8-15-17, and their multiples such as 6-8-10.', trap: 'Adding when you should subtract. The hypotenuse is always across from the right angle, and always longest.' } },
    { id: 'corner', name: 'Point of View', hook: 'Nothing about the triangle changed. Why did all its sides get new names?', Play: Corner,
      rule: { title: 'SOH CAH TOA', body: 'Stand at the angle. Sine is opposite over hypotenuse. Cosine is adjacent over hypotenuse. Tangent is opposite over adjacent.', example: 'If you know one ratio, use a² + b² = c² to find the missing side, then read off the others.', trap: 'Reading the sides from the wrong corner. Put your finger on the angle first.' } },
    { id: 'lob', name: 'The Long Toss', hook: 'The equation says plus three. Why does the yarn land at minus three?', Play: Lob,
      rule: { title: 'Roots flip the sign', body: 'For x² + bx + c, find two numbers that multiply to c and add to b. Those go in the factors. The solutions are the same numbers with the opposite sign.', example: 'x² + 2x − 15 = (x + 5)(x − 3), so x = −5 or 3. The turning point is halfway between, at x = −1.', trap: 'A choice with the right numbers and the wrong signs. It is nearly always there. Plug one in to check.' } },
    { id: 'unwrap', name: 'Unwrapping Squares', hook: 'x is wrapped inside a square. How do you get it out, and why might two come out?', Play: bench('unwrap', [
      { eq: '(x - 3)^2 = 16', q: 'Undo the square, and watch how many equations you get.', why: 'Both 4 and −4 square to 16, so x is 7 or −1.' },
      { eq: 'x^2 - 5x - 14 = 0', q: 'This square has a plain x beside it, so a root will not help. Make a product instead.', why: '(x + 2)(x − 7) = 0. If a product is 0, one of its parts is 0. So x is −2 or 7.' },
      { eq: '√(x + 3) = 5', q: 'Now x is under a root. What undoes a root?', why: 'Square both sides: x + 3 = 25, so x = 22.' },
      { eq: '√(x + 6) = x', q: 'Solve it, then watch the check at the end.', why: 'Squaring gave 3 and −2, but √4 is 2, not −2. Only 3 works.' },
    ]),
      rule: { title: 'Undo a square, keep both roots', body: 'Get the square alone, then take the root of both sides and keep + and −. If there is a plain x term too, get 0 on one side and factor. To undo a root, square both sides, then check your answers.', example: '(x − 3)² = 16, so x − 3 = 4 or x − 3 = −4. That gives x = 7 or x = −1.', trap: 'Keeping only the positive root. The other one is often the answer they want, or half of a pair.' } },
  ],
  questions: [
    { id: 'mc1', skill: 'Right triangles', stem: 'A 25-foot ladder leans against a wall. Its foot is 7 feet from the wall. How many feet up the wall does it reach?', choices: ['18', '24', '26', '32'], answer: 1, why: ['This subtracts the lengths. Subtract their squares.', '625 − 49 = 576, and 24² = 576.', 'This adds the squares, but the ladder is already the longest side.', 'The ladder cannot reach higher than its own length.'] },
    { id: 'mc2', skill: 'Trigonometry', stem: 'In a right triangle, the side opposite angle θ is 8 and the hypotenuse is 17. What is cos θ?', choices: ['8/17', '8/15', '15/17', '17/15'], answer: 2, why: ['This is sin θ, opposite over hypotenuse.', 'This is tan θ, opposite over adjacent.', 'The missing side is 15, because 289 − 64 = 225. Adjacent over hypotenuse is 15/17.', 'This is upside down. Cosine is never more than 1.'] },
    { id: 'mc3', skill: 'Quadratics', stem: 'What are the solutions of x² − 5x − 14 = 0?', choices: ['x = −2 and x = 7', 'x = 2 and x = −7', 'x = 2 and x = 7', 'x = −14 and x = 1'], answer: 0, why: ['(x + 2)(x − 7) = 0, so x is −2 or 7.', 'Right numbers, wrong signs. Try x = 2: 4 − 10 − 14 is not 0.', 'These multiply to +14, not −14.', 'These multiply to −14 but add to −13.'] },
    { id: 'mc4', skill: 'Exponents', stem: 'Which expression is equivalent to (3x²)³?', choices: ['9x⁵', '9x⁶', '27x⁵', '27x⁶'], answer: 3, why: ['The 3 is cubed, not tripled, and the exponents multiply.', 'The exponent is right, but 3³ is 27.', 'A power of a power multiplies: 2 × 3 = 6.', '3³ = 27, and (x²)³ = x⁶.'] },
    { id: 'mc5', skill: 'Circles', stem: 'A circular pond has a circumference of 10π meters. What is its area, in square meters?', choices: ['10π', '20π', '25π', '100π'], answer: 2, why: ['This is the circumference again.', 'This doubles the circumference.', '2πr = 10π, so r = 5, and πr² = 25π.', 'This uses the diameter, 10, as the radius.'] },
    { id: 'mc6', skill: 'Coordinate geometry', stem: 'What is the distance between (−1, 2) and (5, 10)?', choices: ['8', '10', '14', '100'], answer: 1, why: ['This is only the vertical distance.', '6 across and 8 up: √(36 + 64) = 10. It is 3-4-5, doubled.', 'This adds 6 and 8, which walks around the corner.', 'Remember to take the square root.'] },
    { id: 'mc7', skill: 'Systems of equations', stem: 'Three notebooks and two pens cost $13. One notebook and two pens cost $7. How much does one notebook cost?', choices: ['$2', '$3', '$4', '$6'], answer: 1, why: ['This is the price of a pen.', 'Subtract one line from the other: two notebooks cost $6, so one costs $3.', 'This is the price of two pens.', 'This is the price of two notebooks.'] },
  ],
}
