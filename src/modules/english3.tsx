import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: a balloon weighed down by spare words ---------- */
// ~ marks a spare word or phrase (ballast). Words marked = say the same thing: any one of them may stay. Everything else carries meaning.
const FLIGHTS = [
  { s: 'The =small =little =tiny ~in-size kitten slept', why: 'One word for small is enough, and it already means “in size.”' },
  { s: 'We ~first began ~to-start the climb at =six-in-the-morning =6-a.m.', why: 'You cannot begin second, and one way of giving the time is enough.' },
  { s: 'The =annual fair =held-every-year returns ~back ~again this June', why: '“Annual” means every year, and “returns” means comes back.' },
]
const words = (s: string) => s.split(' ').map(w => ({ t: w.replace(/^[~=]/, '').replace(/-/g, ' '), spare: w[0] === '~', twin: w[0] === '=' }))
function Balloon({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [off, setOff] = useState<number[]>([]), [won, setWon] = useState(0), [rip, setRip] = useState(0), [note, setNote] = useState<Note>(null)
  const F = FLIGHTS[i], W = words(F.s), twins = W.filter(w => w.twin).length, spare = W.filter(w => w.spare).length + Math.max(0, twins - 1), k = off.length / spare, done = won > i
  const toss = (j: number) => {
    if (off.includes(j) || done) return
    const lastTwin = W[j].twin && W.filter((w, n) => w.twin && !off.includes(n)).length === 1
    if (lastTwin) { sfx('bad'); setNote({ t: `You already threw off the other words that say this. Keep “${W[j].t}” and look for a different repeat.`, k: 'bad' }); return }
    if (!W[j].spare && !W[j].twin) { sfx('bad'); setRip(r => r + 1); setNote({ t: `The silk tears. Without “${W[j].t}” the reader loses something. You patch it and tie the word back on.`, k: 'bad' }); return }
    const o = [...off, j]; setOff(o); sfx('jump')
    if (o.length === spare) { setWon(i + 1); sfx('good'); setNote({ t: F.why, k: 'good' }); if (i === FLIGHTS.length - 1 && !solved) solve() } else setNote({ t: `“${W[j].t}” goes over the side, and nothing is lost.`, k: 'good' })
  }
  const bags = Array.from({ length: spare }, (_, j) => ({ j }))
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 13]} look={[0, 3.2, 0]} wide={10} burst={won} burstAt={[0, 5, 0]}>
        {[2, 4, 6].map((y, j) => <Bob key={y} h={0.1} position={[(j % 2 ? 1 : -1) * 3.6, y, -1.5]}>{[0, 0.8, -0.7].map(x => <M key={x} g="ball" a={[0.6 - Math.abs(x) * 0.25, 12, 10]} c="#ffffff" p={[x, 0, 0]} s={[1.2, 0.7, 0.8]} />)}</Bob>)}
        <Move p={[0, 0.7 + k * 3, 0]} k={1.8}><Bob h={0.1}>
          <M g="ball" a={[1.35, 24, 18]} c={rip % 2 ? '#e0647d' : '#e8536f'} p={[0, 2.9, 0]} s={[1, 1.12, 1]} o={0.045} />{[0, 1, 2].map(n => <M key={n} g="torus" a={[1.37, 0.07, 6, 40]} c="#fff1d0" p={[0, 2.9, 0]} r={[0, n * 1.05, 0]} s={[1, 1.12, 1]} />)}
          {[-1, 1].map(x => <M key={x} g="cyl" a={[0.025, 0.025, 1.3, 5]} c="#5a4030" p={[x * 0.55, 1.1, 0]} r={[0, 0, -x * 0.2]} />)}
          <M g="cyl" a={[0.62, 0.5, 0.7, 14]} c="#b0793f" p={[0, 0.3, 0]} o={0.035} /><group position={[0, 0.02, 0]} scale={0.66}><Hero /></group>
          {bags.map((b, n) => { const a = (n / bags.length) * Math.PI * 1.2 - 0.3; const gone = b.j < off.length; return <Move key={i + '-' + b.j} p={gone ? [Math.cos(a) * 3, -7, 1] : [Math.cos(a) * 1, -0.1 - (n % 2) * 0.25, Math.sin(a) * 0.8]} k={gone ? 1.6 : 6}><M g="ball" a={[0.26, 12, 10]} c="#8c7a5c" s={[1, 1.25, 1]} o={0.025} /><M g="cone" a={[0.14, 0.2, 8]} c="#c8553d" p={[0, 0.36, 0]} /></Move> })}
        </Bob></Move>
      </Scene>
      <p>This balloon sinks under words that repeat what others already say. Throw off every spare word, and keep the ones that matter.</p>
      <div className="line">{W.map((w, j) => <button key={i + '' + j} className={'word bag' + (off.includes(j) ? ' off' : '')} disabled={done} onClick={() => toss(j)}>{w.t}</button>)}</div>
      <Say note={note ?? { t: 'Which words say the same thing twice?', k: 'hint' }} /><Help k="balloon" at={i} off={done} /><Tally have={won} of={3} what="balloons aloft" />
      {done && i < FLIGHTS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setOff([]); setNote(null) }}>Next balloon</button>}
    </>
  )
}

