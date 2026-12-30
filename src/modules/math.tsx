import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { mat, M, Move, Sign } from '../engine/toon'
import { bench } from '../algebra/Rounds'
import type { Module, PlayProps } from '../lesson/types'
import { Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : Math.abs(a)
export function frac(n: number, d: number) {
  if (d < 0) { n = -n; d = -d }
  const g = gcd(n, d) || 1
  return d / g === 1 ? `${n / g}`.replace('-', '−') : `${n / g}/${d / g}`.replace('-', '−')
}
const num = (n: number) => String(n).replace('-', '−')

/* ---------- Chamber 1: ramps ---------- */
function Ramp({ rise, run, c }: { rise: number; run: number; c: string }) {
  const g = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(run, 0); s.lineTo(run, rise); s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false })
  }, [rise, run])
  return <mesh geometry={g} material={mat({ c, flat: true })} position={[0, 0, -0.9]} castShadow receiveShadow />
}
function Climber({ rise, run }: { rise: number; run: number }) {
  const ref = useRef<THREE.Group>(null!), anim = useRef({ ...restAnim(), speed: 5 }), t = useRef(0)
  useFrame((_, dt) => {
    t.current = (t.current + Math.min(dt, 0.05) * 1.6) % (run + 2)
    const x = Math.min(run, t.current); anim.current.speed = x < run ? 5 : 0
    ref.current.position.set(x, (x / run) * rise, 0)
  })
  return <group ref={ref} rotation={[0, Math.PI / 2, 0]} scale={0.72}><Hero anim={anim} /></group>
}
function Steepness({ theme, solved, solve }: PlayProps) {
  const [rise, setRise] = useState(3), [run, setRun] = useState(2)
  const [found, setFound] = useState<string[]>([])
  const hit = rise * 2 === run
  useEffect(() => { if (hit && !found.includes(rise + '/' + run)) { setFound(f => [...f, rise + '/' + run]); sfx('good') } }, [hit, rise, run, found])
  useEffect(() => { if (found.length === 3 && !solved) solve() }, [found, solved, solve])
  const ang = Math.atan2(rise, run), len = Math.hypot(6.6, 3.3)
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 13]} look={[0, 2.2, 0]} wide={12} burst={found.length} burstAt={[0, 3, 0]}>
        <group position={[-3.2, 0, 0]}>
          <Ramp rise={rise} run={run} c="#e4a94f" />
          <Climber key={rise + '/' + run} rise={rise} run={run} />
          {/* the target sunbeam, slope 1/2 */}
          <group rotation={[0, 0, Math.atan(0.5)]}><M a={[len, 0.07, 0.07]} c={theme.accent} glow={hit ? 2.4 : 1.4} p={[len / 2, 0.04, 1.05]} /></group>
          <group rotation={[0, 0, ang]}><M a={[Math.hypot(rise, run), 0.1, 0.1]} c="#5a2f22" p={[Math.hypot(rise, run) / 2, 0.03, 0.96]} /></group>
          <M a={[run, 0.08, 0.08]} c="#3b9bff" glow={1.4} p={[run / 2, 0.05, 1.3]} /><Sign text={`run ${run}`} w={1.6} h={0.5} max={0.46} position={[run / 2, 0.42, 1.5]} />
          <M a={[0.08, rise, 0.08]} c="#ff7b5a" glow={1.4} p={[run + 0.15, rise / 2, 1]} /><Sign text={`rise ${rise}`} w={1.5} h={0.5} max={0.46} position={[run + 0.95, rise / 2, 1.1]} />
        </group>
      </Scene>
      <p>A sunbeam crosses the hall. Build a ramp that lies exactly along it. Then find two more, in different sizes.</p>
      <Dial id="rise" label="Rise (how far up)" value={rise} min={1} max={6} onChange={setRise} />
      <Dial id="run" label="Run (how far across)" value={run} min={1} max={6} onChange={setRun} />
      <p className="formula">slope = rise ÷ run = <b>{rise}/{run}</b>{frac(rise, run) !== `${rise}/${run}` && <> = <b>{frac(rise, run)}</b></>}</p>
      <Say note={hit ? { t: `It fits. ${rise} up for every ${run} across.`, k: 'good' } : { t: rise * 2 > run ? 'Too steep. The ramp climbs faster than the beam.' : 'Too shallow. The beam climbs faster than the ramp.', k: 'hint' }} /><Help k="ramp" off={solved} />
      <Tally have={found.length} of={3} what="matching ramps" />
    </>
  )
}

