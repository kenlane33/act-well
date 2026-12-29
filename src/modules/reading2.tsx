import { useState } from 'react'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

// Original passages, written for this game.
const A = 'The Maribel went down in 1931 with her hold full of window glass, and for more than ninety years this town has told her story without being able to see her. We should raise her. Wood does not last forever in salt water; each winter the currents carry off another plank. A museum on the quay would bring visitors in the lean months, and it would let children put a hand on the thing their great-grandparents built. To leave her below is to choose forgetting, slowly, and to call it respect.'
const B = 'I have dived on the Maribel some two hundred times, and I have never once been alone there. Eels live in her wheelhouse. Soft corals cover her rails, and young cod shelter in the hold, where a little of the glass still shines. Nobody disputes that she is crumbling; that is how a reef begins. Raising her would cost more than the town spends on its schools in two years, and what came up would be a wet gray skeleton in need of a decade’s treatment. Her story is not lost. It is being continued by other tenants.'
const Pair = ({ open = false }: { open?: boolean }) => (
  <details className="passage" open={open}><summary>Two views of a shipwreck</summary><p><b>Passage A, by a town historian.</b> {A}</p><p><b>Passage B, by a diver.</b> {B}</p></details>
)

/* ---------- Chamber 1: drop each idea into the right ring ---------- */
const DROPS: { t: string; a: number; why: string }[] = [
  { t: 'A museum would help the town earn money.', a: 0, why: 'Only A brings up visitors in the lean months.' },
  { t: 'The wreck is falling apart.', a: 1, why: 'A says currents carry off planks. B says nobody disputes that she is crumbling. They share the fact and draw opposite lessons from it.' },
  { t: 'The wreck is already home to living things.', a: 2, why: 'Eels, corals and cod appear only in B.' },
  { t: 'The ship’s story should go on.', a: 1, why: 'A fears it will be forgotten. B says it is being continued. Both care about the story.' },
  { t: 'Raising the ship would cost too much.', a: 2, why: 'B compares the cost with two years of schools. A never mentions a price, and that silence is worth noticing.' },
  { t: 'The glass in the hold should be sold.', a: 3, why: 'Both mention the glass, but nobody talks about selling it. Familiar words can still make a false claim.' },
]
const SPOT: V3[] = [[-3.3, 0.5, 0.3], [0, 0.5, 0.3], [3.3, 0.5, 0.3], [0, 0.5, 3.6]]
function Rings({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [set, setSet] = useState<number[]>([]), [note, setNote] = useState<Note>(null), [miss, setMiss] = useState<number | null>(null)
  const D = DROPS[i], done = set.length > i
  const drop = (k: number) => {
    if (k === D.a) { setSet([...set, k]); setMiss(null); sfx('good'); setNote({ t: D.why, k: 'good' }); if (i === DROPS.length - 1 && !solved) solve() }
    else { setMiss(k); sfx('splash'); setNote({ t: k === 1 ? 'To go in the middle, you must be able to point to it in both passages.' : k === 3 ? 'Somebody does say this. Look again.' : D.a === 1 ? `That passage says it. Does the other one?` : D.a === 3 ? 'You will not find that line. Which words made it feel familiar?' : 'That author never says so. Check the other one.', k: 'bad' }) }
  }
  return (
    <>
      <Scene theme={theme} at={[0, 7.4, 11.5]} look={[0, 0.8, 0.6]} wide={14} burst={set.length} burstAt={[...SPOT[D.a].slice(0, 1), 1.4, SPOT[D.a][2]] as V3}>
        {([[-1.9, '#5ab4ff', 'A'], [1.9, '#ff9a6b', 'B']] as const).map(([x, c, l]) => <group key={l} position={[x, 0, 0]}><M g="torus" a={[3.1, 0.14, 10, 64]} c={c} glow={1.4} p={[0, 0.2, 0]} r={[Math.PI / 2, 0, 0]} /><M g="cyl" a={[3.05, 3.05, 0.06, 48]} c={c} op={0.32} p={[0, 0.06, 0]} /><Sign text={'Passage ' + l} w={3} h={0.8} max={0.75} font="display" position={[x * 0.9, 2.1, -2.6]} /></group>)}
        {set.map((a, j) => { const n = set.slice(0, j).filter(v => v === a).length; return <Move key={j} from={[0, 6, 1]} p={[SPOT[a][0] + (n % 2 ? 0.9 : -0.2), 0.55, SPOT[a][2] + (n ? 0.8 : -0.5)]} k={4}><M g="ball" a={[0.42, 18, 14]} c={theme.accent} glow={1.4} /><Sign text={String(j + 1)} w={0.7} h={0.7} max={0.6} c="#3b2530" edge={false} position={[0, 0.1, 0.45]} /></Move> })}
        {!done && <Move key={'x' + i} from={[0, 5, 1]} p={miss === null ? [0, 3.4, 1] : [SPOT[miss][0], 1.9, SPOT[miss][2]]} k={5}><Bob h={0.1}><M g="ball" a={[0.5, 18, 14]} c={miss === null ? '#fff3c4' : '#ff8a7a'} glow={1.3} /><Sign text={String(i + 1)} w={0.8} h={0.8} max={0.7} c="#3b2530" edge={false} position={[0, 0.05, 0.52]} /></Bob></Move>}
        <group position={[-5, 0, 3.2]} rotation={[0, 2.4, 0]}><Hero /></group>
      </Scene>
      <Pair open={i === 0} />
      <p className="claim"><small>Idea {i + 1} of 6. Who says so?</small>{D.t}</p>
      <Chips options={['Only A', 'Both', 'Only B', 'Neither'].map((t, v) => ({ v, t }))} label="Drop it into" value={done ? D.a : miss} disabled={done} onPick={drop} />
      <Say note={note} /><Help k="rings" at={i} off={done} /><Tally have={set.length} of={6} what="ideas placed" />
      {done && i < DROPS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setNote(null); setMiss(null) }}>Next idea</button>}
    </>
  )
}

