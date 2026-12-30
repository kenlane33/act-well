import { useState } from 'react'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

const neg = (n: number) => String(n).replace('-', '−')

/* ---------- Chamber 1: lay the choices out in rows until the count is obvious ---------- */
const INK = ['#ff6b5e', '#4fa8ff', '#ffcf4a', '#5fc07a', '#b98cff']
const perms = (n: number, k: number): number[][] => k === 0 ? [[]] : Array.from({ length: n }, (_, a) => a).flatMap(a => perms(n, k - 1).filter(p => !p.includes(a)).map(p => [a, ...p])).filter(p => new Set(p).size === p.length)
const every = perms(4, 4), locks = perms(5, 3)
const WAYS: { t: string; rows: number[][][]; row: string; max: number; ans: number; why: string; slip: (n: number) => string }[] = [
  { t: 'Three hats and four capes. How many different outfits?', rows: [0, 1, 2].map(h => [0, 1, 2, 3].map(c => [h, c])), row: 'a hat', max: 20, ans: 12, why: 'Each of the 3 hats goes with all 4 capes: 4 + 4 + 4, or 3 × 4 = 12.', slip: n => n === 7 ? 'You added hats to capes. Lay out one hat and count its outfits.' : 'Lay out one row and count it. How many rows will there be?' },
  { t: 'Four kittens line up for fish. In how many different orders can they stand?', rows: [0, 1, 2, 3].map(a => every.filter(p => p[0] === a)), row: 'a first kitten', max: 40, ans: 24, why: '4 choices for first, then 3, then 2, then 1: 4 × 3 × 2 × 1 = 24.', slip: n => n === 16 ? 'That lets a kitten stand in two places. After the first, only 3 are left.' : n === 10 ? 'The choices are multiplied, not added.' : 'Fix who is first and lay out that row.' },
  { t: 'Five cats meet, and each pair touches noses once. How many nose touches?', rows: [0, 1, 2, 3].map(a => [1, 2, 3, 4].filter(b => b > a).map(b => [a, b])), row: 'a cat’s new greetings', max: 30, ans: 10, why: '4 + 3 + 2 + 1 = 10. Or 5 × 4 = 20, halved, because red with blue is the same touch as blue with red.', slip: n => n === 20 ? 'You counted every touch twice, once from each side.' : n === 25 ? 'A cat cannot touch its own nose, and each pair counts once.' : 'The second cat has already met the first. What happens to each row?' },
  { t: 'A lock takes three different colors out of five, in order. How many codes are there?', rows: [0, 1, 2, 3, 4].map(a => locks.filter(p => p[0] === a)), row: 'a first color', max: 130, ans: 60, why: '5 × 4 × 3 = 60. Order matters on a lock, so nothing is divided away.', slip: n => n === 125 ? 'That allows the same color twice. These must be different.' : n === 10 ? 'That ignores the order, but a lock cares about it.' : 'Five first colors. How many codes start with red?' },
]
function Ways({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [shown, setShown] = useState(0), [v, setV] = useState(1), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const W = WAYS[i], done = won > i, n = W.rows[0][0].length, cols = W.rows[0].length, u = Math.min(0.46, 8.4 / (cols * (n + 0.7))), up = done ? W.rows.length : shown, gap = 3.6 / W.rows.length
  const check = () => { if (v === W.ans) { sfx('good'); setWon(i + 1); setNote({ t: W.why, k: 'good' }); if (i === WAYS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: W.slip(v), k: 'bad' }) } }
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 12]} look={[0, 2.5, 0]} wide={11} burst={won} burstAt={[0, 3, 1]}>
        <M g="rbox" a={[9.9, 4.5, 0.4, 2, 0.12]} c="#3d3560" p={[0, 2.85, -0.3]} o={0.05} /><M g="rbox" a={[10.3, 0.3, 0.8, 2, 0.08]} c="#d6a24a" p={[0, 0.5, -0.2]} o={0.03} />{[-4.4, 4.4].map(x => <M key={x} g="cyl" a={[0.16, 0.2, 0.6, 10]} c="#8a6a3a" p={[x, 0.2, -0.2]} />)}
        {W.rows.slice(0, up).map((row, r) => <Move key={i + '-' + r} p={[0, 4.65 - (r + 0.5) * gap - (3.6 - gap * W.rows.length) / 2, 0.1]} from={[0, 6.5, 0.4]} k={5}>
          {row.flatMap((tok, c) => tok.map((q, k) => { const x = (c - (cols - 1) / 2) * (n + 0.7) * u + (k - (n - 1) / 2) * u; return i === 0 && k === 0 ? <M key={c + 'h' + k} g="cone" a={[0.24, 0.5, 14]} c={INK[q]} p={[x, 0.05, 0.1]} /> : <M key={c + 'b' + k} g="ball" a={[u * 0.47, 12, 9]} c={INK[q]} p={[x, 0, 0.1]} /> }))}
        </Move>)}
        <group position={[-5.6, 0, 1.6]} rotation={[0, 0.7, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Count {i + 1} of 4</small>{W.t}</p>
      {!done && <button className="btn quiet" disabled={shown >= 2} onClick={() => { sfx('place'); setShown(shown + 1); setNote(null) }}>{shown < 2 ? `Lay out ${W.row}` : 'Two rows are enough to see the pattern'}</button>}
      {up > 0 && <p className="formula">{W.rows.slice(0, up).map(r => r.length).join(' + ')}{!done && ' + …'}{done && <> = <b>{W.ans}</b></>}</p>}
      <Dial id="ways" label="How many in all" value={v} min={1} max={W.max} disabled={done} onChange={k => { setV(k); setNote(null) }} />
      {!done && <button className="btn" onClick={check}>That is all of them</button>}
      <Say note={note} /><Help k="ways" at={i} off={done} /><Tally have={won} of={4} what="counted" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setShown(0); setV(1); setNote(null) }}>Next count</button>}
    </>
  )
}

