import { useState } from 'react'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

const neg = (n: number) => String(n).replace('-', '−')
const plus = (n: number) => n === 0 ? '' : ` ${n < 0 ? '−' : '+'} ${Math.abs(n)}`

/* ---------- Chamber 1: a machine turns every number into another ---------- */
type First = 'double' | 'triple' | 'square'
const DO: Record<First, [string, (x: number) => number, string]> = { double: ['doubles it', x => 2 * x, '2x'], triple: ['triples it', x => 3 * x, '3x'], square: ['squares it', x => x * x, 'x²'] }
const JOBS: { t: string; secret?: [First, number]; want?: number; pair?: boolean; law?: string; why: string }[] = [
  { t: 'Numbers go in and different numbers come out. Feed the machine until you know its rule.', secret: ['double', 3], why: 'f(x) = 2x + 3. Feeding it 0 gives away the added part at once.' },
  { t: 'This machine starts differently. Try a negative number too.', secret: ['square', -2], why: 'f(x) = x² − 2. Both 3 and −3 come out as 7, because a square forgets the sign.' },
  { t: 'Now you can see the rule. Which number must go in for 11 to come out?', law: 'f(x) = 3x − 4', want: 11, why: '3x − 4 = 11, so 3x = 15 and x = 5. Working backward undoes the last thing first.' },
  { t: 'Two machines in a row: f adds 3 and g squares. Choose the order and the number, so that 49 comes out.', pair: true, want: 49, why: 'g(f(4)) = (4 + 3)² = 49. The machine written on the inside runs first.' },
]
const Box = ({ x, name, c, busy }: { x: number; name: string; c: string; busy: boolean }) => (
  <Bob position={[x, 0, 0]} h={busy ? 0.07 : 0} w={busy ? 24 : 1}>
    <M g="rbox" a={[2.3, 2.1, 1.8, 3, 0.25]} c={c} p={[0, 1.35, 0]} o={0.05} /><M g="cyl" a={[0.95, 0.45, 0.8, 20]} c="#ffcf4a" p={[0, 2.8, 0]} o={0.04} /><M g="cyl" a={[0.42, 0.42, 0.9, 16]} c="#ffcf4a" p={[1.35, 0.85, 0]} r={[0, 0, Math.PI / 2]} o={0.03} />
    <M g="cyl" a={[0.72, 0.72, 0.16, 24]} c="#fff1d4" p={[0, 1.5, 0.93]} r={[Math.PI / 2, 0, 0]} o={0.03} /><Sign text={name} w={1.1} h={0.9} max={0.85} font="display" c="#4a2748" edge={false} position={[0, 1.5, 1.04]} />
    {[-0.8, 0.8].flatMap(a => [0.65, 2.1].map(b => <M key={a + '' + b} g="ball" a={[0.09, 8, 6]} c="#ffe9a8" p={[a, b, 0.92]} />))}
    {busy && <M g="ball" a={[0.2, 12, 10]} c="#ff9a4a" glow={2} p={[0.85, 2.55, 0.3]} />}
  </Bob>
)
function Machine({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [x, setX] = useState(1), [spot, setSpot] = useState(0), [ball, setBall] = useState(1), [log, setLog] = useState<[number, number][]>([])
  const [kind, setKind] = useState<First | null>(null), [add, setAdd] = useState(0), [order, setOrder] = useState<'fg' | 'gf' | null>(null), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const J = JOBS[i], done = won > i, busy = spot > 0 && spot < (J.pair ? 4 : 2), stops: V3[] = J.pair ? [[-4.6, 0.78, 0.9], [-1.8, 3, 0], [0.1, 0.95, 0.9], [1.9, 3, 0], [4.4, 0.78, 0.9]] : [[-3.4, 0.78, 0.9], [0, 3, 0], [3, 0.78, 0.9]]
  const f = (n: number) => J.secret ? DO[J.secret[0]][1](n) + J.secret[1] : 3 * n - 4
  const win = () => { sfx('good'); setWon(i + 1); setNote({ t: J.why, k: 'good' }); if (i === JOBS.length - 1 && !solved) solve() }
  const feed = () => {
    const one = order === 'fg' ? x + 3 : x * x, end = J.pair ? (order === 'fg' ? one * one : one + 3) : f(x), path = J.pair ? [x, one, one, end] : [x, end]
    setNote(null); setBall(x); setSpot(0); sfx('dash')
    path.forEach((n, k) => setTimeout(() => {
      setSpot(k + 1); setTimeout(() => setBall(n), 130); sfx('tap')
      if (k < path.length - 1) return
      setLog(l => [...l.filter(e => e[0] !== x), [x, end] as [number, number]].slice(-6))
      if (J.want === undefined) return
      if (end === J.want) win()
      else { sfx('bad'); setNote({ t: J.pair ? `${neg(x)} came out as ${neg(end)}. ${order === 'gf' ? 'It was squared first, and only then grew by 3.' : 'What number squared makes 49?'}` : `${neg(x)} came out as ${neg(end)}. You need ${J.want}, which is ${end < J.want ? 'more' : 'less'}.`, k: 'bad' }) }
    }, 120 + k * 480))
  }
  const guess = () => {
    const g = (n: number) => DO[kind!][1](n) + add
    if (kind === J.secret![0] && add === J.secret![1]) return win()
    const miss = [...log.map(l => l[0]), 0, 1, 3, -2].find(n => g(n) !== f(n))!
    sfx('bad'); setNote({ t: `Your rule would turn ${neg(miss)} into ${neg(g(miss))}, but the machine makes ${neg(f(miss))}.`, k: 'bad' })
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 12.5]} look={[0, 1.8, 0]} wide={J.pair ? 12.6 : 10.4} burst={won} burstAt={stops[stops.length - 1]}>
        <M g="rbox" a={[J.pair ? 10.6 : 8, 0.24, 1.5, 2, 0.08]} c="#5b4a6a" p={[0, 0.1, 0.9]} />
        {J.pair ? <><Box x={-1.8} name={order === 'gf' ? 'g' : order ? 'f' : '?'} c={order === 'gf' ? '#5f8fc8' : '#d8604a'} busy={busy && spot < 2} /><Box x={1.9} name={order === 'gf' ? 'f' : order ? 'g' : '?'} c={order === 'gf' ? '#d8604a' : '#5f8fc8'} busy={busy && spot > 2} /></> : <Box x={0} name="f" c={['#d8604a', '#7c5cd6', '#3f9a78'][i]} busy={busy} />}
        <Move key={i} p={stops[spot]} k={9}><M g="ball" a={[0.5, 20, 14]} c={spot === stops.length - 1 ? '#ffd257' : '#8fd0ff'} o={0.04} /><Sign text={neg(spot ? ball : x)} w={0.95} h={0.7} max={0.66} font="display" c="#2a1838" edge={false} position={[0, 0, 0.54]} /></Move>
        <group position={[J.pair ? -5.2 : -4.3, 0, -1.2]} rotation={[0, 0.9, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Machine {i + 1} of 4</small>{J.t}</p>
      {J.law && <p className="formula"><b>{J.law}</b></p>}
      {J.pair && <Chips label="Runs first" options={[{ v: 'fg' as const, t: 'f, add 3' }, { v: 'gf' as const, t: 'g, square' }]} value={order} disabled={done || busy} onPick={v => { setOrder(v); setSpot(0); setLog([]); setNote(null) }} />}
      <Dial id="feed" label="Number to feed in" value={x} min={-6} max={9} show={neg(x)} disabled={done || busy} onChange={n => { setX(n); setSpot(0) }} />
      {J.pair && order && <p className="formula"><b>{order === 'fg' ? `g(f(${neg(x)}))` : `f(g(${neg(x)}))`}</b></p>}
      {!done && <button className={'btn' + (J.secret && log.length > 1 ? ' quiet' : '')} disabled={busy || (J.pair && !order)} onClick={feed}>Feed it {neg(x)}</button>}
      {log.length > 0 && <p className="formula">{[...log].sort((a, b) => a[0] - b[0]).map(([a, b]) => <span key={a} style={{ marginRight: 14, whiteSpace: 'nowrap' }}>{neg(a)} → <b>{neg(b)}</b></span>)}</p>}
      {J.secret && log.length > 0 && !done && <><Chips label="First, the machine" options={(Object.keys(DO) as First[]).map(v => ({ v, t: DO[v][0] }))} value={kind} onPick={v => { setKind(v); setNote(null) }} />
        <Dial id="then" label="Then it adds" value={add} min={-6} max={6} show={neg(add)} onChange={n => { setAdd(n); setNote(null) }} />
        <p className="formula">f(x) = <b>{kind ? DO[kind][2] : '?'}{plus(add)}</b></p><button className="btn" disabled={!kind || busy} onClick={guess}>That is the rule</button></>}
      <Say note={note} /><Help k="machine" at={i} off={done} /><Tally have={won} of={4} what="machines understood" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setX(1); setBall(1); setSpot(0); setLog([]); setKind(null); setAdd(0); setNote(null) }}>Next machine</button>}
    </>
  )
}