/* ---------- Chamber 2: the words set the weather ---------- */
const SCALE = ['Furious', 'Critical', 'Doubtful', 'Neutral', 'Mildly pleased', 'Admiring', 'Worshipful']
const AIRS: { s: string; hot: Record<string, number>; a: number; why: string }[] = [
  { s: 'The new bridge is, on the whole, a pleasant surprise. The railings are too low, but the view at dusk forgives a good deal.', hot: { pleasant: 1, surprise: 1, too: -1, low: -1, forgives: 1, good: 1 }, a: 4, why: 'Praise, a complaint, then forgiveness: mildly pleased. “On the whole” is the writer holding something back.' },
  { s: 'She mended the tower clock in one afternoon, with a bent fork and no instructions, and then apologized for taking so long.', hot: { mended: 1, one: 1, afternoon: 1, bent: 1, fork: 1, no: 1, instructions: 1, apologized: 1, long: 1 }, a: 5, why: 'No word here says “brilliant.” The chosen details do the praising. Worshipful would need a claim that nobody could match.' },
  { s: 'The committee has produced a very long plan. Whether any of its authors has ever ridden a bus is harder to say.', hot: { very: -1, long: -1, whether: -1, any: -1, ever: -1, ridden: -1, harder: -1 }, a: 1, why: 'A polite jab is still a jab: critical. Nobody is shouting, so furious goes too far.' },
  { s: 'The survey covered forty streets between April and June. Residents were asked three questions and could decline to answer.', hot: {}, a: 3, why: 'No word leans either way. Plain facts in plain words are neutral, even on a heated subject.' },
]
function Tone({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [tap, setTap] = useState<number[]>([]), [calm, setCalm] = useState(false), [d, setD] = useState(3), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const S = AIRS[i], W = S.s.split(' '), heat = (w: string) => S.hot[w.replace(/[^a-z]/gi, '').toLowerCase()] ?? 0, hot = W.map((w, j) => heat(w) ? j : -1).filter(j => j >= 0), found = tap.filter(j => hot.includes(j)).length, ready = hot.length ? found >= 2 : calm, done = won > i, m = ready ? d - 3 : 0
  const word = (j: number) => { if (tap.includes(j) || done) return; setTap([...tap, j]); const h = heat(W[j]); if (h) { sfx('good'); setNote({ t: h > 0 ? 'That detail warms the air.' : 'A chill. That detail cuts a little.', k: 'good' }) } else { sfx('tap'); setNote({ t: 'The air does not move. That word carries no feeling here.', k: 'hint' }) } }
  const none = () => { if (hot.length) { sfx('bad'); setNote({ t: 'Something in there is leaning. Which details did the writer choose on purpose?', k: 'bad' }) } else { setCalm(true); sfx('good'); setNote({ t: 'Quite still. Now set the vane.', k: 'good' }) } }
  const lock = () => {
    if (d === S.a) { sfx('good'); setWon(i + 1); setNote({ t: S.why, k: 'good' }); if (i === AIRS.length - 1 && !solved) solve() }
    else { sfx('bad'); setNote({ t: d === 0 || d === 6 ? 'Too strong. A word at the end of the scale needs proof at the end of the scale.' : S.a === 3 ? 'You found no feeling in the words, so the vane should not lean at all.' : d === 3 ? 'Neutral means no feeling at all, and you found some. Which way did it lean?' : Math.sign(d - 3) === Math.sign(S.a - 3) ? 'Right direction, wrong strength.' : 'The clues you found lean the other way.', k: 'bad' }) }
  }
  const cloud = m < 0 ? ['#ffffff', '#b9b4cf', '#7a7396', '#4b4466'][-m] : '#ffffff'
  return (
    <>
      <Scene theme={theme} at={[0, 4.2, 12]} look={[0, 2.8, 0]} wide={11.5} burst={won} burstAt={[0, 4.4, 0]}>
        <Move p={[0, m > 0 ? 4.7 : 2.2, -2]} s={m > 0 ? 0.7 + m * 0.35 : 0.001} k={3}><M g="ball" a={[1, 24, 18]} c="#ffd257" glow={1.7} />{Array.from({ length: 10 }, (_, k) => <M key={k} g="cone" a={[0.14, 0.7, 5]} c="#ffd257" glow={1.6} p={[Math.cos(k * 0.628) * 1.45, Math.sin(k * 0.628) * 1.45, 0]} r={[0, 0, k * 0.628 - Math.PI / 2]} />)}</Move>
        {[-3, -1, 1, 3].map((x, k) => <Move key={k} p={[x * (m > 0 ? 1 + m * 0.35 : 1 - Math.abs(m) * 0.1), 4.6 + (k % 2) * 0.4, 0]} s={m < 0 ? 1 - m * 0.14 : 0.8 - m * 0.13} k={3}><Bob h={0.1}>{[0, 0.9, -0.9].map(d => <M key={d} g="ball" a={[0.85 - Math.abs(d) * 0.25, 16, 12]} c={cloud} p={[d, 0, 0]} s={[1.1, 0.72, 0.8]} />)}</Bob></Move>)}
        {m <= -1 && Array.from({ length: -m * 9 }, (_, k) => <Bob key={k} position={[(k * 1.7) % 7.4 - 3.7, 1 + (k * 0.83) % 2.6, 0.4 + (k % 3) * 0.6]} h={0.5} w={7}><M g="cap" a={[0.03, 0.3, 4, 6]} c="#9fd0ff" glow={1.3} /></Bob>)}
        {m === -3 && [-2, 2.4].map(x => <group key={x} position={[x, 3, 0.4]}><M a={[0.12, 1, 0.1]} c="#fff3a0" glow={2.2} p={[0.1, 0.4, 0]} r={[0, 0, -0.4]} /><M a={[0.12, 1, 0.1]} c="#fff3a0" glow={2.2} p={[0.05, -0.4, 0]} r={[0, 0, -0.4]} /></group>)}
        <M g="cyl" a={[1.3, 1.6, 0.5, 14]} c={theme.rim} p={[0, 0.25, 0.8]} o={0.04} /><group position={[0, 0.5, 0.8]}><Hero /></group>
      </Scene>
      <p>{ready ? 'Now set the weather to match the writer’s attitude.' : 'Feeling hides in chosen details. Tap at least two that carry it, or say that there are none.'}</p>
      <div className="line pickline">{W.map((w, j) => <button key={i + '' + j} className={'plain' + (tap.includes(j) ? (heat(w) ? ' ok' : ' no') : '')} disabled={done} onClick={() => word(j)}>{w}</button>)}</div>
      {!ready ? <button className="btn quiet" onClick={none}>The air is still: none</button> : <><Dial id="tone" label="The writer is" value={d} min={0} max={6} show={SCALE[d]} disabled={done} onChange={v => { setD(v); setNote(null) }} />{!done && <button className="btn" onClick={lock}>Hold it there</button>}</>}
      <Say note={note} /><Help k="tone" at={i} off={done} /><Tally have={won} of={4} what="skies matched" />
      {done && i < AIRS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setTap([]); setCalm(false); setD(3); setNote(null) }}>Next sky</button>}
    </>
  )
}