/* ---------- Chamber 2: a leash draws a circle ---------- */
const POSTS: { h: number; k: number; r: number; bowls?: [number, number][]; eq?: string; t: string; why: string; hint: string }[] = [
  { h: 2, k: 1, r: 3, bowls: [[-1, 1], [5, 1], [2, 4]], t: 'Place the post and the leash so that the cat’s path passes through all three bowls.', why: 'The center is (2, 1) and every bowl is 3 away. Look at the equation: the signs inside flip, and the radius is squared.', hint: 'Two of the bowls are level with each other. The post is halfway between them.' },
  { h: -3, k: 2, r: 2, eq: '(x + 3)² + (y − 2)² = 4', t: 'Now you only get the equation. Build its circle.', why: 'x + 3 means the center is at −3. And 4 is the radius squared, so the leash is 2.', hint: 'Inside the brackets the signs are flipped, and 4 is not the radius yet.' },
  { h: 1, k: 1, r: 5, bowls: [[-2, -3], [4, 5]], t: 'These two bowls are at opposite ends of a diameter.', why: 'The center is the midpoint: (−2 + 4)/2 = 1 and (−3 + 5)/2 = 1. From there to a bowl is 3 across and 4 up, so the radius is 5.', hint: 'The post stands exactly halfway: average the x’s, then average the y’s.' },
  { h: 2, k: -1, r: 3, eq: 'x² − 4x + y² + 2y = 4', t: 'This equation has been unfolded. Fold it back up.', why: 'x² − 4x needs 4 to become (x − 2)², and y² + 2y needs 1 to become (y + 1)². Add both to the right side too: 4 + 4 + 1 = 9.', hint: 'Half of −4 is −2, and half of 2 is 1. Those are the numbers inside the brackets.' },
]
const G = 0.62, inside = (v: string, n: number) => n === 0 ? `${v}²` : `(${v} ${n > 0 ? '−' : '+'} ${Math.abs(n)})²`
function Leash({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [h, setH] = useState(0), [k, setK] = useState(0), [r, setR] = useState(1), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const P = POSTS[i], done = won > i, bowls = P.bowls ?? (done ? [[P.h + P.r, P.k], [P.h, P.k - P.r]] as [number, number][] : [])
  const chg = (f: (n: number) => void) => (n: number) => { f(n); setNote(null) }
  const check = () => {
    if (h === P.h && k === P.k && r === P.r) { sfx('good'); setWon(i + 1); setNote({ t: P.why, k: 'good' }); if (i === POSTS.length - 1 && !solved) solve(); return }
    sfx('bad'); setNote({ t: h === P.h && k === P.k ? `The post is right, but the leash is not. ${P.eq ? 'The equation gives the radius squared.' : 'How far is it from the post to a bowl?'}` : h === -P.h && k === -P.k && P.eq ? 'The post is on the opposite side. Which x makes the first bracket zero?' : P.hint, k: 'bad' })
  }
  return (
    <>
      <Scene theme={theme} at={[0, 12.4, 6.6]} look={[0, 0, 0.3]} wide={10.4} burst={won} burstAt={[h * G, 1, -k * G]}>
        <M g="rbox" a={[13 * G, 0.12, 13 * G, 1, 0.05]} c="#5f9a62" p={[0, 0.04, 0]} o={0.04} />
        {Array.from({ length: 13 }, (_, j) => j - 6).map(n => <group key={n}><M a={[12.6 * G, 0.02, n ? 0.02 : 0.07]} c={n ? '#a9d3a0' : '#fff6e4'} p={[0, 0.11, n * G]} cast={false} /><M a={[n ? 0.02 : 0.07, 0.02, 12.6 * G]} c={n ? '#a9d3a0' : '#fff6e4'} p={[n * G, 0.11, 0]} cast={false} />
          {n !== 0 && n % 2 === 0 && <><group position={[n * G, 0.16, 0.26]} rotation={[-1.1, 0, 0]}><Sign text={neg(n)} w={0.6} h={0.4} max={0.38} /></group><group position={[-0.3, 0.16, -n * G]} rotation={[-1.1, 0, 0]}><Sign text={neg(n)} w={0.6} h={0.4} max={0.38} /></group></>}</group>)}
        <Move p={[h * G, 0.12, -k * G]} k={7}><M key={r} g="torus" a={[r * G, 0.06, 8, 64]} c={done ? '#fff3a0' : '#ffb84d'} glow={done ? 1.9 : 1.4} p={[0, 0.06, 0]} r={[Math.PI / 2, 0, 0]} /><M g="cyl" a={[0.09, 0.12, 0.7, 10]} c="#d6476a" p={[0, 0.35, 0]} o={0.03} /><M g="ball" a={[0.14, 12, 10]} c="#ffe9a8" p={[0, 0.76, 0]} />
          <M g="cyl" a={[0.03, 0.03, r * G, 6]} c="#fff1d4" p={[r * G / 2, 0.2, 0]} r={[0, 0, Math.PI / 2]} /><group position={[r * G, 0, 0]} scale={0.42}><Hero /></group></Move>
        {bowls.map(([x, y]) => <group key={x + ',' + y} position={[x * G, 0.1, -y * G]}><M g="cyl" a={[0.24, 0.16, 0.16, 16]} c="#4f86c8" p={[0, 0.08, 0]} o={0.03} /><M g="ball" a={[0.13, 10, 8]} c="#ffd257" glow={1.4} p={[0, 0.18, 0]} s={[1, 0.5, 1]} /></group>)}
      </Scene>
      <p className="claim"><small>Garden {i + 1} of 4</small>{P.t}</p>{P.eq && <p className="formula"><b>{P.eq}</b></p>}{P.bowls && <p className="formula">Bowls: {P.bowls.map(([x, y]) => `(${neg(x)}, ${neg(y)})`).join('  ')}</p>}
      <Dial id="ch" label="Post, across" value={h} min={-6} max={6} show={neg(h)} disabled={done} onChange={chg(setH)} /><Dial id="ck" label="Post, up" value={k} min={-6} max={6} show={neg(k)} disabled={done} onChange={chg(setK)} /><Dial id="cr" label="Leash" value={r} min={1} max={6} disabled={done} onChange={chg(setR)} />
      <p className="formula">{inside('x', h)} + {inside('y', k)} = <b>{r * r}</b></p>
      {!done && <button className="btn" onClick={check}>Let the cat run</button>}
      <Say note={note} /><Help k="leash" at={i} off={done} /><Tally have={won} of={4} what="circles drawn" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setH(0); setK(0); setR(1); setNote(null) }}>Next garden</button>}
    </>
  )
}