/* ---------- Chamber 2: take one stall away from the other ---------- */
type Row = [fish: number, bells: number, coins: number]
const STALLS: { a: Row; b: Row; ans: [number, number] | null; t: string; why: string }[] = [
  { a: [2, 3, 19], b: [2, 1, 9], ans: [2, 5], t: 'Two stalls sell the same fish and bells. Nobody will tell you a price, only the totals. Take one stall away from the other.', why: 'The fish cancel. Two bells cost 10, so a bell is 5 and a fish is 2.' },
  { a: [1, 2, 11], b: [3, 1, 18], ans: [5, 3], t: 'Taking away leaves a mess here. First buy the same basket more than once.', why: 'Three of the top basket hold 3 fish, just like the lower one. Then 5 bells cost 15, a bell is 3 and a fish is 5.' },
  { a: [2, 3, 23], b: [3, 2, 22], ans: [4, 5], t: 'This time both baskets need multiplying.', why: 'Three of one and two of the other give 6 fish each. Then 5 bells cost 25, a bell is 5 and a fish is 4.' },
  { a: [1, 2, 8], b: [2, 4, 20], ans: null, t: 'One of these merchants is up to something. What can the prices be?', why: 'Double the top basket and it matches the lower one exactly, yet it costs 16 and not 20. No prices can do that: no solution.' },
]
const times = (r: Row, k: number): Row => [r[0] * k, r[1] * k, r[2] * k]
const said = ([f, b, c]: Row) => { const s = [f && `${f} fish`, b && `${b} ${b === 1 ? 'bell' : 'bells'}`].filter(Boolean).join(' + ') || 'nothing'; return <>{s} = <b>{c}</b></> }
const Goods = ({ row, y, z, gone }: { row: Row; y: number; z: number; gone?: Row }) => <>
  {Array.from({ length: row[0] }, (_, i) => { const off = !!gone && i < gone[0]; return <Move key={'f' + i} p={[-4.4 + (i % 5) * 0.8, y + (off ? 1.1 : 0.3), z + Math.floor(i / 5) * 0.55]} s={off ? 0.001 : 1} k={5}><M g="ball" a={[0.26, 14, 10]} c="#ff8a6a" s={[1.25, 0.8, 0.6]} o={0.03} /><M g="cone" a={[0.2, 0.28, 4]} c="#ff8a6a" p={[-0.4, 0, 0]} r={[0, 0, -Math.PI / 2]} /><M g="ball" a={[0.04, 6, 6]} c="#2a1020" p={[0.2, 0.05, 0.13]} /></Move> })}
  {Array.from({ length: row[1] }, (_, i) => { const off = !!gone && i < gone[1]; return <Move key={'b' + i} p={[0.4 + (i % 5) * 0.7, y + (off ? 1.1 : 0.12), z + Math.floor(i / 5) * 0.55]} s={off ? 0.001 : 1} k={5}><M g="cyl" a={[0.12, 0.27, 0.42, 14]} c="#ffcf4a" p={[0, 0.24, 0]} o={0.03} /><M g="ball" a={[0.09, 8, 6]} c="#c98a2a" p={[0, 0, 0.05]} /><M g="ball" a={[0.08, 8, 6]} c="#ffe9a8" p={[0, 0.5, 0]} /></Move> })}
