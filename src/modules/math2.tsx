import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: the mean is a balance point ---------- */
const SAWS = [
  { w: [2, 8], f: 6, q: 'Place one more basket so that the beam balances on 6.', a: 8, why: 'Average of 2, 8 and 8 is 6. The distances match: 4 below, then 2 + 2 above.', n: 1 },
  { w: [5, 5, 7], f: 5, q: 'The average must be 5. Where does the last basket go?', a: 3, why: 'One basket sits 2 above the average, so the last must sit 2 below.', n: 1 },
  { w: [1, 4, 6, 6], f: 5, q: 'Four scores are in. What must the fifth be for an average of 5?', a: 8, why: 'Five scores averaging 5 must add up to 25. You have 17, so you need 8.', n: 1 },
  { w: [3, 9], f: 4, q: 'Now you hold two baskets tied together. Where must both go to pull the average down to 4?', a: 2, why: 'Four baskets at 4 make 16. You have 12, so the pair makes 4: 2 each.', n: 2 },
]
function Seesaw({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [x, setX] = useState(5), [won, setWon] = useState(0)
  const S = SAWS[i], all = [...S.w, ...Array(S.n).fill(x)] as number[], mean = all.reduce((a, b) => a + b, 0) / all.length, torque = all.reduce((s, v) => s + v - S.f, 0), done = won > i, U = 0.92, X = (v: number) => (v - S.f) * U
  useEffect(() => { if (x === S.a && !done) { const t = setTimeout(() => { setWon(i + 1); sfx('good'); if (i === SAWS.length - 1 && !solved) solve() }, 700); return () => clearTimeout(t) } }, [x, S.a, done, i, solved, solve])
  const tilt = Math.max(-0.2, Math.min(0.2, -torque * 0.035))
  const stack: Record<number, number> = {}
  return (
    <>
      <Scene theme={theme} at={[0, 4.6, 13]} look={[0, 2.3, 0]} wide={13} burst={won} burstAt={[0, 3.6, 0]}>
        <group position={[(S.f - 5) * U, 0, 0]}>
          <M g="cone" a={[0.9, 1.6, 4]} c={done ? theme.accent : '#7a6a9a'} p={[0, 0.8, 0]} o={0.05} /><Sign text={String(S.f)} w={1} h={0.8} max={0.7} font="display" position={[0, 0.6, 0.85]} />
          <Move p={[0, 1.75, 0]} r={[0, 0, tilt]} k={3}>
            <group><M g="rbox" a={[10.2 * U, 0.24, 1.1, 2, 0.08]} c="#a9744a" p={[(5 - S.f) * U, 0, 0]} o={0.04} />
              {Array.from({ length: 11 }, (_, v) => <Sign key={v} text={String(v)} w={0.7} h={0.5} max={0.42} position={[X(v), -0.02, 0.72]} />)}
              {all.map((v, j) => { const mine = j >= S.w.length, h = (stack[v] = (stack[v] ?? 0) + 1) - 1; return <Move key={i + '-' + j} p={[X(v), 0.5 + h * 0.72, 0]} k={9}><M g="cyl" a={[0.4, 0.3, 0.6, 12]} c={mine ? theme.accent : '#d7b98a'} o={0.035} /><M g="ball" a={[0.3, 12, 10]} c="#9fe0ff" p={[0, 0.28, 0]} s={[1, 0.6, 1]} /></Move> })}</group>
          </Move>
        </group>
        <group position={[-4.6, 0, 2.2]} rotation={[0, 0.8, 0]}><Hero /></group>
      </Scene>
      <p>Every basket weighs the same. The fulcrum is the average.</p><p className="claim"><small>Beam {i + 1} of 4</small>{S.q}</p>
      <Dial id="saw" label={S.n > 1 ? 'Slide both baskets to' : 'Slide the basket to'} value={x} min={0} max={10} disabled={done} onChange={setX} />
      <p className="formula">({all.join(' + ')}) ÷ {all.length} = <b>{Number.isInteger(mean) ? mean : mean.toFixed(1)}</b></p>
      <Say note={done ? { t: S.why, k: 'good' } : { t: x === S.a ? 'It settles…' : torque > 0 ? 'It tips toward the high numbers.' : 'It tips toward the low numbers.', k: 'hint' }} /><Help k="seesaw" at={i} off={done} /><Tally have={won} of={4} what="beams balanced" />
      {done && i < SAWS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setX(5) }}>Next beam</button>}
    </>
  )
}