/* ---------- Chamber 2: transitions are railway track ---------- */
const TRACKS = [{ n: 'Straight on', d: 'the second adds to the first or gives an example of it' }, { n: 'Turn back', d: 'the second goes against the first' }, { n: 'Downhill', d: 'the first causes the second' }]
const RIDES = [
  { a: 'The tower had stood for six centuries.', b: 'It fell in a single afternoon.', t: 1, o: ['Therefore,', 'Yet', 'Likewise,'], w: 1, why: 'Six centuries against one afternoon: the ideas pull apart, so “yet.”' },
  { a: 'Rain fell for nine days.', b: 'The river rose over its banks.', t: 2, o: ['Consequently,', 'Nevertheless,', 'For example,'], w: 0, why: 'The rain made the river rise, so “consequently.”' },
  { a: 'Otters use tools.', b: 'They crack shells open with flat stones.', t: 0, o: ['However,', 'As a result,', 'For instance,'], w: 2, why: 'The second sentence is an example of the first: “for instance.”' },
  { a: 'The bakery had no sign and no website.', b: 'The line stretched round the corner each morning.', t: 1, o: ['Similarly,', 'Even so,', 'Accordingly,'], w: 1, why: 'You would expect no customers. The surprise calls for “even so.”' },
  { a: 'Her first novel was rejected by thirty publishers.', b: 'It sold a million copies in its first year.', t: 1, o: ['Eventually published, however,', 'Thus,', 'In other words,'], w: 0, why: 'Another reversal. “Thus” would claim that rejection caused the sales.' },
]
function Cart({ t, go, ok, end }: { t: number | null; go: number; ok: boolean; end: () => void }) {
  const ref = useRef<THREE.Group>(null!), k = useRef(-1), last = useRef(0), cb = useRef(end); cb.current = end
  useFrame((_, dt) => {
    if (go !== last.current) { last.current = go; k.current = 0 }
    const g = ref.current
    if (k.current < 0) { if (!ok) { g.position.set(-4.8, 1.15, 1); g.rotation.set(0, 0, 0) } return }
    g.rotation.set(0, 0, 0)
    k.current += Math.min(dt, 0.05) * 0.75; const p = Math.min(1, k.current)
    if (t === 0) g.position.set(-4.8 + p * 9.2, 1.15, 1)
    else if (t === 1) { const a = p * 2; if (a < 1) g.position.set(-4.8 + a * 6.4, 1.15, 1); else { const b = (a - 1) * Math.PI; g.position.set(1.6 + Math.sin(b) * 2, 1.15, -0.4 + Math.cos(b) * 1.4) ; g.rotation.y = b } }
    else { g.position.set(-4.8 + p * 9.2, 1.15 + 1.6 - p * 2.3, 1); g.rotation.z = -0.24 }
    if (k.current >= 1) { k.current = -1; cb.current() }
  })
  return <group ref={ref} position={[-4.8, 1.15, 1]}><M g="rbox" a={[1.4, 0.6, 1, 2, 0.1]} c="#c8553d" o={0.04} />{[-0.42, 0.42].map(x => [-0.5, 0.5].map(z => <M key={x + '' + z} g="cyl" a={[0.22, 0.22, 0.1, 14]} c="#3a3446" p={[x, -0.36, z]} r={[Math.PI / 2, 0, 0]} o={0.02} />))}<group position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.85}><Hero /></group></group>
}
function Rails({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [t, setT] = useState<number | null>(null), [go, setGo] = useState(0), [won, setWon] = useState(0), [busy, setBusy] = useState(false), [note, setNote] = useState<Note>(null)
  const R = RIDES[i], laid = t === R.t, done = won > i
  const lay = (k: number) => { setT(k); sfx('place'); setNote(k === R.t ? { t: 'The track fits the ideas. Now pick the word that names it.', k: 'good' } : { t: `Is it true that ${TRACKS[k].d}? Read both signs again.`, k: 'bad' }) }
  const word = (k: number) => { if (k === R.w) { setBusy(true); setGo(g => g + 1); setNote(null); sfx('dash') } else { sfx('bad'); setNote({ t: `“${R.o[k].replace(',', '')}” names a different kind of track.`, k: 'bad' }) } }
  const end = () => { setBusy(false); sfx('good'); setWon(i + 1); setNote({ t: R.why, k: 'good' }); if (i === RIDES.length - 1 && !solved) solve() }
  const tie = (x: number, y: number, z: number, r = 0, tilt = 0, k: string | number = x) => <group key={k} position={[x, y, z]} rotation={[0, r, tilt]}><M a={[0.28, 0.12, 1.5]} c="#7d5238" o={0.02} />{[-0.5, 0.5].map(s => <M key={s} a={[0.98, 0.1, 0.1]} c="#c9cede" p={[0, 0.1, s]} />)}</group>
  return (
    <>
      <Scene theme={theme} at={[0, 6, 12.5]} look={[0, 1.7, 0]} wide={13} burst={won} burstAt={[3.6, 2.6, 0]}>
        {t === null && [-4.8, -3.9].map(x => tie(x, 0.5, 1))}{t === 0 && Array.from({ length: 11 }, (_, j) => tie(-4.8 + j * 0.95, 0.5, 1))}
        {t === 1 && <>{Array.from({ length: 7 }, (_, j) => tie(-4.8 + j * 0.95, 0.5, 1))}{Array.from({ length: 6 }, (_, j) => { const b = (j + 0.5) / 6 * Math.PI; return tie(1.6 + Math.sin(b) * 2, 0.5, -0.4 + Math.cos(b) * 1.4, b, 0, 'c' + j) })}{Array.from({ length: 6 }, (_, j) => tie(0.8 - j * 0.95, 0.5, -1.8, 0, 0, 'b' + j))}</>}
        {t === 2 && Array.from({ length: 11 }, (_, j) => tie(-4.8 + j * 0.93, 2.1 - j * 0.232, 1, 0, -0.24))}
        <Cart key={i} t={t} go={go} ok={done} end={end} />
        {[[-3.6, '1'], [3.6, '2']].map(([x, l]) => <group key={l} position={[x as number, 0, -3.2]}><M g="cyl" a={[0.1, 0.12, 2.4, 7]} c="#7d5238" p={[0, 1.2, 0]} /><M g="rbox" a={[2, 1.2, 0.2, 2, 0.08]} c="#fdf1dc" p={[0, 2.7, 0]} o={0.04} /><Sign text={`Idea ${l}`} w={1.8} h={0.9} max={0.6} font="display" c="#3b2530" edge={false} position={[0, 2.7, 0.12]} /></group>)}
      </Scene>
      <p>Two ideas, and a cart to carry you between them. First lay the track that fits how the ideas relate.</p>
      <blockquote><small>Idea 1</small>{R.a}<small style={{ marginTop: 8 }}>Idea 2</small>{R.b}</blockquote>
      <div className="stack">{TRACKS.map((k, j) => <button key={k.n} className={'opt' + (t === j ? ' on' : '')} disabled={busy || done || laid} onClick={() => lay(j)}><b>{k.n}:</b> {k.d}</button>)}</div>
      {laid && !done && <div className="row">{R.o.map((o, j) => <button key={o} className="btn" disabled={busy} onClick={() => word(j)}>{o}</button>)}</div>}
      <Say note={note} /><Help k="rails" at={i} off={done || busy} /><Tally have={won} of={5} what="rides finished" />
      {done && i < RIDES.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setT(null); setNote(null) }}>Next ride</button>}
    </>
  )
}