</>
function Stalls({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [m, setM] = useState(1), [n, setN] = useState(1), [cut, setCut] = useState(false), [fish, setFish] = useState(1), [bell, setBell] = useState(1), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const T = STALLS[i], done = won > i, A = times(T.a, m), B = times(T.b, n)
  const swap = A[2] < B[2], [hi, lo] = swap ? [B, A] : [A, B], fits = lo[0] <= hi[0] && lo[1] <= hi[1], left: Row = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], one = cut && (left[0] === 0 || left[1] === 0), none = cut && left[0] === 0 && left[1] === 0
  const win = () => { sfx('good'); setWon(i + 1); setNote({ t: T.why, k: 'good' }); if (i === STALLS.length - 1 && !solved) solve() }
  const take = () => {
    if (A[2] === B[2] || !fits) { sfx('bad'); setNote({ t: 'The smaller basket holds something the bigger one cannot give up. Change how many of each you buy.', k: 'bad' }); return }
    sfx('dash'); setCut(true)
    setNote(left[0] === 0 && left[1] === 0 ? { t: `Everything cancelled, but ${left[2]} coins are still on the table. What does that mean?`, k: 'hint' } : left[0] === 0 || left[1] === 0 ? { t: `Only ${left[0] ? 'fish' : 'bells'} are left. That gives you one price, and the first stall gives you the other.`, k: 'good' } : { t: 'Fish and bells are both still there, so you cannot read a price. Make one kind match in both baskets first.', k: 'bad' })
  }
  const pay = () => {
    const bad = [T.a, T.b].find(r => r[0] * fish + r[1] * bell !== r[2])
    if (!bad) return win()
    sfx('bad'); setNote({ t: `At those prices, ${bad[0]} fish and ${bad[1]} ${bad[1] === 1 ? 'bell' : 'bells'} would cost ${bad[0] * fish + bad[1] * bell}, not ${bad[2]}.`, k: 'bad' })
  }
  const set = (f: (n: number) => void) => (v: number) => { f(v); setCut(false); setNote(null) }
  const rows: [Row, number, string][] = [[A, 2.3, '#d6476a'], [B, 0.5, '#3f7fd0']]
  return (
    <>
      <Scene theme={theme} at={[0, 5.2, 12]} look={[0, 2.2, 0]} wide={12.4} burst={won} burstAt={[0, 2.5, 1]}>
        {rows.map(([r, y, c], k) => <group key={k}><M g="rbox" a={[10.4, 0.2, 2, 2, 0.06]} c="#a06a42" p={[0, y, 0]} o={0.04} />{[-5, 5].map(x => <M key={x} g="cyl" a={[0.1, 0.12, 1.9, 8]} c="#8a5638" p={[x, y + 0.9, -0.8]} />)}
          {Array.from({ length: 9 }, (_, j) => <M key={j} g="rbox" a={[1.16, 0.14, 0.9, 1, 0.05]} c={j % 2 ? '#fff1d4' : c} p={[-4.64 + j * 1.16, y + 1.72, -0.7]} r={[0.45, 0, 0]} />)}
          <Goods key={i + '-' + k} row={r} y={y + 0.1} z={0} gone={cut ? lo : undefined} />
          <M g="cyl" a={[0.62, 0.62, 0.14, 24]} c="#ffd257" p={[4.55, y + 0.75, 0.6]} r={[Math.PI / 2, 0, 0]} o={0.04} /><Sign text={String(cut ? (r === hi ? left[2] : 0) : r[2])} w={1} h={0.8} max={0.72} font="display" c="#5a3410" edge={false} position={[4.55, y + 0.75, 0.7]} /></group>)}
        <group position={[-6, 0, 1.6]} rotation={[0, 0.7, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Market {i + 1} of 4</small>{T.t}</p>
      <Dial id="top" label="Buy the top basket" value={m} min={1} max={3} show={`× ${m}`} disabled={done} onChange={set(setM)} /><Dial id="low" label="Buy the lower basket" value={n} min={1} max={3} show={`× ${n}`} disabled={done} onChange={set(setN)} />
      <p className="formula">{said(A)}<br />{said(B)}{cut && <><br />Left over: {said(left)}</>}</p>
      {!done && !cut && <button className="btn" onClick={take}>Take the smaller from the bigger</button>}
      {one && !done && !none && <><Dial id="pb" label="Price of a bell" value={bell} min={1} max={9} onChange={v => { setBell(v); setNote(null) }} /><Dial id="pf" label="Price of a fish" value={fish} min={1} max={9} onChange={v => { setFish(v); setNote(null) }} /><button className="btn" onClick={pay}>Name the prices</button></>}
      {none && !done && <Chips<string> label="The prices are" options={[{ v: 'one', t: 'one exact pair' }, { v: 'any', t: 'any of many pairs' }, { v: 'no', t: 'impossible' }]} value={null} onPick={v => { if (v === 'no') win(); else { sfx('bad'); setNote({ t: v === 'any' ? 'That happens when the totals match too, leaving 0 = 0. Here 0 goods cost 4 coins.' : 'Everything cancelled, so nothing is left to set a price.', k: 'bad' }) } }} />}
      <Say note={note} /><Help k="stalls" at={i} off={done} /><Tally have={won} of={4} what="markets settled" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setM(1); setN(1); setCut(false); setFish(1); setBell(1); setNote(null) }}>Next market</button>}
    </>
  )
}