/* ---------- the light board shared by chambers 2 and 4 ---------- */
const U = 0.56, CY = 3.45
function Beam({ m, b, c, glow = 1.9, vertical = false }: { m: number; b: number; c: string; glow?: number; vertical?: boolean }) {
  // Clip y = mx + b to the 10 x 10 board.
  const pts = useMemo(() => {
    if (vertical) return [[0, -5], [0, 5]]
    const p: number[][] = []
    for (const x of [-5, 5]) { const y = m * x + b; if (Math.abs(y) <= 5.0001) p.push([x, y]) }
    if (m) for (const y of [-5, 5]) { const x = (y - b) / m; if (Math.abs(x) < 4.9999) p.push([x, y]) }
    return p.length >= 2 ? p.slice(0, 2) : null
  }, [m, b, vertical])
  if (!pts) return null
  const [[x1, y1], [x2, y2]] = pts, L = Math.hypot(x2 - x1, y2 - y1) * U
  return (
    <group position={[((x1 + x2) / 2) * U, CY + ((y1 + y2) / 2) * U, 0.16]} rotation={[0, 0, Math.atan2(y2 - y1, x2 - x1)]}>
      <M a={[L, 0.075, 0.05]} c={c} glow={glow} /><M a={[L, 0.24, 0.02]} c={c} add op={0.28} />
    </group>
  )
}
function Board({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <group rotation={[-0.06, 0, 0]}>
      <M g="rbox" a={[10.9 * U, 10.9 * U, 0.2, 3, 0.12]} c="#2b3566" p={[0, CY, -0.1]} o={0.06} />
      {Array.from({ length: 11 }, (_, i) => i - 5).map(i => (
        <group key={i}>
          <M a={[0.018, 10 * U, 0.01]} c={i ? '#5c6cb0' : '#dfe6ff'} glow={i ? 0.8 : 1} s={[i ? 1 : 2.4, 1, 1]} p={[i * U, CY, 0.02]} />
          <M a={[10 * U, 0.018, 0.01]} c={i ? '#5c6cb0' : '#dfe6ff'} glow={i ? 0.8 : 1} s={[1, i ? 1 : 2.4, 1]} p={[0, CY + i * U, 0.02]} />
          {i % 2 === 0 && i !== 0 && <><Sign text={num(i)} w={0.5} h={0.32} max={0.28} c="#c9d3ff" position={[i * U, CY - 0.2, 0.05]} /><Sign text={num(i)} w={0.5} h={0.32} max={0.28} c="#c9d3ff" position={[-0.24, CY + i * U, 0.05]} /></>}
        </group>
      ))}
      {[-1, 1].map(k => <M key={k} g="cyl" a={[0.18, 0.3, 1, 8]} c={accent} p={[k * 2.2, 0.3, -0.1]} o={0.03} />)}
      {children}
    </group>
  )
}
const Gem = ({ x, y, lit, c = '#ff9ac8' }: { x: number; y: number; lit: boolean; c?: string }) => (
  <group position={[x * U, CY + y * U, 0.22]}><M g="oct" a={[0.21, 0]} c={lit ? '#fff3a0' : c} glow={lit ? 2.2 : undefined} o={0.03} r={[0, 0.5, 0]} />
    <Sign text={`(${num(x)}, ${num(y)})`} w={1.3} h={0.4} max={0.32} position={[x > 2 ? -0.75 : 0.75, 0.3, 0.12]} c="#ffffff" /></group>
)