/* ---------- Chamber 3: one sun, many shadows ---------- */
const SUNS: { t: string; label: string; min: number; max: number; ans: number; why: string; slip: (n: number) => string }[] = [
  { t: 'The post is 2 tall and its shadow is 3 long. The tower’s shadow is 12 long. How tall is the tower?', label: 'Height of the tower', min: 1, max: 14, ans: 8, why: 'The tower’s shadow is 4 times as long, so the tower is 4 times as tall: 4 × 2 = 8. Same sun, same shape.', slip: n => n === 11 ? 'You added 9 to both. Similar shapes grow by multiplying.' : 'How many times as long is the tower’s shadow?' },
  { t: 'The tower is 8 tall with a shadow of 12. Move the 2-tall post so that both shadows end at the same spot.', label: 'Steps from the tower', min: 1, max: 11, ans: 9, why: 'The post’s shadow is 3 long, so it stands 3 before the tip: 12 − 3 = 9. That is a small triangle inside a big one.', slip: n => n === 3 ? 'The shadow is 3 long. Measure that from the tip, not from the tower.' : 'How long is the post’s own shadow? Its tip must land at 12.' },
  { t: 'A garden is 2 by 1. You make every side 3 times as long. How many of the old gardens fit inside the new one?', label: 'Old gardens inside', min: 1, max: 20, ans: 9, why: '3 times as wide and 3 times as deep: 3 × 3 = 9. Areas grow by the square of the scale.', slip: n => n === 3 ? 'That is one row of them. How many rows fit?' : n === 6 ? 'The scale is multiplied by itself, not doubled.' : 'Count one row, and then count the rows.' },
  { t: 'Now a box. You double every side. How many times as much does it hold?', label: 'Times as much', min: 1, max: 20, ans: 8, why: '2 × 2 × 2 = 8. Volumes grow by the cube of the scale.', slip: n => n === 2 ? 'It is twice as long, and twice as deep, and twice as tall.' : n === 4 ? 'That is the bottom layer. How many layers are there?' : n === 6 ? 'Multiply the three twos.' : 'Count the boxes in the bottom layer first.' },
]
const Beam = ({ a, b, c }: { a: [number, number]; b: [number, number]; c: string }) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return <M g="cyl" a={[0.04, 0.04, 1, 6]} c={c} glow={1.6} p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.5]} r={[0, 0, -Math.atan2(dx, dy)]} s={[1, Math.hypot(dx, dy), 1]} /> }
function Shadow({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [v, setV] = useState(2), [ray, setRay] = useState(false), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const S = SUNS[i], done = won > i, u = 0.5, X = i ? -3.6 : -4.8, tall = (i ? 8 : v) * u, px = i ? X + v * u : 2.9, tip = X + tall * 1.5
  const check = () => { setRay(true); if (v === S.ans) { sfx('good'); setWon(i + 1); setNote({ t: S.why, k: 'good' }); if (i === SUNS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: S.slip(v), k: 'bad' }) } }
  const shade = (x: number, len: number, w: number) => <M a={[len, 0.02, w]} c="#3a2f55" op={0.6} p={[x + len / 2, 0.06, 0.1]} cast={false} />
  const cells: V3[] = i === 2 ? Array.from({ length: 9 }, (_, n) => [(n % 3 - 1) * 2, 0.15, (Math.floor(n / 3) - 1) * 1.1]) : Array.from({ length: 8 }, (_, n) => [(n % 2 - 0.5) * 1.55, 0.8 + Math.floor(n / 4) * 1.5, (Math.floor(n / 2) % 2 - 0.5) * 1.55])
  return (
    <>
      <Scene theme={theme} at={i < 2 ? [-0.7, 3.6, 12] : [3.5, 6.4, 10]} look={[i < 2 ? -0.7 : 0, i < 2 ? 2.1 : 1.2, 0]} wide={i < 2 ? 13 : 11} burst={won} burstAt={[0, 2.5, 0.5]}>
        {i < 2 ? <>
          <Move p={[X, 0, 0]} s={[1, tall, 1]} k={7}><M g="rbox" a={[0.9, 1, 0.9, 1, 0.02]} c="#b9a6d8" p={[0, 0.5, 0]} o={0.03} /></Move><Move p={[X, tall, 0]} k={7}><M g="cone" a={[0.7, 0.5, 4]} c="#d6476a" p={[0, 0, 0]} r={[0, Math.PI / 4, 0]} s={[1, 0.3, 1]} /></Move>
          {shade(X, 6, 0.9)}<Move p={[px, 0, 0]} k={7}><M g="cyl" a={[0.1, 0.12, 1, 10]} c="#ffcf4a" p={[0, 0.5, 0.5]} o={0.03} />{shade(0, 1.5, 0.3)}<group position={[0.1, 0, -1]} scale={0.7} rotation={[0, 0.3, 0]}><Hero /></group></Move>
          <Sign text={i || done ? '8' : '?'} w={1} h={0.8} max={0.75} font="display" position={[X - 0.9, tall / 2 + 0.2, 0.6]} /><Sign text="12" w={1} h={0.7} max={0.62} font="display" c="#cfe8ff" position={[X + 2.4, 0.35, 1.3]} />{!i && <Sign text="3" w={0.8} h={0.7} max={0.62} font="display" c="#cfe8ff" position={[px + 0.8, 0.35, 1.3]} />}
          {ray && <><Beam a={[X, tall]} b={[tip, 0.06]} c={done ? '#fff3a0' : '#ff8a6a'} /><Beam a={[px, 1]} b={[px + 1.5, 0.06]} c="#fff3a0" /></>}
        </> : <>
          {cells.map((p, n) => <Move key={i + '-' + n} p={p} s={n === 0 || done ? 1 : 0.001} from={[p[0], p[1] + 2, p[2]]} k={5}>{i === 2 ? <><M g="rbox" a={[1.92, 0.3, 1.02, 1, 0.05]} c={n % 2 ? '#7cc07a' : '#5fa866'} o={0.03} />{[-0.6, 0, 0.6].map(x => <M key={x} g="ball" a={[0.14, 10, 8]} c={INK[n % 5]} p={[x, 0.28, 0]} />)}</> : <M g="rbox" a={[1.48, 1.44, 1.48, 1, 0.06]} c={INK[n % 5]} o={0.04} />}</Move>)}
          {i === 2 ? [[0, -1.75, 6.2, 0.07], [0, 1.75, 6.2, 0.07], [-3.1, 0, 0.07, 3.5], [3.1, 0, 0.07, 3.5]].map(([x, z, w, d]) => <M key={x + ',' + z} a={[w, 0.06, d]} c={theme.accent} glow={1.4} p={[x, 0.08, z]} />)
            : [-1.6, 1.6].flatMap(a => [-1.6, 1.6].map(b => [a, b])).flatMap(([a, b]) => [<M key={'v' + a + b} a={[0.06, 3.1, 0.06]} c={theme.accent} glow={1.4} p={[a, 1.6, b]} />, ...(a < 0 ? [0.05, 3.15].map(y => <M key={'x' + y + b} a={[3.2, 0.06, 0.06]} c={theme.accent} glow={1.4} p={[0, y, b]} />) : [0.05, 3.15].map(y => <M key={'z' + y + b} a={[0.06, 0.06, 3.2]} c={theme.accent} glow={1.4} p={[b, y, 0]} />))])}
          <group position={[-4.4, 0, 1]} rotation={[0, 0.9, 0]}><Hero /></group></>}
      </Scene>
      <p className="claim"><small>Puzzle {i + 1} of 4</small>{S.t}</p>
      <Dial id="shadow" label={S.label} value={v} min={S.min} max={S.max} disabled={done} onChange={n => { setV(n); setRay(false); setNote(null) }} />
      {!done && <button className="btn" onClick={check}>{i < 2 ? 'Bring out the sun' : 'Fill it up'}</button>}
      <Say note={note} /><Help k="shadow" at={i} off={done} /><Tally have={won} of={4} what="puzzles solved" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setV(i ? 1 : 2); setRay(false); setNote(null) }}>Next puzzle</button>}
    </>
  )
}