/* ---------- Chamber 2: percent gates multiply ---------- */
const GATES = [
  { start: 40, goal: 60, slots: 1, g: [25, 50, 20], q: 'Turn 40 fish into 60.', why: 'Up 50% means × 1.5, and 40 × 1.5 = 60.' },
  { start: 100, goal: 100, slots: 2, g: [25, -25, -20, 20], q: 'Pass through two gates and come out with 100 again.', why: 'Up 25% then down 20%: 1.25 × 0.80 = 1. The same percent up and down does not cancel, because the second one works on a bigger pile.' },
  { start: 80, goal: 90, slots: 2, g: [50, -25, 25, -37.5], q: 'Turn 80 into 90. There is no 12.5% gate.', why: '1.5 × 0.75 = 1.125, so 80 becomes 90. Adding 50 and −25 would have told you 100.' },
]
const mult = (p: number) => 1 + p / 100, sign = (p: number) => (p > 0 ? '+' : '−') + Math.abs(p) + '%'
function Gates({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [set, setSet] = useState<number[]>([]), [run, setRun] = useState(0), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const cart = useRef<THREE.Group>(null!), t = useRef(-1), G = GATES[i], done = won > i, vals = set.reduce<number[]>((v, p) => [...v, v[v.length - 1] * mult(p)], [G.start]), end = vals[vals.length - 1]
  const [seen, setSeen] = useState(0)
  const finish = () => {
    if (Math.abs(end - G.goal) < 0.01) { sfx('good'); if (!done) setWon(i + 1); setNote({ t: G.why, k: 'good' }); if (i === 2 && !solved) solve() }
    else { sfx('bad'); setNote({ t: `You arrive with ${+end.toFixed(2)}, not ${G.goal}. ${G.slots === 2 && set[0] === -set[1] ? 'The second gate worked on a different amount from the first.' : 'Work out each gate as a multiplier.'}`, k: 'bad' }); setTimeout(() => { setSeen(0); t.current = -1 }, 1500) }
  }
  const cb = useRef(finish); cb.current = finish
  useEffect(() => { if (run) { t.current = 0; setSeen(0) } }, [run])
  const gx = (j: number) => G.slots === 1 ? 0 : -1.8 + j * 3.6
  const Mover = () => { useFrame((_, dt) => { if (t.current < 0) { cart.current.position.x = done ? 4.6 : -4.6; return } if (t.current >= 1) return; t.current = Math.min(1, t.current + Math.min(dt, 0.05) * 0.42); const x = -4.6 + t.current * 9.2; cart.current.position.x = x; const s = set.filter((_, j) => x > gx(j)).length; if (s !== seen) { setSeen(s); sfx('place') } if (t.current >= 1) cb.current() }); return null }
  const now = vals[Math.min(done ? 9 : seen, vals.length - 1)]
  const add = (p: number) => { setNote(null); sfx('tap'); setSeen(0); t.current = -1; setSet(set.includes(p) ? set.filter(q => q !== p) : set.length < G.slots ? [...set, p] : [...set.slice(1), p]) }
  return (
    <>
      <Scene theme={theme} at={[0, 4.6, 12]} look={[0, 2, 0]} wide={12.4} burst={won} burstAt={[4.2, 2.6, 0]}>
        <Mover /><M g="rbox" a={[11.4, 0.16, 2, 2, 0.06]} c="#e8cf95" p={[0, 0.1, 0]} />
        {Array.from({ length: G.slots }, (_, j) => <group key={j} position={[gx(j), 0, 0]}>{[-1, 1].map(z => <M key={z} g="cyl" a={[0.22, 0.3, 3.4, 9]} c={set[j] === undefined ? '#6d6592' : set[j] > 0 ? '#5fb56a' : '#d0605a'} p={[0, 1.7, z * 1.2]} o={0.04} />)}<M g="torus" a={[1.2, 0.2, 8, 24, Math.PI]} c={set[j] === undefined ? '#6d6592' : set[j] > 0 ? '#5fb56a' : '#d0605a'} p={[0, 3.4, 0]} r={[0, Math.PI / 2, 0]} o={0.04} /><Sign text={set[j] === undefined ? '?' : sign(set[j])} w={2.2} h={0.9} max={0.8} font="display" position={[0, 5.1, 0]} /></group>)}
        <group ref={cart} position={[-4.6, 0, 0]}><group scale={0.55 + now / 130}><M g="cyl" a={[0.8, 0.6, 0.8, 16]} c="#b0793f" p={[0, 0.6, 0]} o={0.04} /><M g="ball" a={[0.72, 16, 12]} c="#9fe0ff" p={[0, 1, 0]} s={[1, 0.6, 1]} o={0.03} /></group><Sign text={String(+now.toFixed(1))} w={2} h={0.9} max={0.8} font="display" position={[0, 2.9, 0]} /></group>
        <group position={[-3.4, 0, 2.6]} rotation={[0, 1.2, 0]}><Hero /></group><Sign text={`goal ${G.goal}`} w={2.4} h={0.7} max={0.6} position={[4.6, 0.5, 1.7]} />
      </Scene>
      <p className="claim"><small>Road {i + 1} of 3</small>{G.q}</p>
      <div className="chips">{G.g.map(p => <button key={p} className={'chip' + (set.includes(p) ? ' on' : '')} aria-pressed={set.includes(p)} disabled={done} onClick={() => add(p)}>{sign(p)}</button>)}</div>
      <p className="formula">{G.start}{set.map((p, j) => <span key={j} style={{ margin: 0 }}>&nbsp;× <b>{+mult(p).toFixed(3)}</b></span>)}{set.length < G.slots && ' × ?'}</p>
      <button className="btn" disabled={set.length < G.slots || done} onClick={() => { setNote(null); setRun(r => r + 1) }}>Send the basket</button>
      <Say note={note} /><Help k="gates" at={i} off={done} /><Tally have={won} of={3} what="roads crossed" />
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setSet([]); setNote(null); t.current = -1; setSeen(0) }}>Next road</button>}
    </>
  )
}