const SHOTS = [
  { gems: [[0, 1], [2, 5]], m: 2, b: 1, hint: 'One crystal sits right on the vertical axis. Which dial moves the beam to it?' },
  { gems: [[-2, 3], [4, 0]], m: -0.5, b: 2, hint: 'From left to right these crystals go down. What does that say about m?' },
  { gems: [[-3, -2], [3, -2]], m: 0, b: -2, hint: 'Both crystals have the same height. How steep is a flat line?' },
]
function Light({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [m, setM] = useState(1), [b, setB] = useState(-2), [won, setWon] = useState(0)
  const s = SHOTS[i], lit = s.gems.map(([x, y]) => Math.abs(m * x + b - y) < 0.01), all = lit.every(Boolean)
  const miss = s.gems.findIndex((_, j) => !lit[j]), other = 1 - miss
  const [gx, gy] = s.gems[Math.max(0, miss)], here = m * gx + b
  const tip = lit[other] && miss >= 0 ? `One is lit. At the other crystal your beam is at height ${num(here)}, but it needs ${num(gy)}. ${s.gems[other][0] === 0 ? 'Keep b and change the tilt.' : 'Change the tilt, then slide b to bring the first one back.'}` : `${s.hint} Your beam passes (${num(gx)}, ${num(here)}), and the crystal is at (${num(gx)}, ${num(gy)}).`
  useEffect(() => { if (all && won === i) { setWon(i + 1); sfx('good'); if (i === SHOTS.length - 1 && !solved) solve() } }, [all, i, won, solved, solve])
  return (
    <>
      <Scene theme={theme} at={[0, 4, 11.5]} look={[0, 3.2, 0]} wide={10.4} burst={won} burstAt={[0, 3.6, 0.6]}>
        <Board accent={theme.accent}>
          <Beam m={m} b={b} c="#ffd257" /><M g="ball" a={[0.13, 12, 10]} c="#3b9bff" glow={2} p={[0, CY + b * U, 0.22]} />
          {s.gems.map(([x, y], j) => <Gem key={i + '-' + j} x={x} y={y} lit={lit[j]} />)}
        </Board>
        <group position={[-3.9, 0, 1.4]} rotation={[0, 0.7, 0]}><Hero /></group>
      </Scene>
      <p>Aim the beam so that it passes through both crystals. Watch what each dial does, and what it leaves alone.</p>
      <Dial id="m" label="m" value={m} min={-3} max={3} step={0.5} show={Number.isInteger(m) ? num(m) : frac(m * 2, 2)} onChange={setM} />
      <Dial id="b" label="b" value={b} min={-5} max={5} show={num(b)} onChange={setB} />
      <p className="formula">y = <b>{Number.isInteger(m) ? num(m) : frac(m * 2, 2)}</b>x {b < 0 ? '−' : '+'} <b>{Math.abs(b)}</b></p>
      <Say note={all ? { t: i === 2 ? 'A flat beam: slope 0, so y never changes.' : `Both lit. The beam crosses the axis at ${num(b)} and moves ${m > 0 ? 'up' : 'down'} ${Math.abs(m)} for each step right.`, k: 'good' } : { t: tip, k: 'hint' }} /><Help k="light" at={i} off={won > i} />
      <Tally have={won} of={3} what="boards lit" />
      {all && i < SHOTS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setM(i === 0 ? 1 : 2); setB(0) }}>Next board</button>}
    </>
  )
}