export const math5: Module = {
  id: 'math', hall: 'math5', section: 'Math', shrine: 'The Compass Garden', topic: 'circles, scale and counting',
  guide: { name: 'Juniper', coat: 'blue' }, greeting: 'Someone planted this garden with a rope, a post and a great deal of patience. Mind the owl. It counts everything.',
  boss: { id: 'owl', name: 'The Owl of Endless Ways', taunt: 'Who, who, who shall go first? There are three thousand ways. I will list them all.' },
  relic: { name: 'Pip the kitten', gives: 'A flame point kitten whom the owl had filed under P. He will follow you around the island.', how: 'He runs in very good circles.', kitten: 'flame' },
  theme: { top: '#1d5a7a', low: '#ffe0a8', ground: '#8fa86a', rim: '#5f7a52', accent: '#ffd86a', sun: '#fff0cc', air: 'petals' },
  format: 'Geometry and counting questions often come late in ACT Math. A quick sketch is usually worth the time.', pace: 67,
  steps: [
    { id: 'ways', name: 'The Counting Wall', hook: 'Three hats, four capes, one mirror. How many different cats could look back at you?', Play: Ways,
      rule: { title: 'Multiply the choices', body: 'One choice after another: multiply. If something cannot be used twice, each count is one smaller than the last. If the order does not matter, divide out the repeats.', example: '4 kittens in a line: 4 × 3 × 2 × 1 = 24. Pairs from 5 cats: 5 × 4 ÷ 2 = 10.', trap: 'Adding the choices. And counting A with B and B with A as two pairs.' } },
    { id: 'leash', name: 'The Leash Circle', hook: 'A post, a leash and a restless cat. What shape does it wear into the grass?', Play: Leash,
      rule: { title: '(x − h)² + (y − k)² = r²', body: 'The center is (h, k), with the signs flipped from what you see in the brackets. The number on the right is the radius squared.', example: '(x + 3)² + (y − 2)² = 4 has its center at (−3, 2) and a radius of 2.', trap: 'Reading 4 as the radius. And if the equation is unfolded, add to both sides when you complete each square.' } },
    { id: 'shadow', name: 'Long Shadows', hook: 'You cannot climb the tower. Can you measure it with a stick?', Play: Shadow,
      rule: { title: 'Same shape, one scale', body: 'In similar shapes, every length is multiplied by the same number. Areas are multiplied by its square, and volumes by its cube.', example: 'Scale 3: lengths × 3, areas × 9, volumes × 27.', trap: 'Adding instead of multiplying. A shadow 9 longer does not mean a tower 9 taller.' } },
  ],
  questions: [
    { id: 'me1', skill: 'Circles', stem: 'What are the center and radius of the circle (x + 4)² + (y − 1)² = 36?', choices: ['(−4, 1) and 6', '(4, −1) and 6', '(−4, 1) and 36', '(4, −1) and 18'], answer: 0, why: ['The signs flip, and √36 = 6.', 'The signs in the brackets are the opposite of the center.', '36 is the radius squared.', 'The signs are not flipped, and 36 needs a square root, not a half.'] },
    { id: 'me2', skill: 'Counting', stem: 'A menu has 4 soups, 5 mains and 3 desserts. How many different meals have one of each?', choices: ['12', '23', '60', '120'], answer: 2, why: ['This adds the choices.', 'This multiplies two of them and adds the third.', 'Multiply the choices: 4 × 5 × 3 = 60.', 'This counts each meal twice.'] },
    { id: 'me3', skill: 'Similar figures', stem: 'A person 6 feet tall casts a shadow of 4 feet. At the same time a tree casts a shadow of 18 feet. How tall is the tree, in feet?', choices: ['12', '16', '20', '27'], answer: 3, why: ['This turns the ratio upside down.', 'This subtracts 2, but shadows grow by multiplying.', 'This adds 2, but shadows grow by multiplying.', 'Height is 1.5 times the shadow: 18 × 1.5 = 27.'] },
    { id: 'me4', skill: 'Coordinates', stem: 'What is the midpoint of the segment from (−2, 5) to (6, 1)?', choices: ['(4, 6)', '(2, 3)', '(4, −2)', '(8, −4)'], answer: 1, why: ['This adds the coordinates but does not halve them.', '(−2 + 6)/2 = 2 and (5 + 1)/2 = 3.', 'This halves the differences.', 'These are the differences, not the averages.'] },
    { id: 'me5', skill: 'Scale', stem: 'The radius of a circle is doubled. By what number is its area multiplied?', choices: ['2', '2π', '4', '8'], answer: 2, why: ['That is what happens to the circumference.', 'π is in both areas, so it does not change the ratio.', 'Area uses the radius squared, and 2² = 4.', 'That would be the volume of a sphere.'] },
    { id: 'me6', skill: 'Counting', stem: 'Six teams each play every other team exactly once. How many games are played?', choices: ['15', '30', '36', '12'], answer: 0, why: ['6 × 5 = 30 counts each game twice, so 30 ÷ 2 = 15.', 'This counts every game twice.', 'A team does not play itself, and each game counts once.', 'This gives each team only two opponents, counted double.'] },
    { id: 'me7', skill: 'Circles', stem: 'A circle has a radius of 9. How long is the arc cut off by a central angle of 80°?', choices: ['2π', '4π', '8π', '18π'], answer: 1, why: ['This uses πr for the whole circle, not 2πr.', '80/360 = 2/9, and 2/9 of 18π is 4π.', 'This uses the diameter where the radius belongs.', 'This is the whole circumference.'] },
  ],
}