/* ---------- Chamber 3: the description sticks to whatever comes next ---------- */
type Thing = 'cat' | 'sofa' | 'pie'
const Prop = ({ k, mud }: { k: Thing; mud: string | null }) => (
  <group>
    {k === 'cat' && <group scale={1.3}><Sitter coat="blue" /></group>}
    {k === 'sofa' && <><M g="rbox" a={[2.4, 0.7, 1.1, 3, 0.16]} c="#4f86c8" p={[0, 0.55, 0]} o={0.04} /><M g="rbox" a={[2.4, 1.2, 0.4, 3, 0.16]} c="#4378ba" p={[0, 1.1, -0.45]} o={0.04} />{[-1.2, 1.2].map(x => <M key={x} g="rbox" a={[0.36, 0.95, 1.2, 3, 0.14]} c="#3a6bab" p={[x, 0.7, 0]} o={0.04} />)}</>}
    {k === 'pie' && <><M g="cyl" a={[0.9, 0.7, 0.4, 24]} c="#d8dce6" p={[0, 0.7, 0]} o={0.03} /><M g="cyl" a={[0.88, 0.88, 0.2, 24]} c="#dba04f" p={[0, 0.98, 0]} o={0.03} />{[-0.4, 0, 0.4].map(x => <M key={x} a={[0.12, 0.06, 1.5]} c="#f0c77c" p={[x, 1.1, 0]} />)}<M g="cyl" a={[0.5, 0.5, 0.5, 10]} c="#8a5638" p={[0, 0.25, 0]} /></>}
    {mud && [[-0.5, 1.7, 0.5], [0.4, 1.2, 0.7], [0, 0.6, 0.75], [0.6, 1.9, 0.3], [-0.6, 0.9, 0.6], [0.1, 2.1, 0.3]].map((p, i) => <Move key={i} from={[p[0], 6 + i * 0.4, p[2]]} p={p as [number, number, number]} k={4}><M g="ball" a={[0.24 + (i % 3) * 0.06, 10, 8]} c={mud} s={[1.2, 0.8, 0.5]} glow={mud === '#ffd257' ? 1.6 : undefined} /></Move>)}
  </group>
)
const MUDS: { open: string; c: string; things: Thing[]; o: string[]; a: number; seen: string[] }[] = [
  { open: 'Covered in mud,', c: '#6b4630', things: ['sofa', 'cat'], o: ['the sofa was no place for the cat to sit.', 'the cat was not allowed on the sofa.'], a: 1, seen: ['By your order the sofa is now filthy. The cat is spotless and rather smug.', 'The mud lands on the cat, just as you meant.'] },
  { open: 'Hungry after the hunt,', c: '#ffd257', things: ['pie', 'cat'], o: ['the pie was gone in seconds.', 'the cat finished the pie in seconds.'], a: 1, seen: ['The pie went hunting, it seems, and came home starving.', 'The hunger belongs to the cat. The pie is relieved.'] },
  { open: 'Glowing in the dark,', c: '#ffd257', things: ['cat', 'sofa'], o: ['the cat stared at the painted sofa.', 'the painted sofa startled the cat.'], a: 1, seen: ['Now the cat glows. The writer meant the painted sofa.', 'The sofa glows. This time the furniture was the right answer.'] },
]
function Mud({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [p, setP] = useState<number | null>(null), [won, setWon] = useState(0)
  const Q = MUDS[i], done = won > i
  const go = (k: number) => { setP(k); if (k === Q.a) { sfx('good'); if (!done) setWon(i + 1); if (i === MUDS.length - 1 && !solved) setTimeout(solve, 1200) } else sfx('splash') }
  return (
    <>
      <Scene theme={theme} at={[0, 4, 11]} look={[0, 2.2, 0]} wide={9.5} burst={won} burstAt={[2, 2.6, 0.6]}>
        {Q.things.map((k, j) => <group key={i + k} position={[j ? 2.2 : -2.2, 0, 0]} rotation={[0, j ? -0.3 : 0.3, 0]}><Prop key={String(p)} k={k} mud={p === j ? Q.c : null} /></group>)}
        <Move p={[p === null ? 0 : p ? 2.2 : -2.2, 5.2, 0]} k={4}><Bob h={0.08}>{[0, 0.7, -0.7].map(x => <M key={x} g="ball" a={[0.6 - Math.abs(x) * 0.2, 14, 10]} c={Q.c} glow={Q.c === '#ffd257' ? 1.3 : undefined} p={[x, 0, 0]} s={[1, 0.7, 0.8]} />)}</Bob></Move>
      </Scene>
      <p>A description that opens a sentence falls on whatever comes right after the comma. {i === 2 ? 'This time the writer wants the sofa to glow.' : 'Finish the sentence so that it lands where the writer meant.'}</p>
      <p className="claim">{Q.open} …</p>
      <div className="stack">{Q.o.map((o, k) => <button key={o} className={'opt' + (p === k ? ' on' : '')} onClick={() => go(k)}>{o}</button>)}</div>
      <Say note={p === null ? { t: 'Try the silly one too. It is worth seeing.', k: 'hint' } : { t: Q.seen[p], k: p === Q.a ? 'good' : 'bad' }} /><Help k="mud" at={i} off={done} /><Tally have={won} of={3} what="descriptions placed" />
      {done && i < MUDS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setP(null) }}>Next cloud</button>}
    </>
  )
}