/* ---------- Chamber 3: stories as staircases ---------- */
const TALES = [
  { t: 'A ferry charges 3 coins to board, plus 2 coins for every mile.', x: 'miles', y: 'coins', m: 2, b: 3, why: 'You pay 3 before moving at all, so 3 is the start. The 2 repeats every mile, so 2 is the slope.' },
  { t: 'Your cat has 1 fish now and catches 1½ more each hour.', x: 'hours', y: 'fish', m: 1.5, b: 1, why: '“Now” means hour 0, so the start is 1. “Each hour” marks the rate.' },
  { t: 'A candle burns down 2 inches per hour. It was 9 inches tall when lit.', x: 'hours', y: 'inches', m: -2, b: 9, why: 'The rate came first this time, and it is negative because the candle shrinks.' },
]
function Hopper({ heights, go, end }: { heights: number[]; go: number; end: () => void }) {
  const ref = useRef<THREE.Group>(null!), anim = useRef(restAnim()), t = useRef(-1), e = useRef(end); e.current = end
  useEffect(() => { if (go) t.current = 0 }, [go])
  useFrame((_, dt) => {
    if (t.current >= 0) t.current += Math.min(dt, 0.05) * 1.8
    if (t.current > 4) { t.current = -1; e.current() }
    const T = Math.max(0, t.current), i = Math.min(4, Math.floor(T)), f = T - i, h = (k: number) => heights[Math.min(4, k)]
    ref.current.position.set(-4 + (i + f) * 2, h(i) + (h(i + 1) - h(i)) * f + Math.sin(f * Math.PI) * 0.9, 0)
    anim.current.air = f > 0.05 && T > 0
  })
  return <group ref={ref} rotation={[0, Math.PI / 2, 0]} scale={0.75}><Hero anim={anim} /></group>
}
function Tales({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [m, setM] = useState(0), [b, setB] = useState(5), [go, setGo] = useState(0), [busy, setBusy] = useState(false)
  const [note, setNote] = useState<Note>(null), [won, setWon] = useState(0)
  const T = TALES[i], S = 0.46, H = (mm: number, bb: number, x: number) => Math.max(0, mm * x + bb) * S
  const shown = m === Math.trunc(m) ? num(m) : num(m)
  const end = () => {
    setBusy(false)
    if (m === T.m && b === T.b) { sfx('good'); setNote({ t: T.why, k: 'good' }); if (won === i) setWon(i + 1); if (i === 2 && !solved) solve() }
    else {
      sfx('bad')
      setNote({ k: 'bad', t: m === T.b && b === T.m ? 'You have the right numbers in each other’s places. Which one happens again and again?' : b !== T.b ? `At 0 ${T.x}, your stairs show ${b} ${T.y}. What does the story say you begin with?` : `The start is right. Now check how much changes with each step, and in which direction.` })
    }
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4.8, 13]} look={[0, 2.7, 0]} wide={12.5} burst={won} burstAt={[0, 4, 0]}>
        {[0, 1, 2, 3, 4].map(x => {
          const h = H(m, b, x), th = H(T.m, T.b, x)
          return (
            <group key={x} position={[-4 + x * 2, 0, 0]}>
              <Move p={[0, h / 2, 0]} s={[1, Math.max(0.02, h), 1]} k={9}><M a={[1.5, 1, 1.5]} c={x ? '#e4a94f' : '#4f9be8'} /></Move>
              <M g="cyl" a={[0.98, 0.98, 0.05, 4]} c={theme.accent} glow={1.7} p={[0, th, 0]} r={[0, Math.PI / 4, 0]} s={[1.12, 1, 1.12]} op={0.5} />
              <Sign text={num(Math.max(0, m * x + b))} w={1.3} h={0.7} max={0.6} font="display" position={[0, Math.max(0.4, h - 0.45), 0.78]} c="#2a1a10" edge={false} />
              <Sign text={`${x} ${T.x}`} w={1.7} h={0.42} max={0.36} position={[0, -0.32, 1.7]} />
            </group>
          )
        })}
        <Hopper heights={[0, 1, 2, 3, 4].map(x => H(m, b, x))} go={go} end={end} />
      </Scene>
      <blockquote>{T.t}</blockquote>
      <p>Set the stairs to tell this story. The glowing frames show where each step should end up.</p>
      <Dial id="b3" label="b, the start" value={b} min={0} max={10} show={num(b)} disabled={busy} onChange={v => { setB(v); setNote(null) }} />
      <Dial id="m3" label="m, the change each step" value={m} min={-3} max={3} step={0.5} show={shown} disabled={busy} onChange={v => { setM(v); setNote(null) }} />
      <p className="formula">{T.y} = <b>{shown}</b> × {T.x} + <b>{b}</b></p>
      <button className="btn" disabled={busy} onClick={() => { setBusy(true); setNote(null); setGo(g => g + 1) }}>Tell the story</button>
      <Say note={note} /><Help k="tales" at={i} off={won > i} /><Tally have={won} of={3} what="stories told" />
      {won > i && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setM(0); setB(5); setNote(null) }}>Next story</button>}
    </>
  )
}