/* ---------- Chamber 3: an exponent only counts gems ---------- */
/** Groups of gems before the forge: `up` above the bar, `down` below it. Fours are plain numbers. */
const FORGE: { t: string; ask: string; show: string; up: number[]; down?: number[]; num?: string; keep?: number; min: number; max: number; ans: number; label: string; out: (n: number) => string; why: string; slip: (n: number) => string }[] = [
  { t: 'Each gem is one x. Two stacks are multiplied together. How tall is the new one?', ask: 'x³ · x²', show: 'x', up: [3, 2], min: 0, max: 9, ans: 5, label: 'Gems in the new stack', out: n => `x³ · x² = x^${n}`, why: 'xxx times xx is five x’s in a row: x⁵. Multiplying adds the exponents.', slip: n => n === 6 ? 'You multiplied 3 and 2. Count the gems instead.' : 'Count every gem in both stacks.' },
  { t: 'Now a whole stack is squared.', ask: '(x³)²', show: 'x', up: [3, 3], min: 0, max: 9, ans: 6, label: 'Gems in the new stack', out: n => `(x³)² = x^${n}`, why: 'Squaring makes a second copy of the stack: 3 + 3 = 3 × 2 = 6. A power of a power multiplies.', slip: n => n === 5 ? 'You added 3 and 2. Squared means two whole copies.' : n === 9 ? 'You squared the 3. The stack is what gets squared.' : 'How many copies of the stack are there?' },
  { t: 'Division. Gems below the bar cancel gems above it. What is left?', ask: 'x² ÷ x⁵', show: 'x', up: [2], down: [5], min: -6, max: 6, ans: -3, label: 'Exponent that is left', out: n => `x² ÷ x⁵ = x^${n}`, why: 'Two pairs cancel, and three gems stay below the bar: 1/x³. A negative exponent means “below the bar.”', slip: n => n === 3 ? 'Three gems are left, but look which side of the bar they are on.' : n === -2 || n === 2 ? 'Do not divide the exponents. Cancel the gems in pairs.' : 'Cancel one above with one below until one side runs out.' },
  { t: 'The number is inside the brackets too. What number stands in front?', ask: '(2x²)³', show: 'x', up: [2, 2, 2], num: '2', min: 1, max: 12, ans: 8, label: 'Number in front', out: n => `(2x²)³ = ${n}x⁶`, why: 'Three copies hold three 2s, and 2 · 2 · 2 = 8. The answer is 8x⁶, not 2x⁶ or 6x⁶.', slip: n => n === 6 ? 'Three 2s are multiplied here, not added.' : n === 2 ? 'The 2 is copied three times, just like the gems.' : 'Multiply the 2 from each copy.' },
  { t: 'A fraction for an exponent. The bottom says how many equal parts to split 8 into. The top says how many parts to keep.', ask: '8^(2/3)', show: '2', up: [1, 1, 1], keep: 2, min: 1, max: 16, ans: 4, label: 'Value of 8^(2/3)', out: n => `8^(2/3) = ${n}`, why: '8 = 2 · 2 · 2, three equal parts. Keep two of them: 2 · 2 = 4. The bottom is a root, and the top is a power.', slip: n => n === 2 ? 'That is one part. The top says to keep two.' : n === 5 || n === 6 ? 'You took two thirds of 8. An exponent splits by multiplying, not by adding.' : 'Which number, three times over, multiplies to 8?' },
]
/** Real superscripts, wherever a caret is written. */
const Pow = ({ t }: { t: string }) => <>{t.split(/(\^\([^)]*\)|\^-?\d+)/).map((s, i) => s[0] === '^' ? <sup key={i}>{s.replace(/[\^()]/g, '').replace('-', '−')}</sup> : s)}</>
const Gem = ({ c, label }: { c: string; label: string }) => <><M g="cyl" a={[0.5, 0.5, 0.46, 6]} c={c} o={0.04} /><M g="cyl" a={[0.34, 0.5, 0.12, 6]} c="#ffffff" op={0.55} p={[0, 0.28, 0]} /><Sign text={label} w={0.7} h={0.5} max={0.46} font="display" c="#ffffff" position={[0, 0, 0.52]} /></>
function Forge({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [v, setV] = useState(1), [hot, setHot] = useState(false), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const F = FORGE[i], done = won > i, down = F.down ?? [], pairs = Math.min(F.up.reduce((a, b) => a + b, 0), down.reduce((a, b) => a + b, 0)), H = 0.56, bar = down.length ? 3.35 : 0.65
  const lay = (groups: number[], dir: 1 | -1) => { let k = 0; return groups.flatMap((g, a) => Array.from({ length: g }, (_, b) => ({ k: k++, a, b, x: (a - (groups.length - 1) / 2) * 1.9, y: bar + dir * (0.45 + b * H) }))) }
  const forge = () => {
    setHot(true); sfx('dash')
    setTimeout(() => { if (v === F.ans) { sfx('good'); setWon(i + 1); setNote({ t: F.why, k: 'good' }); if (i === FORGE.length - 1 && !solved) solve() } else { sfx('bad'); setHot(false); setNote({ t: F.slip(v), k: 'bad' }) } }, v === F.ans ? 650 : 250)
  }
  const melt = hot && done
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12]} look={[0, 2.4, 0]} wide={10} burst={won} burstAt={[0, bar + 1.5, 0.6]}>
        <M g="rbox" a={[7.4, 0.26, 1.7, 2, 0.08]} c="#4d4668" p={[0, bar, 0]} o={0.04} /><M g="rbox" a={[7, 0.06, 0.12, 1, 0.02]} c="#ff9a4a" glow={1.6} p={[0, bar + 0.02, 0.88]} />
        {down.length ? [-3.4, 3.4].map(x => <M key={x} g="cyl" a={[0.16, 0.22, bar, 10]} c="#6a6288" p={[x, bar / 2, -0.4]} />) : <M g="cyl" a={[2.6, 3, 0.55, 24]} c="#6a6288" p={[0, 0.25, 0]} o={0.04} />}
        {lay(F.up, 1).map(g => { const away = melt && (g.k < pairs || (F.keep !== undefined && g.a >= F.keep)); return <Move key={i + 'u' + g.k} p={melt ? [F.num ? 0.5 : 0, away ? bar + 0.2 : bar + 0.45 + g.k * H, 0.2] : [g.x + (F.num ? 0.35 : 0), g.y, 0.2]} s={away ? 0.001 : 1} k={5}><Gem c={F.show === '2' ? '#e8883a' : '#4b8df0'} label={F.show} /></Move> })}
        {lay(down, -1).map(g => { const away = melt && g.k < pairs; return <Move key={i + 'd' + g.k} p={melt ? [0, away ? bar - 0.2 : bar - 0.45 - (g.k - pairs) * H, 0.2] : [g.x, g.y, 0.2]} s={away ? 0.001 : 1} k={5}><Gem c="#d0508a" label="x" /></Move> })}
        {F.num && F.up.map((_, a) => <Move key={i + 'n' + a} p={melt ? [-0.75, bar + 0.75, 0.3] : [(a - 1) * 1.9 - 0.45, bar + 0.72, 0.3]} s={melt && a ? 0.001 : melt ? 1.4 : 1} k={5}><Sign text={melt ? '8' : F.num!} w={0.8} h={0.9} max={0.85} font="display" c="#ffe07a" position={[0, 0, 0.3]} /></Move>)}
        <group position={[-4.5, 0, 0.8]} rotation={[0, 0.8, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Forging {i + 1} of 5</small>{F.t}</p>
      <p className="formula"><b><Pow t={F.ask} /></b></p>
      <Dial id="forge" label={F.label.includes('^') ? 'Value' : F.label} value={v} min={F.min} max={F.max} show={neg(v)} disabled={done || hot} onChange={n => { setV(n); setNote(null) }} />
      <p className="formula"><Pow t={F.out(v)} /></p>
      {!done && <button className="btn" disabled={hot} onClick={forge}>Light the forge</button>}
      <Say note={note} /><Help k="forge" at={i} off={done} /><Tally have={won} of={5} what="forgings right" />
      {done && i < 4 && <button className="btn" onClick={() => { setI(i + 1); setV(1); setHot(false); setNote(null) }}>Next forging</button>}
    </>
  )
}