export const english3: Module = {
  id: 'english', hall: 'english3', section: 'English', shrine: 'Market of Few Words', topic: 'cutting, connecting and placing ideas',
  guide: { name: 'Sable', coat: 'seal' }, greeting: 'Here you pay for every word. The merchants who last are the ones who say it once, in the right place.',
  boss: { id: 'clutter', name: 'The Clutterbeast', taunt: 'I am large and big and huge in size, and also enormous as well.' },
  relic: { name: 'Biscuit the kitten', gives: 'A flame point kitten who was buried under all those words. He will follow you around the island.', how: 'He likes to run when you run.', kitten: 'flame' },
  theme: { top: '#2f8fd0', low: '#fff0c8', ground: '#e0a868', rim: '#a8744c', accent: '#ff8a5c', air: 'autumn' },
  format: 'Many ACT English questions have four grammatical choices. The shortest one that keeps the meaning often wins.', pace: 42,
  steps: [
    { id: 'balloon', name: 'The Heavy Balloon', hook: 'How many words can you throw overboard before the meaning tears?', Play: Balloon,
      rule: { title: 'Say it once', body: 'If two words give the same information, cut one. When every choice is grammatical, start by testing the shortest.', example: '“Annual…every year,” “returned back,” “past history” and “the reason is because” all repeat themselves.', trap: 'Cutting a word that adds something new. Shortest wins only when the meaning survives.' } },
    { id: 'rails', name: 'Rails of Reason', hook: 'However, therefore, for example: which way does each one send the reader?', Play: Rails,
      rule: { title: 'Name the turn first', body: 'Cover the transition and ask how the two ideas relate: more of the same, a reversal, or a result. Only then look at the choices.', example: 'Same way: moreover, likewise, for instance. Reversal: however, yet, even so. Result: thus, consequently.', trap: 'Two choices that mean the same thing. If both would fit, neither is the answer.' } },
    { id: 'mud', name: 'The Muddy Sofa', hook: 'Covered in mud, the sofa… wait, who is covered in mud?', Play: Mud,
      rule: { title: 'It lands on the next noun', body: 'An opening description must be followed at once by the person or thing it describes.', example: '“Walking home, I saw the moon.” Never “Walking home, the moon was bright.”', trap: 'Your mind repairs these for you as you read. Check the word after the comma every time.' } },
  ],
  questions: [
    { id: 'ec1', skill: 'Concision', stem: <>The committee reached <u>a final conclusion that ended the matter</u> on Friday.</>, choices: ['NO CHANGE', 'a conclusion', 'a final end and conclusion', 'a conclusion that was final in nature'], answer: 1, why: ['A conclusion is already final and already ends things.', 'One word carries it all.', 'Final, end and conclusion say it three times.', '“Final in nature” adds words but no meaning.'] },
    { id: 'ec2', skill: 'Transitions', stem: <>Most desert plants store water in their stems. <u>For example,</u> the creosote bush survives by needing almost none.</>, choices: ['NO CHANGE', 'Therefore,', 'By contrast,', 'Similarly,'], answer: 2, why: ['The bush is not an example of storing water.', 'Other plants’ habits do not cause this one.', 'Most store water; this one hardly needs it. That is a reversal.', 'The two strategies are different, not similar.'] },
    { id: 'ec3', skill: 'Placing descriptions', stem: <>Hoping to photograph the comet, <u>the camera was set up by Lena at dusk</u>.</>, choices: ['NO CHANGE', 'dusk was when Lena set up the camera', 'the camera, set up by Lena at dusk, was ready', 'Lena set up the camera at dusk'], answer: 3, why: ['The camera was not hoping for anything.', 'Dusk was not hoping either.', 'The camera still follows the comma.', 'Lena was the one hoping, so she comes right after the comma.'] },
    { id: 'ec4', skill: 'Adding or deleting', stem: <>A paragraph explains how glassblowers shape a vase. The writer is considering deleting this sentence: “Glass is also used in windows.” Should it be kept or deleted?</>, choices: ['Kept, because it gives another use of glass.', 'Kept, because it explains the shaping process.', 'Deleted, because it strays from how a vase is shaped.', 'Deleted, because it repeats an earlier point.'], answer: 2, why: ['Being true and related is not enough. It must serve the paragraph.', 'Windows say nothing about shaping a vase.', 'The paragraph has one job, and this sentence does not do it.', 'It is new information. It is just off the subject.'] },
    { id: 'ec5', skill: 'Transitions', stem: <>The bridge was closed for repairs. <u>Nevertheless,</u> commuters had to take the ferry.</>, choices: ['NO CHANGE', 'As a result,', 'In contrast,', 'For instance,'], answer: 1, why: ['Taking the ferry is expected, not surprising.', 'The closure caused the ferry rides.', 'Nothing here is in opposition.', 'The ferry is a consequence, not an example of a closed bridge.'] },
    { id: 'ec6', skill: 'Concision', stem: <>She speaks four languages <u>and is fluent in speaking them</u>.</>, choices: ['NO CHANGE', 'fluently and with fluency', 'fluently', 'in a manner that is fluent'], answer: 2, why: ['“Speaks” and “speaking” repeat.', 'It says the same thing twice.', 'One word, full meaning.', 'Five words for “fluently.”'] },
    { id: 'ec7', skill: 'Placing descriptions', stem: <>Which placement makes it clear that the <u>soup</u> was cold? “The waiter brought soup to the guest ___.”</>, choices: ['“that was cold” at the end', '“, cold,” after “guest”', '“cold” before “soup”', '“coldly” after “brought”'], answer: 2, why: ['It sits beside “guest,” so the guest seems cold.', 'Again the guest is cold.', '“Cold soup”: the word touches what it describes.', 'Now the waiter is unfriendly.'] },
  ],
}