/* ---------- Chamber 4: mirrors at right angles ---------- */
const MIRRORS = [
  { want: 'par', n: 2, d: 1, b: 2, t: 'Make your gold beam run parallel to the blue one, so they never meet.' },
  { want: 'perp', n: 2, d: 1, b: 2, t: 'Now make your beam cross the blue one at a perfect right angle, 90°. Your rise can go below zero.' },
  { want: 'perp', n: -3, d: 4, b: 1, t: 'Another right angle. This time the blue beam falls. Your rise can go below zero. Aim for 90°.' },
]
/** The run and rise of a beam, drawn on the board from the origin. */
function Legs({ n, d, b = 0, c, off }: { n: number; d: number; b?: number; c: string; off: number }) {
  const k = Math.min(1, 4.6 / Math.max(Math.abs(n), d)), x = d * k, y = n * k, s = Math.sign(n) || 1
  return (
    <group position={[0, CY + b * U + off, 0.14]}>
      <M a={[x * U, 0.09, 0.04]} c={c} glow={1.2} p={[(x * U) / 2, 0, 0]} />{n !== 0 && <M a={[0.09, Math.abs(y) * U, 0.04]} c={c} glow={1.2} p={[x * U, (y * U) / 2, 0]} />}
      <Sign text={String(d)} w={0.7} h={0.5} max={0.46} font="display" c={c} position={[x * U * 0.5, -s * 0.26, 0.12]} />{n !== 0 && <Sign text={num(n)} w={0.8} h={0.5} max={0.46} font="display" c={c} position={[x * U + 0.32, (y * U) / 2, 0.12]} />}
    </group>
  )
}
function Mirrors({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [n, setN] = useState(1), [d, setD] = useState(3), [won, setWon] = useState(0)
  const T = MIRRORS[i], ok = T.want === 'par' ? n * T.d === T.n * d : n * T.n + d * T.d === 0
  let a = Math.abs((Math.atan2(n, d) - Math.atan2(T.n, T.d)) * 180 / Math.PI) % 180
  if (a > 90) a = 180 - a
  useEffect(() => { if (ok && won === i) { setWon(i + 1); sfx('good'); if (i === 2 && !solved) solve() } }, [ok, i, won, solved, solve])
  const blue = frac(T.n, T.d), gold = frac(n, d), size = Math.abs(n) / d, want = T.want === 'par' ? Math.abs(T.n) / T.d : T.d / Math.abs(T.n)
  const uphill = T.want === 'par' ? T.n > 0 : T.n < 0, fits = Math.abs(size - want) < 1e-9
  const tip = T.want === 'par'
    ? (n <= 0 ? 'Blue climbs to the right. Yours has to climb too.' : `Parallel beams are equally steep, and yours is too ${size > want ? 'steep' : 'shallow'}. Blue goes ${T.n} up for every ${T.d} across.`)
    : n === 0 ? `A flat beam only makes a corner with one that stands straight up. Blue ${uphill ? 'falls' : 'climbs'}, so yours must ${uphill ? 'climb' : 'fall'}.`
    : (n > 0) !== uphill ? (fits ? 'The numbers are right, but the direction is wrong. Switch the sign of your rise.' : `Both beams ${uphill ? 'fall' : 'climb'} to the right, so they can never make a square corner. Make your rise ${uphill ? 'positive' : 'negative'}.`)
    : size === Math.abs(T.n) / T.d ? `Right direction. But you kept blue’s numbers in the same places. Trade them: what was across becomes up or down.`
    : `Right direction, and ${Math.round(a)}° so far. You need to be ${size > want ? 'less steep' : 'steeper'}. Blue goes ${T.d} across and ${Math.abs(T.n)} ${T.n < 0 ? 'down' : 'up'}. In a square corner those two numbers trade places.`
  return (
    <>
      <Scene theme={theme} at={[0, 4, 11.5]} look={[0, 3.2, 0]} wide={10.4} burst={won} burstAt={[0, 3.6, 0.6]}>
        <Board accent={theme.accent}>
          <Beam m={T.n / T.d} b={T.want === 'par' ? T.b : 0} c="#5ab4ff" /><Beam m={n / d} b={0} c={ok ? '#fff3a0' : '#ffb84d'} glow={ok ? 2.6 : 1.7} />
          <Legs n={T.n} d={T.d} b={T.want === 'par' ? T.b : 0} c="#8fd0ff" off={-0.03} /><Legs n={n} d={d} c="#ffd9a0" off={0.03} />
          {T.want === 'perp' && ok && <group position={[0, CY, 0.2]} rotation={[0, 0, Math.atan2(T.n, T.d)]}><M a={[0.36, 0.04, 0.03]} c="#ffffff" glow={1.6} p={[0.18, 0.36, 0]} /><M a={[0.04, 0.36, 0.03]} c="#ffffff" glow={1.6} p={[0.36, 0.18, 0]} /></group>}
        </Board>
        <Sign text={`${Math.round(a)}°`} w={1.6} h={0.9} max={0.8} font="display" position={[3.9, 4.8, 0.3]} c={ok ? '#fff3a0' : '#ffffff'} />
        <group position={[-3.9, 0, 1.4]} rotation={[0, 0.7, 0]}><Hero /></group>
      </Scene>
      <p>{T.t}</p>
      <Dial id="n" label="Rise" value={n} min={-6} max={6} show={num(n)} onChange={setN} />
      <Dial id="d" label="Run" value={d} min={1} max={6} onChange={setD} />
      <p className="formula"><span className="blue">blue slope <b>{blue}</b></span> <span className="gold">your slope <b>{gold}</b></span> angle <b>{Math.round(a)}°</b></p>
      <Say note={ok ? { t: T.want === 'par' ? 'Same slope, different height. Parallel.' : `A right angle. ${blue} and ${gold}: flipped over, with the sign switched. Multiply them and you get −1.`, k: 'good' } : { t: tip, k: 'hint' }} /><Help k="mirror" at={i} off={ok} />
      <Tally have={won} of={3} what="beams set" />
      {ok && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setN(1); setD(1) }}>Next beam</button>}
    </>
  )
}