export const math4: Module = {
  id: 'math', hall: 'math4', section: 'Math', shrine: 'The Machine Works', topic: 'functions, systems and exponents',
  guide: { name: 'Juniper', coat: 'blue' }, greeting: 'Everything in here takes a number and gives you back another. Do not ask it why. Feed it, and watch.',
  boss: { id: 'engine', name: 'The Runaway Engine', taunt: 'Three times two is six, so x cubed times x squared is x to the sixth! Faster! Faster!' },
  relic: { name: 'Cog the kitten', gives: 'A seal point kitten who had been keeping warm beside the boiler. He will follow you around the island.', how: 'Put a fish in, and a purr comes out.', kitten: 'seal' },
  theme: { top: '#2b3a6e', low: '#ffb184', ground: '#a9867c', rim: '#6a4f5c', accent: '#ffb84d', sun: '#ffe0c0', air: 'sparkle' },
  format: 'Functions and algebra are among the largest parts of ACT Math. Most questions use the same few moves.', pace: 67,
  steps: [
    { id: 'machine', name: 'The Number Machine', hook: 'It swallows a 1 and spits out a 5. What is it doing in there?', Play: Machine,
      rule: { title: 'f(x) means: put x in', body: 'Swap every x in the rule for what is in the brackets, then work it out. In g(f(x)), start on the inside: f runs first.', example: 'With f(x) = x + 3 and g(x) = x²: g(f(2)) = g(5) = 25, but f(g(2)) = f(4) = 7.', trap: 'Reading f(2) as f times 2. And reading “f(a) = 11” as if 11 went in. 11 is what came out.' } },
    { id: 'stalls', name: 'The Twin Stalls', hook: 'Two receipts, two secret prices. Can you find both without asking?', Play: Stalls,
      rule: { title: 'Make one kind match, then subtract', body: 'Multiply one or both equations until one variable has the same number in each. Subtract, and that variable is gone. Put what you find back into either equation.', example: 'x + 2y = 11 and 3x + y = 18: triple the first to get 3x + 6y = 33, subtract to get 5y = 15, so y = 3 and x = 5.', trap: 'If everything cancels: a false line such as 0 = 4 means no solution, and 0 = 0 means endless solutions.' } },
    { id: 'forge', name: 'The Gem Forge', hook: 'x³ times x². Is it x⁵ or x⁶? Stack the gems and see.', Play: Forge,
      rule: { title: 'An exponent counts copies', body: 'Multiplying adds exponents. Dividing subtracts them. A power of a power multiplies them. A negative exponent goes below the bar, and in a fraction the bottom is a root.', example: 'x³ · x² = x⁵, (x³)² = x⁶, x² ÷ x⁵ = 1/x³ and 8 to the 2/3 is (∛8)² = 4.', trap: 'Forgetting the number in front: (2x²)³ is 8x⁶, not 2x⁶.' } },
  ],
  questions: [
    { id: 'md1', skill: 'Functions', stem: 'If f(x) = x² − 4x and g(x) = x + 3, what is g(f(2))?', choices: ['−4', '−1', '1', '5'], answer: 1, why: ['This is f(2). It still has to go through g.', 'f(2) = 4 − 8 = −4, and g(−4) = −4 + 3 = −1.', 'Check the sign: −4 + 3 is below zero.', 'This is f(g(2)), the other order.'] },
    { id: 'md2', skill: 'Systems', stem: 'If 2x + y = 11 and x − y = 4, what is the value of x + y?', choices: ['1', '4', '5', '6'], answer: 3, why: ['This is y alone.', 'This is x − y, which was given.', 'This is x alone. The question asks for the sum.', 'Add the equations: 3x = 15, so x = 5 and y = 1. The sum is 6.'] },
    { id: 'md3', skill: 'Exponents', stem: 'For x ≠ 0, which expression is equal to (x⁵ · x³) ÷ x²?', choices: ['x⁶', 'x⁴', 'x¹⁰', 'x¹³'], answer: 0, why: ['5 + 3 = 8 gems above the bar, and 2 cancel: x⁶.', 'This divides 8 by 2. Exponents are subtracted.', 'This adds all three exponents.', 'This multiplies 5 by 3 and then subtracts 2.'] },
    { id: 'md4', skill: 'Systems', stem: 'For what value of k does the system 3x + 2y = 7 and 6x + ky = 5 have no solution?', choices: ['2', '3', '4', '5'], answer: 2, why: ['With 2, the left sides do not match after doubling.', 'With 3, the lines have different slopes and cross once.', 'Doubling the first gives 6x + 4y = 14. The left sides match at k = 4, but 14 is not 5.', 'With 5, the lines still cross once.'] },
    { id: 'md5', skill: 'Exponents', stem: <>What is the value of 27<sup>2/3</sup>?</>, choices: ['3', '9', '18', '81'], answer: 1, why: ['This is only the cube root. It still has to be squared.', 'The cube root of 27 is 3, and 3² = 9.', 'This takes two thirds of 27.', 'This squares 9 instead of 3.'] },
    { id: 'md6', skill: 'Logarithms', stem: 'If log₂ x = 5, what is the value of x?', choices: ['10', '7', '32', '25'], answer: 2, why: ['A logarithm is an exponent, not a product.', 'This adds the two numbers.', 'The log is the exponent: 2⁵ = 32.', 'This is 5², with base and exponent swapped.'] },
    { id: 'md7', skill: 'Sequences', stem: 'The first three terms of an arithmetic sequence are 5, 9 and 13. What is the 20th term?', choices: ['81', '80', '85', '76'], answer: 0, why: ['From the 1st term to the 20th is 19 steps: 5 + 19 · 4 = 81.', 'This is 20 · 4, which leaves out the start.', 'This takes 20 steps. The first term needs none.', 'This is 19 · 4, without the 5 you start from.'] },
  ],
}