/* ---------- Chamber 3: build the jar, then test your luck ---------- */
const JARS = [
  { q: 'The jar holds 4 blue marbles. Add red ones until the chance of blue is 1/3.', lock: { b: 4 }, ok: (r: number, b: number) => b / (r + b) === 1 / 3, why: '4 blue out of 12 in all. The 3 in “1/3” counts every marble, not only the red ones.', no: 'The bottom of the fraction is all the marbles: red and blue together.' },
  { q: 'Now set both colors so the chance of NOT drawing red is 3/5, using exactly 10 marbles.', lock: {}, ok: (r: number, b: number) => r + b === 10 && b === 6, why: 'Not red is 6 out of 10, so red is 4 out of 10. The two chances always add up to 1.', no: 'Not red means blue here. What is 3/5 of 10?' },
  { q: 'Draw two marbles and keep the first. With 5 marbles in all, make the chance that both are red 3/10.', lock: {}, two: true, ok: (r: number, b: number) => r + b === 5 && r === 3, why: '3/5 × 2/4 = 6/20 = 3/10. After the first red leaves, there are fewer reds and fewer marbles.', no: 'First draw: red over 5. Second draw: one fewer red, over 4. Multiply them.' },
]
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a
const fr = (a: number, b: number) => { const g = gcd(a, b) || 1; return a === 0 ? '0' : a === b ? '1' : `${a / g}/${b / g}` }
function Marbles({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [r, setR] = useState(2), [b, setB] = useState(4), [won, setWon] = useState(0), [draws, setDraws] = useState<boolean[]>([]), [note, setNote] = useState<Note>(null)
  const J = JARS[i], n = r + b, done = won > i, balls = [...Array(r).fill('#ff6b5e'), ...Array(b).fill('#4fa8ff')] as string[]
  const test = () => {
    const ok = J.ok(r, b); sfx(ok ? 'good' : 'bad')
    setDraws(Array.from({ length: 30 }, () => J.two ? Math.random() < (r / n) * ((r - 1) / (n - 1)) : i === 0 ? Math.random() < b / n : Math.random() < b / n))
    setNote(ok ? { t: J.why, k: 'good' } : { t: J.no, k: 'bad' }); if (ok && !done) { setWon(i + 1); if (i === 2 && !solved) solve() }
  }
  const pos = (k: number): V3 => { const ring = [0, 1, 7, 12][Math.floor(k / 7) + 0] ?? 0, a = k * 2.4 + ring; const rad = k % 7 === 0 ? 0 : 0.62; return [Math.cos(a) * rad, 0.75 + Math.floor(k / 7) * 0.5 + (k % 7 ? 0 : 0.12), Math.sin(a) * rad] }
  const chg = (f: (n: number) => void) => (v: number) => { f(v); setDraws([]); setNote(null) }
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 11]} look={[0, 2.1, 0]} wide={12} burst={won} burstAt={[-1.6, 3, 0]}>
        <group position={[-1.8, 0, 0]}><M g="cyl" a={[1.5, 1.6, 0.4, 20]} c="#7a5a78" p={[0, 0.2, 0]} o={0.04} />{balls.map((c, k) => <Move key={k} from={[0, 6, 0]} p={pos(k)} k={4}><M g="ball" a={[0.29, 16, 12]} c={c} o={0.02} /></Move>)}<M g="cyl" a={[1.12, 1.12, 2.6, 24, 1, 1] as number[]} c="#e6fbff" op={0.22} two p={[0, 1.7, 0]} /><M g="torus" a={[1.12, 0.09, 8, 30]} c="#e6fbff" glow={1.1} p={[0, 3, 0]} r={[Math.PI / 2, 0, 0]} /></group>
        {draws.map((d, k) => <Move key={k + '' + draws.length + d} from={[-1.8, 3, 0]} p={[1.1 + (k % 6) * 0.62, 3.9 - Math.floor(k / 6) * 0.62, 0]} k={2 + k * 0.05}><M g="ball" a={[0.24, 12, 10]} c={d ? '#ffd257' : '#6d6592'} glow={d ? 1.5 : undefined} /></Move>)}
        {draws.length > 0 && <Sign text={`${draws.filter(Boolean).length} hits in 30 tries`} w={4} h={0.6} max={0.5} position={[2.65, 0.75, 0.2]} />}
        <group position={[-4.3, 0, 1.2]} rotation={[0, 0.9, 0]}><Hero /></group><Sitter coat="blue" position={[4.6, 0, -1.6]} rotation={[0, -0.7, 0]} />
      </Scene>
      <p className="claim"><small>Jar {i + 1} of 3</small>{J.q}</p>
      <Dial id="red" label="Red marbles" value={r} min={1} max={12} disabled={done} onChange={chg(setR)} /><Dial id="blue" label="Blue marbles" value={b} min={1} max={9} disabled={done || i === 0} onChange={chg(setB)} />
      <p className="formula">{J.two ? <>both red = {r}/{n} × {r - 1}/{n - 1} = <b>{fr(r * (r - 1), n * (n - 1))}</b></> : <>{i ? 'not red' : 'blue'} = {b}/{n}{gcd(b, n) > 1 && <> = <b>{fr(b, n)}</b></>}</>}</p>
      <button className="btn" onClick={test}>{done ? 'Draw 30 more' : 'Draw 30 times'}</button><Say note={note} /><Help k="marbles" at={i} off={done} /><Tally have={won} of={3} what="jars set" />
      {done && <p className="small">Real draws wobble around the true chance. They get closer the more you draw.</p>}
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setR(5); setB(5); setDraws([]); setNote(null) }}>Next jar</button>}
    </>
  )
}
export const math2: Module = {
  id: 'math', hall: 'math2', section: 'Math', shrine: 'The Counting Vault', topic: 'averages, percents and chance',
  guide: { name: 'Juniper', coat: 'blue' }, greeting: 'The vault does not care how fast you calculate. It cares whether you can feel when something is fair.',
  boss: { id: 'dice', name: 'The Loaded Die', taunt: 'Up twenty percent, down twenty percent, and we are even. Would I lie to you?' },
  relic: { name: 'Mochi the kitten', gives: 'A blue point kitten who was locked in the vault. She will follow you around the island.', how: 'She has counted all your moonfish.', kitten: 'blue' },
  theme: { top: '#20407e', low: '#ffc9a0', ground: '#c99a6a', rim: '#8a6350', accent: '#ffe07a', sun: '#ffe9d0', air: 'sparkle' },
  format: 'Averages, percents and probability are some of the most dependable points in ACT Math.', pace: 67,
  steps: [
    { id: 'seesaw', name: 'The Fair Beam', hook: 'An average is one number. Why does it feel like balance?', Play: Seesaw,
      rule: { title: 'Total = average × count', body: 'The average is the balance point. To find a missing value, multiply the average you want by how many values there will be, then subtract what you have.', example: 'For an average of 85 over 4 tests you need 340 points. With 250 so far, the last must be 90.', trap: 'Averaging two averages. It works only when both groups are the same size.' } },
    { id: 'gates', name: 'Percent Gates', hook: 'Up 25%, then down 25%. Are you back where you started?', Play: Gates,
      rule: { title: 'Percents multiply', body: 'Up 25% means × 1.25. Down 20% means × 0.80. For changes in a row, multiply. Never add the percents.', example: '$60 with 30% off, then 10% off: 60 × 0.7 × 0.9 = $37.80.', trap: 'Working backward by subtracting. If $90 is the price after 25% off, divide: 90 ÷ 0.75 = $120.' } },
    { id: 'marbles', name: 'The Marble Jar', hook: 'If you could build your own luck, how many marbles would it take?', Play: Marbles,
      rule: { title: 'Wanted over total', body: 'Probability = outcomes you want ÷ all outcomes. “Not” means 1 minus the chance. “And” means multiply.', example: 'Without putting it back, the second fraction loses one from the bottom, and maybe one from the top.', trap: 'Comparing part to part. 4 blue and 8 red gives 4/12, not 4/8.' } },
  ],
  questions: [
    { id: 'mb1', skill: 'Averages', stem: 'Tara’s average on 4 quizzes is 82. What must she score on the fifth quiz to raise her average to 85?', choices: ['85', '88', '97', '100'], answer: 2, why: ['An 85 would pull the average up only a little, to 82.6.', 'This adds 3 for one quiz. She must make up 3 points on all five.', '85 × 5 = 425. She has 82 × 4 = 328. 425 − 328 = 97.', 'That would give an average of 85.6.'] },
    { id: 'mb2', skill: 'Percent change', stem: 'A jacket’s price rose by 20% and then fell by 20%. Compared with the original price, the final price is:', choices: ['4% lower', 'the same', '4% higher', '20% lower'], answer: 0, why: ['1.2 × 0.8 = 0.96, which is 4% lower.', 'The 20% drop is taken from a bigger price.', '0.96 is below 1, not above it.', 'This forgets the first change.'] },
    { id: 'mb3', skill: 'Probability', stem: 'A drawer holds 5 black, 3 gray and 4 white socks. If one sock is drawn at random, what is the probability that it is NOT white?', choices: ['1/3', '1/2', '2/3', '3/4'], answer: 2, why: ['This is the chance that it is white.', 'This does not match 8 of 12.', '8 of the 12 socks are not white: 8/12 = 2/3.', 'There are 4 white of 12, not 3 of 12.'] },
    { id: 'mb4', skill: 'Percent change', stem: 'After a 25% discount, a lamp costs $54. What was its original price?', choices: ['$40.50', '$67.50', '$72.00', '$79.00'], answer: 2, why: ['This takes another 25% off.', 'This adds 25% of the sale price, which is the wrong base.', '54 ÷ 0.75 = 72. Check: 72 × 0.75 = 54.', 'This adds 25 as if it were dollars.'] },
    { id: 'mb5', skill: 'Ratios', stem: 'A paint mix uses blue and yellow in the ratio 3:5. How many liters of blue are in 40 liters of the mix?', choices: ['8', '15', '24', '25'], answer: 1, why: ['This is the number of ratio parts, not liters of blue.', '3 + 5 = 8 parts, 40 ÷ 8 = 5 liters each, and 3 × 5 = 15.', 'This takes 3/5 of 40, but 3/5 compares blue to yellow, not to the total.', 'This is the yellow.'] },
    { id: 'mb6', skill: 'Probability', stem: 'A bag holds 4 red and 6 green tiles. Two are drawn without replacement. What is the probability that both are red?', choices: ['2/15', '4/25', '1/5', '2/5'], answer: 0, why: ['4/10 × 3/9 = 12/90 = 2/15.', 'This is 4/10 × 4/10, as if the first tile were put back.', 'Multiply the two chances. Do not halve the first.', 'This is the chance for the first draw only.'] },
    { id: 'mb7', skill: 'Averages', stem: 'The median of 3, 9, 4, x and 12 is 7. What is x?', choices: ['4', '7', '8', '9'], answer: 1, why: ['Then the middle would be 4.', 'In order: 3, 4, 7, 9, 12. The middle is 7.', 'Then the middle would be 8.', 'Then the middle would be 9.'] },
  ],
}