/* ---------- Chamber 3: try the meaning in the lock ---------- */
const DOORS = [
  { pre: 'The captain ', w: 'entertained', post: ' the idea of turning back, then ordered full sail.', k: ['amused', 'considered', 'hosted', 'rejected'], a: 1, why: 'Try it: “considered the idea, then ordered full sail.” “Then” shows a change of mind, so the idea was weighed first.', hint: 'The word “then” matters. What did the captain do first?' },
  { pre: 'Her answer was ', w: 'spare', post: ': two words and a nod.', k: ['extra', 'generous', 'brief', 'unused'], a: 2, why: 'The colon hands you the meaning: two words and a nod.', hint: 'Everything after the colon explains the word.' },
  { pre: 'Though the town liked the plan, its engineers had ', w: 'reservations', post: ' about the mud below.', k: ['doubts', 'bookings', 'supplies', 'hopes'], a: 0, why: '“Though” sets the engineers against the town’s liking, so they had doubts.', hint: '“Though” promises a contrast with “liked.”' },
  { pre: 'His faith in machines was ', w: 'qualified', post: ': he trusted only those he had repaired himself.', k: ['expert', 'complete', 'licensed', 'limited'], a: 3, why: '“Only those” puts a limit on it. The everyday sense, licensed, is the trap.', hint: 'Look at “only.” Is his faith whole, or partial?' },
]
const TEETH = [[1, 0, 1], [0, 1, 1], [1, 1, 0], [0, 1, 0]]
function Keys({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [k, setK] = useState<number | null>(null), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null), [jam, setJam] = useState(0)
  const D = DOORS[i], done = won > i
  const turn = () => { if (k === D.a) { sfx('good'); setWon(i + 1); setNote({ t: D.why, k: 'good' }); if (i === DOORS.length - 1 && !solved) solve() } else { sfx('bad'); setJam(j => j + 1); setNote({ t: 'The key turns halfway and jams. ' + D.hint, k: 'bad' }) } }
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 12]} look={[0, 3, 0]} wide={12.5} burst={won} burstAt={[0, 2.6, 0.6]}>
        {[-1, 1].map(s => <M key={s} g="rbox" a={[1.3, 5.2, 1.2, 2, 0.12]} c={theme.rim} p={[s * 2.7, 2.6, 0]} o={0.05} />)}<M g="torus" a={[2.55, 0.62, 8, 28, Math.PI]} c={theme.rim} p={[0, 5, 0]} o={0.05} />
        <M g="circle" a={[1.9, 36]} c={theme.accent} glow={done ? 1.7 : 0.5} p={[0, 3.6, -0.9]} />
        {[-1, 1].map(s => <group key={s} position={[s * 2.05, 0, 0]}><Move r={[0, done ? s * 1.9 : 0, 0]} k={2.6}><M g="rbox" a={[2, 5, 0.3, 2, 0.08]} c={['#8a5638', '#5f6f9a', '#6a8a5c', '#8a5a86'][i]} p={[-s * 1.02, 2.5, 0]} o={0.04} />{[1, 2.5, 4].map(y => <M key={y} a={[1.9, 0.16, 0.36]} c="#caa04a" p={[-s * 1.02, y, 0]} />)}</Move></group>)}
        {!done && <group position={[0, 2.5, 0.3]}><M g="cyl" a={[0.62, 0.62, 0.2, 24]} c="#ffd98a" r={[Math.PI / 2, 0, 0]} o={0.04} /><M g="ball" a={[0.14, 10, 8]} c="#2b1a22" p={[0, 0.08, 0.1]} s={[1, 1, 0.3]} /><M a={[0.12, 0.34, 0.06]} c="#2b1a22" p={[0, -0.12, 0.11]} /></group>}
        {D.k.map((_, j) => { const on = k === j; return <Move key={i + '-' + j} p={on ? (done ? [0, 2.5, 1.1] : [0, 2.5, 1.5]) : [-2.7 + j * 1.8, 0.75, 2.6]} r={on ? [0, -Math.PI / 2, done ? 1.5 : jam % 2 ? 0.3 : 0] : [0, 0, 0]} s={done && on ? 0.001 : 1} k={7}>
          <M g="torus" a={[0.26, 0.09, 8, 20]} c="#ffd257" glow={on ? 1.6 : 1.1} p={[-0.45, 0, 0]} /><M g="cyl" a={[0.07, 0.07, 0.9, 8]} c="#ffd257" glow={1.1} p={[0.2, 0, 0]} r={[0, 0, Math.PI / 2]} />{TEETH[j].map((t, n) => t ? <M key={n} a={[0.1, 0.26, 0.09]} c="#ffd257" glow={1.1} p={[0.3 + n * 0.15, -0.16, 0]} /> : null)}{!on && <Sign text={D.k[j]} w={1.8} h={0.5} max={0.42} position={[0, 0.55, 0]} />}</Move> })}
        <group position={[-4.4, 0, 2.2]} rotation={[0, 2.2, 0]}><Hero /></group>
      </Scene>
      <p>Each key is one meaning of the marked word. Pick a key to try it in the sentence, and read the result before you turn it.</p>
      <blockquote><small>Door {i + 1} of 4</small>{D.pre}{k === null ? <mark>{D.w}</mark> : <><s>{D.w}</s> <mark>{D.k[k]}</mark></>}{D.post}</blockquote>
      <Chips label="Keys" options={D.k.map((t, v) => ({ v, t }))} value={k} disabled={done} onPick={v => { setK(v); setNote(null) }} />
      {!done && <button className="btn" disabled={k === null} onClick={turn}>Turn the key</button>}
      <Say note={note} /><Help k="keys" at={i} off={done} /><Tally have={won} of={4} what="doors opened" />
      {done && i < DOORS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setK(null); setNote(null) }}>Next door</button>}
    </>
  )
}