export const math: Module = {
  id: 'math', section: 'Math', shrine: 'Summit of Slope', topic: 'lines, rates and what they mean',
  guide: { name: 'Juniper', coat: 'blue' },
  greeting: 'Everything up here is steep, and steepness is only a fraction. Build it with your paws first. The formula will feel like something you already knew.',
  boss: { id: 'golem', name: 'The Grade Golem', taunt: 'I stand between you and y. Few remember which way is run.' },
  relic: { name: 'Skyhook Boots', gives: 'They let you jump a second time in mid-air.', how: 'Press Space again while you are off the ground. Tall pillars are now in reach.', howTouch: 'Tap Jump again while you are off the ground. Tall pillars are now in reach.' },
  theme: { top: '#2f7fe0', low: '#ffe9bf', ground: '#d9c06a', rim: '#a98a63', accent: '#ffd257', air: 'numbers' },
  format: 'ACT Math: 45 questions in 50 minutes, about 67 seconds each.', pace: 67,
  steps: [
    { id: 'ramp', name: 'Ramps and Rays', hook: 'Can ramps of different sizes be equally steep?', Play: Steepness,
      rule: { title: 'Slope is up over across', body: 'Slope = rise ÷ run = change in y ÷ change in x. Only the ratio matters: 1/2, 2/4 and 3/6 are the same steepness.',
        example: 'Through (2, 3) and (6, 11): rise 11 − 3 = 8, run 6 − 2 = 4, slope 8/4 = 2.', trap: 'Putting run on top, or subtracting the points in different orders. Start with the same point both times.' } },
    { id: 'light', name: 'The Light Board', hook: 'A beam has two dials. What does each one control?', Play: Light,
      rule: { title: 'y = mx + b, by feel', body: 'b slides the line up and down and is where it crosses the y-axis. m tilts it: positive climbs to the right, negative falls, and zero is flat.',
        example: 'For 3x + 2y = 8, get y alone first: y = −(3/2)x + 4. Now read the slope, −3/2.', trap: 'Reading the slope straight from 3x + 2y = 8 and answering 3. It must be in y = form first.' } },
    { id: 'tales', name: 'Staircase Stories', hook: 'In a word problem, which number is the slope?', Play: Tales,
      rule: { title: 'Start and rate', body: 'The number that repeats (per, each, every) is the slope. The number you have before anything happens is the intercept.',
        example: 'A plan costs $15 plus $4 per visit: C = 4v + 15.', trap: 'Using the numbers in the order they appear. Stories often give the rate first.' } },
    { id: 'bench', name: 'The Balance Bench', hook: 'An equation is a level beam. What can you do to it without tipping it?', Play: bench('bench', [
      { eq: '4x - 3 = 8', q: 'Get x alone. Drop action tiles on the row and watch it change.', why: 'Add 3, then divide by 4: x = 11/4. The answer does not have to be a whole number.' },
      { eq: '5x + 2x - 4 = 17', q: 'Two terms here match. You choose what to do first.', why: '7x = 21, so x = 3. Combining first or adding 4 first both work.' },
      { eq: '3(x + 2) = 2x + 11', q: 'Now x is on both sides, and one of them is inside brackets.', why: '3x + 6 = 2x + 11, so x = 5. The 3 multiplies both terms in the brackets.' },
      { eq: '3x + 2y = 8', for: 'y', q: 'Get y alone. The answer will have an x in it, and that is fine.', why: 'y = 4 − (3/2)x. Now the slope can be read: −3/2.' },
    ]),
      rule: { title: 'Both sides, every time', body: 'An equation stays true when you do the same thing to both sides. Undo whatever sits beside the letter first, then whatever multiplies it. Matching terms on one side can be combined at any time.',
        example: '4x − 3 = 8. Add 3 to both sides: 4x = 11. Divide both sides by 4: x = 11/4.', trap: 'Dividing only part of a side. In 2y = 8 − 3x, dividing by 2 gives 4 − (3/2)x. Both terms are divided.' } },
    { id: 'mirror', name: 'Mirror Beams', hook: 'What makes two lines meet at a perfect corner?', Play: Mirrors,
      rule: { title: 'Parallel and perpendicular', body: 'Parallel lines have equal slopes. For perpendicular lines, flip the fraction and switch the sign: 2 becomes −1/2, and −3/4 becomes 4/3.',
        example: 'A line perpendicular to y = 5x − 1 has slope −1/5.', trap: 'Doing only half of it. Flipping without switching the sign gives 1/5, and that will be one of the choices.' } },
  ],
  questions: [
    { id: 'm1', skill: 'Slope from two points', stem: 'What is the slope of the line through (−2, 7) and (4, −5) in the standard (x, y) coordinate plane?', choices: ['−2', '−1/2', '1/2', '2'], answer: 0,
      why: ['Rise is −5 − 7 = −12. Run is 4 − (−2) = 6. So −12/6 = −2.', 'This is run over rise, upside down.', 'This is upside down and has lost the negative sign.', 'The size is right, but the line falls from left to right, so the slope is negative.'] },
    { id: 'm2', skill: 'Slope from an equation', stem: 'What is the slope of the line 4x − 6y = 18?', choices: ['−2/3', '−3', '2/3', '4'], answer: 2,
      why: ['Watch the sign: dividing −4x by −6 gives a positive.', 'This is the y-intercept, not the slope.', '−6y = −4x + 18, so y = (4/6)x − 3. The slope is 2/3.', '4 is the slope only if the equation already says y = 4x + …'] },
    { id: 'm3', skill: 'Rates in stories', stem: 'A pottery studio charges a $25 membership fee plus $8 for each class. Which equation gives the total cost C, in dollars, of c classes?', choices: ['C = 25c + 8', 'C = 8c + 25', 'C = 33c', 'C = 8(c + 25)'], answer: 1,
      why: ['This charges $25 for every class and the fee of $8 once.', 'The $8 repeats with each class. The $25 is paid once.', 'This charges the membership again with every class.', 'This multiplies the $25 fee by 8 as well.'] },
    { id: 'm4', skill: 'Perpendicular lines', stem: 'Which line is perpendicular to y = −(2/5)x + 3?', choices: ['y = −(5/2)x + 1', 'y = (2/5)x − 3', 'y = −(2/5)x + 1', 'y = (5/2)x − 4'], answer: 3,
      why: ['Flipped, but the sign was not switched.', 'The sign switched, but the fraction was not flipped.', 'Same slope, so this line is parallel.', 'Flip 2/5 to 5/2 and switch the sign. (−2/5)(5/2) = −1.'] },
    { id: 'm5', skill: 'Reading a table', stem: <>The table shows a linear function. What is the value of <i>k</i>?<table><tbody><tr><th>x</th><td>1</td><td>3</td><td>7</td></tr><tr><th>y</th><td>4</td><td>10</td><td>k</td></tr></tbody></table></>, choices: ['16', '19', '22', '28'], answer: 2,
      why: ['This adds 6 again, but x moved 4 this time, not 2.', 'This moves only 3 steps past x = 3. The distance is 4.', 'Slope is (10 − 4)/(3 − 1) = 3. From x = 3 to 7 is 4 steps: 10 + 3 · 4 = 22.', 'y is not 4 times x. Check x = 3: 4 · 3 is 12, not 10.'] },
    { id: 'm6', skill: 'Rates in stories', stem: 'A tank holds 90 gallons and drains at a constant rate. After 4 minutes it holds 66 gallons. How many minutes after draining began will it be empty?', choices: ['11', '15', '16.5', '22.5'], answer: 1,
      why: ['This is the time to drain the remaining 66 gallons. Add the first 4 minutes.', 'It lost 24 gallons in 4 minutes, so 6 per minute. 90 ÷ 6 = 15.', 'This divides 66 by 4, which is not the rate.', 'This divides 90 by 4, but 4 is minutes, not gallons per minute.'] },
    { id: 'm7', skill: 'Parallel lines', stem: 'Line p passes through (0, −2) and is parallel to y = 3x + 7. Which point is on line p?', choices: ['(1, 10)', '(2, 4)', '(3, 11)', '(4, 14)'], answer: 1,
      why: ['This point is on y = 3x + 7, the other line.', 'Line p is y = 3x − 2. At x = 2, y = 6 − 2 = 4.', 'At x = 3, y is 9 − 2 = 7. This adds 2 instead.', 'At x = 4, y is 12 − 2 = 10. This adds 2 instead.'] },
  ],
}