export const reading2: Module = {
  id: 'reading', hall: 'reading2', section: 'Reading', shrine: 'Hall of Two Voices', topic: 'paired passages, tone and words in context',
  guide: { name: 'Cocoa', coat: 'chocolate' }, greeting: 'Two people looked at the same sunken ship and saw two different things. Listen to both before you take a side.',
  boss: { id: 'twins', name: 'The Arguing Masks', taunt: 'We disagree about everything. Or do we? One of us is lying, or neither.' },
  relic: { name: 'Fable the kitten', gives: 'A chocolate point kitten who was hiding between the masks. She will follow you around the island.', how: 'She stops whenever you stop, and listens.', kitten: 'chocolate' },
  theme: { top: '#123f5c', low: '#f3b98f', ground: '#5f94a0', rim: '#41606e', accent: '#ffd08a', sun: '#ffe4c8', air: 'fireflies' },
  format: 'One ACT Reading section can be a pair of short passages. Some of its questions are about both at once.', pace: 67,
  steps: [
    { id: 'rings', name: 'Two Rings', hook: 'They want opposite things. What do they still agree on?', Play: Rings,
      rule: { title: 'Point to it in both', body: 'Answer the questions about A alone, then those about B alone, then those about both. An answer about both must be backed by a line in each passage.', example: 'Shared facts, opposite conclusions: that is how most ACT pairs are built.', trap: 'A choice that is true of one passage and only sounds likely for the other.' } },
    { id: 'tone', name: 'Weather in Words', hook: 'Nobody wrote “I am annoyed.” So how do you know?', Play: Tone,
      rule: { title: 'Weigh the chosen details', body: 'Ask what the writer picked out that a neutral reporter would leave out. That gives the direction. How strong the words are gives the strength.', example: 'Mild tones win often: skeptical, amused, cautiously hopeful.', trap: 'Extreme words such as furious, scornful or worshipful. They need extreme proof.' } },
    { id: 'keys', name: 'The Right Key', hook: 'You know this word. Are you sure it means that here?', Play: Keys,
      rule: { title: 'Swap it in and read', body: 'Cover the word and use the sentence to guess your own replacement. Then choose the closest option, and read the whole sentence with it in place.', example: 'Colons, “though,” “then” and “only” often hand you the meaning.', trap: 'The most common meaning of the word. If the everyday sense were right, they would not ask.' } },
  ],
  questions: [
    { id: 'rb1', skill: 'Paired passages', passage: <Pair />, stem: 'The authors of both passages would agree that the Maribel:', choices: ['should be raised for the public to see.', 'is slowly breaking down.', 'is too costly to preserve on land.', 'has been forgotten by the town.'], answer: 1, why: ['Only A argues for this.', 'A: “carry off another plank.” B: “Nobody disputes that she is crumbling.”', 'Only B raises the cost.', 'A says the town has told her story all along, and B says it is not lost.'] },
    { id: 'rb2', skill: 'Tone', passage: <Pair />, stem: 'The attitude of Passage B’s author toward raising the ship is best described as:', choices: ['bitter and mocking.', 'undecided but curious.', 'reluctantly supportive.', 'calmly opposed.'], answer: 3, why: ['The author disagrees, but never sneers at anyone.', 'The author has made a decision.', 'Nothing in B supports raising her.', 'Costs, consequences and a quiet last line: firm, without heat.'] },
    { id: 'rb3', skill: 'Words in context', passage: <Pair />, stem: 'As used in Passage A, “lean” most nearly means:', choices: ['muscular.', 'tilting.', 'slow for business.', 'free of waste.'], answer: 2, why: ['That is the everyday sense, and months have no muscles.', 'The ship might tilt, but the months do not.', 'A museum would bring visitors in the months that lack them.', 'This sense fits budgets, not a season that needs visitors.'] },
    { id: 'rb4', skill: 'Paired passages', passage: <Pair />, stem: 'How would the author of Passage A most likely respond to B’s claim that the ship’s story “is being continued by other tenants”?', choices: ['A story the townspeople cannot see is still being forgotten.', 'The eels and corals should be moved to the museum.', 'The ship was never important to the town.', 'The glass is worth more than the ship.'], answer: 0, why: ['A’s last line calls leaving her below “forgetting, slowly.”', 'A never mentions sea life.', 'A argues the opposite.', 'A mentions the glass, but never its value.'] },
    { id: 'rb5', skill: 'Purpose', passage: <Pair />, stem: 'The main purpose of the first sentence of Passage B is to:', choices: ['boast about a dangerous hobby.', 'complain that the site is too crowded.', 'show the author’s experience and hint at the life on the wreck.', 'argue that diving should be free to the public.'], answer: 2, why: ['No danger is mentioned.', '“Never alone” turns out to mean eels and cod, and the author likes them.', 'Two hundred dives give authority. “Never alone” sets up the creatures that follow.', 'Access for the public is never discussed.'] },
    { id: 'rb6', skill: 'Paired passages', passage: <Pair />, stem: 'Which statement best describes the main difference between the passages?', choices: ['A relies on facts, while B relies only on feeling.', 'A looks at what the wreck could give people, while B looks at what it already gives the sea.', 'A concerns the past, while B concerns the distant future.', 'A blames the town, while B praises it.'], answer: 1, why: ['B uses facts too, such as costs and species.', 'A: a museum, children, visitors. B: eels, corals, cod.', 'Both are about what to do now.', 'Neither passage spends its time on blame or praise.'] },
    { id: 'rb7', skill: 'Purpose', passage: <Pair />, stem: 'The author of Passage B uses the phrase “a wet gray skeleton” mainly to:', choices: ['suggest that sailors died on the ship.', 'show that the ship is haunted.', 'describe how the reef looks today.', 'make the result of raising the ship seem disappointing.'], answer: 3, why: ['No deaths are mentioned.', 'This takes a figure of speech literally.', 'The phrase is about what would come up, not what is there now.', 'It answers the hope of a grand museum piece with a sorry picture.'] },
  ],
}
