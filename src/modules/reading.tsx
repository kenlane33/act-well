import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps, Question } from '../lesson/types'
import { Chips, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

// An original passage, written for this game. Each inner array is a paragraph, split into sentences.
const TEXT = [
  ['For eleven winters Ines Calder had kept the light at Farrow Point, and for eleven winters she had trusted brass.', 'The barometer hung by the door, polished every Sunday.', 'The wind gauge ticked above the stairs.', '“A cat cannot read a dial,” her father used to say, “and a dial cannot tell a lie.”'],
  ['The cat arrived in October, thin and blue-eyed, the color of cream left too near a fire.', 'Ines did not name it.', 'She set fish heads on the landing, told the cat that the arrangement was temporary, and bought a second bowl.'],
  ['On the last night of November the barometer stood high and steady.', 'Fair, it promised.', 'But the cat would not settle.', 'It paced the lamp room, pressed its ears flat, and at last sat facing the western glass, where there was nothing to see.', 'Ines tapped the barometer.', 'The needle did not move.', 'She stood a long moment with her hand on the brass.', 'Then she climbed the stairs and lit the lamp two hours early.'],
  ['The squall came out of the west before nine.', 'In the morning three fishing boats lay safe in the harbor, and their captains walked up the hill to ask how she had known.', 'Ines thought of the barometer, which she had not polished that Sunday, or the one before.', '“I have good instruments,” she said, and moved her chair so that the cat could have the sun.'],
]
const Passage = ({ open = false }: { open?: boolean }) => (
  <details className="passage" open={open}><summary>The Keeper at Farrow Point</summary>{TEXT.map((p, i) => <p key={i}>{p.join(' ')}</p>)}</details>
)

const X = [-4.2, -1.4, 1.4, 4.2]
const Z = [0.2, -0.7, -0.7, 0.2]
function Mono({ i, lit, accent, icon, onClick }: { i: number; lit: boolean; accent: string; icon?: string; onClick?: () => void }) {
  return (
    <group position={[X[i], 0, Z[i]]} rotation={[0, -X[i] * 0.06, 0]}>
      <M g="rbox" a={[1.7, 3.2, 0.55, 3, 0.16]} c={lit ? '#7a6bb0' : '#55506e'} p={[0, 1.6, 0]} o={0.045} onClick={onClick && (e => { e.stopPropagation(); onClick() })} />
      <M g="rbox" a={[2, 0.3, 0.9, 2, 0.08]} c="#453f5c" p={[0, 0.15, 0]} o={0.03} />
      <Sign text={icon ?? String(i + 1)} w={1.5} h={1.3} max={1.1} font="display" position={[0, 2.2, 0.3]} c={lit ? '#fff3c4' : '#a59fc0'} />
      {[0, 1, 2, 3].map(k => <M key={k} a={[1.1 - (k % 2) * 0.25, 0.07, 0.03]} c={lit ? accent : '#837da0'} glow={lit ? 1.5 : 1} p={[0, 1.3 - k * 0.22, 0.29]} />)}
    </group>
  )
}
const Lantern = ({ at }: { at: number }) => (
  <Move p={[X[at], 4.3, 1]} k={4}><Bob h={0.1}>
    <M g="cyl" a={[0.22, 0.26, 0.5, 6]} c="#ffd98a" glow={2.1} /><M g="cone" a={[0.36, 0.3, 6]} c="#3b3158" p={[0, 0.4, 0]} o={0.025} /><M g="cyl" a={[0.32, 0.32, 0.08, 6]} c="#3b3158" p={[0, -0.28, 0]} o={0.02} />
    <M g="cone" a={[1.5, 4, 24]} c="#ffd98a" add op={0.13} p={[0, -2.2, -0.4]} />
  </Bob></Move>
)

/* ---------- Chamber 1: give each paragraph its job ---------- */
const JOBS = ['Shows what Ines has always relied on', 'Brings in a newcomer she pretends not to care about', 'Forces her to choose between two signals', 'Reveals how she has changed']
const MIXED = [2, 0, 3, 1]
const NUDGE = ['Paragraph 1 is all brass, dials and habit. What is it setting up?', 'She calls it temporary, then buys a second bowl.', 'The word “But” is a hinge. What is on each side of it?', 'Look at the last thing she does, and at what she has stopped doing.']
function Jobs({ theme, solved, solve }: PlayProps) {
  const [at, setAt] = useState(0), [got, setGot] = useState<number[]>([]), [note, setNote] = useState<Note>(null)
  const pick = (j: number) => {
    if (j === at) { const g = [...got, at]; setGot(g); sfx('good'); setNote({ t: 'The stone lights up. That is its job in the story.', k: 'good' }); if (g.length === 4 && !solved) solve() }
    else { sfx('bad'); setNote({ t: NUDGE[at], k: 'bad' }) }
  }
  const move = (i: number) => { setAt(i); setNote(null); sfx('tap') }
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12]} look={[0, 2.3, 0]} wide={12.4} burst={got.length} burstAt={[X[at], 2.4, 0.6]}>
        {X.map((_, i) => <Mono key={i} i={i} lit={got.includes(i)} accent={theme.accent} onClick={() => move(i)} />)}
        <Lantern at={at} />
        <Move p={[X[at], 0, 2.3]} k={3}><group rotation={[0, Math.PI, 0]}><Hero /></group></Move>
      </Scene>
      <Chips label="Shine the lantern on paragraph" value={at} done={got} options={[0, 1, 2, 3].map(i => ({ v: i, t: i + 1 }))} onPick={move} />
      <blockquote className="lit">{TEXT[at].join(' ')}</blockquote>
      {got.includes(at) ? <p className="job"><b>Its job:</b> {JOBS[at]}.</p> : (
        <div className="stack" role="group" aria-label="What job does this paragraph do?"><p><b>What job does this paragraph do?</b></p>
          {MIXED.filter(j => !got.includes(j)).map(j => <button key={j} className="opt" onClick={() => pick(j)}>{JOBS[j]}</button>)}</div>
      )}
      <Say note={note} /><Help k="jobs" at={at} off={got.includes(at)} /><Tally have={got.length} of={4} what="stones lit" />
    </>
  )
}

/* ---------- Chamber 2: tie each claim to the line that proves it ---------- */
const CLAIMS = [
  { t: 'Ines is more attached to the cat than she admits.', ok: ['1-2', '3-3'], why: 'She calls the arrangement temporary but buys a second bowl, and at the end she credits “instruments” while giving the cat the sun. Her actions and words disagree, and the test loves that gap.' },
  { t: 'The instruments gave no warning of the storm.', ok: ['2-0', '2-1', '2-5'], why: 'High, steady, “fair”: the brass got it wrong.' },
  { t: 'Her faith in the instruments had been fading for weeks before the storm.', ok: ['3-2'], why: 'Paragraph 1 told you she polished it every Sunday. Now she has skipped two. The proof only works if you connect the two lines.' },
]
function Evidence({ theme, solved, solve }: PlayProps) {
  const [c, setC] = useState(0), [won, setWon] = useState(0), [sel, setSel] = useState<string | null>(null), [note, setNote] = useState<Note>(null)
  const C = CLAIMS[c], ok = !!sel && C.ok.includes(sel), para = sel ? +sel[0] : null
  const pick = (id: string) => {
    if (won > c) return
    setSel(id)
    if (C.ok.includes(id)) { sfx('good'); setWon(c + 1); setNote({ t: C.why, k: 'good' }); if (c === 2 && !solved) solve() }
    else { sfx('bad'); setNote({ t: id[0] === C.ok[0][0] ? 'Right paragraph, wrong line. Which exact words would you point to?' : 'The chain slackens. That line may be true, but it does not prove this claim.', k: 'bad' }) }
  }
  const orb: V3 = [0, 4.9, 1.2], end: V3 | null = para === null ? null : [X[para], 2.2, Z[para] + 0.4]
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12]} look={[0, 2.6, 0]} wide={12.4} burst={won} burstAt={end ?? orb}>
        {X.map((_, i) => <Mono key={i} i={i} lit={para === i && ok} accent={theme.accent} />)}
        <Bob position={orb} h={0.08}><M g="ball" a={[0.5, 20, 16]} c={ok ? '#fff3a0' : '#c79bff'} glow={ok ? 2 : 1.4} /><M g="torus" a={[0.72, 0.04, 8, 36]} c={theme.accent} glow={1.5} r={[1.2, 0.3, 0]} /></Bob>
        {end && Array.from({ length: 9 }, (_, i) => {
          const k = (i + 1) / 10, sag = ok ? 0 : Math.sin(k * Math.PI) * 1.1
          return <Move key={i} from={orb} p={[orb[0] + (end[0] - orb[0]) * k, orb[1] + (end[1] - orb[1]) * k - sag, orb[2] + (end[2] - orb[2]) * k]}>
            <M g="torus" a={[0.14, 0.045, 6, 14]} c={ok ? '#ffd257' : '#7f7898'} glow={ok ? 1.8 : 1} r={[0, i % 2 ? 1.57 : 0, 0.6]} /></Move>
        })}
        <group position={[-2.8, 0, 2.6]} rotation={[0, 2.8, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Claim {c + 1} of 3</small>{C.t}</p>
      <p>Tap the one sentence that proves it.</p>
      <div className="passage pick">{TEXT.map((p, i) => <p key={i}>{p.map((s, j) => { const id = i + '-' + j; return <button key={j} className={'sent' + (sel === id ? (ok ? ' ok' : ' no') : '')} onClick={() => pick(id)}>{s} </button> })}</p>)}</div>
      <Say note={note} /><Help k="proof" at={c} off={won > c} /><Tally have={won} of={3} what="claims chained to proof" />
      {won > c && c < 2 && <button className="btn" onClick={() => { setC(c + 1); setSel(null); setNote(null) }}>Next claim</button>}
    </>
  )
}

/* ---------- Chamber 3: how far can you leap from the text? ---------- */
const LEAPS = [
  { t: 'Ines lit the lamp earlier than she normally would.', holds: true, why: 'Safe, because the passage says it outright: “two hours early.”' },
  { t: 'Ines weighed the cat’s behavior against the barometer before she acted.', holds: true, why: 'Nobody says so, but she taps the dial, stands “a long moment,” then climbs. The actions show her weighing it.' },
  { t: 'The captains suspected that the cat had warned her.', holds: false, why: 'It sinks. The captains ask how she knew. Nothing shows them noticing the cat.' },
  { t: 'By “good instruments,” Ines partly means the cat.', holds: true, why: 'A long leap that still holds. The barometer had failed, and as she speaks she gives the cat the sunny spot.' },
  { t: 'Ines will throw the barometer away.', holds: false, why: 'It sinks. She polishes it less, but nothing hints at what she will do next.' },
]
function Leaper({ to, holds, home }: { to: number | null; holds: boolean; home: () => void }) {
  const ref = useRef<THREE.Group>(null!), anim = useRef(restAnim()), t = useRef(0), cb = useRef(home); cb.current = home
  useEffect(() => { t.current = 0 }, [to])
  useFrame((_, dt) => {
    const g = ref.current
    if (to === null) { g.position.set(-5.4, 0.6, 1.4); anim.current.air = false; return }
    t.current += Math.min(dt, 0.05)
    const T = t.current, k = Math.min(1, T / 0.9), tx = -3.4 + to * 2.1, tz = to % 2 ? -0.6 : 0.8
    g.position.set(-5.4 + (tx + 5.4) * k, 0.6 + Math.sin(k * Math.PI) * (1.6 + to * 0.4), 1.4 + (tz - 1.4) * k)
    anim.current.air = k < 1
    if (k >= 1 && !holds) { const f = T - 0.9; g.position.y = 0.6 - f * 2.2; anim.current.hurt = true }
    if (T > (holds ? 2.2 : 1.9)) { anim.current.hurt = false; cb.current() }
  })
  return <group ref={ref} rotation={[0, Math.PI / 2, 0]} scale={0.9}><Hero anim={anim} /></group>
}
function Leaps({ theme, solved, solve }: PlayProps) {
  const [mark, setMark] = useState<(boolean | null)[]>(LEAPS.map(() => null)), [cur, setCur] = useState(0), [fly, setFly] = useState<number | null>(null), [note, setNote] = useState<Note>(null)
  const n = mark.filter(m => m !== null).length, L = LEAPS[cur]
  const call = (guess: boolean) => {
    const right = guess === L.holds
    setFly(cur); setMark(m => m.map((x, i) => i === cur ? right : x)); setNote(null)
    setTimeout(() => { sfx(L.holds ? 'good' : 'splash'); setNote({ t: <>{right ? 'You called it. ' : 'Not this one. '}{L.why}</>, k: right ? 'good' : 'bad' }) }, 950)
    if (n === 4) setTimeout(() => solve(), 1900)
  }
  return (
    <>
      <Scene theme={theme} disc={false} at={[0, 5.6, 13]} look={[0, 0.9, 0]} wide={15.5} burst={solved ? 1 : 0}>
        <M g="cyl" a={[9.5, 9.5, 0.3, 48]} c="#3a3f8f" p={[0, -0.5, 0]} /><M g="ring" a={[9.2, 9.5, 64]} c={theme.accent} glow={1.4} p={[0, -0.33, 0]} r={[-Math.PI / 2, 0, 0]} />
        <M g="cyl" a={[1.5, 1.8, 1.1, 9]} c="#7a6bb0" p={[-5.6, 0.05, 1.4]} o={0.04} flat /><Sign text="the text" w={2} h={0.6} max={0.5} position={[-5.6, 0.1, 3.22]} />
        {LEAPS.map((l, i) => (
          <Move key={i} p={[-3.4 + i * 2.1, mark[i] !== null && !l.holds ? -1 : 0.2, i % 2 ? -0.6 : 0.8]} k={2.2}>
            <M g="cyl" a={[0.85, 0.7, 0.75, 8]} c={mark[i] !== null && l.holds ? theme.accent : i === cur ? '#b7a4f2' : '#6d6592'} o={0.045} flat />
            <Sign text={String(i + 1)} w={1} h={1} max={0.9} font="display" position={[0, 0.39, 0.1]} rotation={[-Math.PI / 2, 0, 0]} />
          </Move>
        ))}
        <Leaper to={fly} holds={fly === null || LEAPS[fly].holds} home={() => setFly(null)} />
      </Scene>
      <Passage />
      <p className="claim"><small>Stone {cur + 1} of 5</small>{L.t}</p>
      {mark[cur] === null && <><p>Does the text support this well enough to stand on?</p><div className="row"><button className="btn" disabled={fly !== null} onClick={() => call(true)}>It holds</button><button className="btn" disabled={fly !== null} onClick={() => call(false)}>It sinks</button></div></>}
      <Say note={note} /><Help k="leap" at={cur} off={mark[cur] !== null} />
      {mark[cur] !== null && n < 5 && <button className="btn" disabled={fly !== null} onClick={() => { setCur(cur + 1); setNote(null) }}>Next stone</button>}
      <Tally have={mark.filter(Boolean).length} of={5} what="called correctly" />
    </>
  )
}

/* ---------- Chamber 4: a ring that fits the whole story and nothing more ---------- */
const RINGS = [
  { t: 'A keeper takes in a stray cat and gives it food.', x: X[1], r: 1.35, why: 'Too narrow. The ring closes on paragraph 2 alone and leaves the storm outside.' },
  { t: 'Animals understand nature better than people do.', x: 0, r: 13, why: 'Too broad. The ring races off the island, into claims about all animals and all people that one story cannot support.' },
  { t: 'A keeper who trusts only instruments learns to trust another way of knowing.', x: 0, r: 5.9, why: 'It fits. Brass, cat, choice, change: all four stones are inside and nothing else is.' },
  { t: 'Fishing captains thank a keeper for predicting a storm.', x: X[3], r: 1.35, why: 'Too narrow, and slightly off. They ask how she knew. The passage never says they thank her.' },
]
function Rings({ theme, solved, solve }: PlayProps) {
  const [s, setS] = useState<number | null>(null), [seen, setSeen] = useState<number[]>([])
  const R = s === null ? null : RINGS[s]
  const cast = (i: number) => { setS(i); setSeen(v => v.includes(i) ? v : [...v, i]); sfx(i === 2 ? 'good' : 'place'); if (i === 2 && !solved) setTimeout(solve, 900) }
  return (
    <>
      <Scene theme={theme} at={[0, 8.6, 12]} look={[0, 0.8, 0.2]} wide={14} burst={s === 2 ? 1 : 0} burstAt={[0, 3, 0]}>
        {X.map((x, i) => <Mono key={i} i={i} lit={!!R && Math.abs(x - R.x) < R.r - 0.6} accent={theme.accent} />)}
        <Move p={[R?.x ?? 0, 0.06, -0.1]} s={[R?.r ?? 0.6, 1, R?.r ?? 0.6]} k={3}>
          <M g="ring" a={[0.95, 1, 72]} c={s === 2 ? '#fff3a0' : theme.accent} glow={2.2} r={[-Math.PI / 2, 0, 0]} two />
          <M g="cyl" a={[1, 1, 1.4, 48, 1, 1] as number[]} c={theme.accent} add op={0.16} two p={[0, 0.7, 0]} />
        </Move>
        <group position={[0, 0, 3]} rotation={[0, Math.PI, 0]}><Hero /></group>
      </Scene>
      <Passage />
      <p>Each statement casts a ring around the part of the story it covers. Which one states the <b>main idea</b>?</p>
      <div className="stack">{RINGS.map((r, i) => <button key={i} className={'opt' + (s === i ? ' on' : '')} onClick={() => cast(i)}>{r.t}</button>)}</div>
      <Say note={R ? { t: R.why, k: s === 2 ? 'good' : 'bad' } : { t: 'Cast a few. The wrong rings teach as much as the right one.', k: 'hint' }} /><Help k="ring" off={s === 2} />
      <p className="tally">{seen.length} of 4 rings cast</p>
    </>
  )
}

const P = <Passage open />
const qs: Omit<Question, 'passage'>[] = [
  { id: 'r1', skill: 'Main idea', stem: 'Which statement best describes the passage as a whole?', choices: ['A keeper gradually comes to rely on something other than her instruments.', 'A keeper rescues three boats by repairing a faulty barometer.', 'A stray cat struggles to survive a winter by the sea.', 'Modern equipment cannot be trusted in dangerous weather.'], answer: 0,
    why: ['It covers all four paragraphs, from trusting brass to moving her chair for the cat.', 'She never repairs anything. One false detail sinks a choice.', 'The cat’s survival is a small part of paragraph 2 only.', 'Too broad. One wrong reading does not become a rule about all equipment.'] },
  { id: 'r2', skill: 'Details and evidence', stem: 'Which detail most strongly suggests that Ines’s habits had begun to change before the storm?', choices: ['She lit the lamp two hours early.', 'She had not polished the barometer for two Sundays.', 'She tapped the barometer.', 'She did not name the cat.'], answer: 1,
    why: ['That happens on the night of the storm, not before it.', 'Paragraph 1 says she polished it every Sunday, so skipping two shows the change.', 'Tapping it shows that she still consults it.', 'This happens in October and shows distance, not change.'] },
  { id: 'r3', skill: 'Inference', stem: 'It can reasonably be inferred that Ines says “I have good instruments” in order to:', choices: ['boast to the captains about her new equipment.', 'complain that the barometer had failed.', 'answer truthfully without explaining the cat’s part.', 'persuade the captains to buy barometers.'], answer: 2,
    why: ['Nothing in the passage is new equipment.', 'The remark is praise, not complaint.', 'Her next act is to give the cat the sun, so she is counting it among her instruments without saying so.', 'The captains asked how she knew. Nobody mentions buying anything.'] },
  { id: 'r4', skill: 'Words in context', stem: 'As it is used in paragraph 3, the word “promised” most nearly means:', choices: ['swore an oath.', 'agreed.', 'indicated.', 'hoped.'], answer: 2,
    why: ['That is a common meaning, but a barometer cannot swear.', 'Nobody has asked the barometer for anything.', 'Swap it in: “Fair, it indicated.” The dial shows fair weather.', 'A dial shows a reading. It does not wish for one.'] },
  { id: 'r5', skill: 'Purpose', stem: 'The main purpose of the father’s saying in paragraph 1 is to:', choices: ['show that he disliked cats.', 'state a belief that later events will challenge.', 'explain how a barometer works.', 'prove that instruments are always accurate.'], answer: 1,
    why: ['The saying is about trusting dials. Disliking cats goes beyond the text.', '“A dial cannot tell a lie” is exactly what the storm disproves.', 'It says nothing about how one works.', 'A saying is not proof, and the story shows the opposite.'] },
  { id: 'r6', skill: 'Sequence', stem: 'According to the passage, which of these happened last?', choices: ['Ines bought a second bowl.', 'The cat faced the western glass.', 'The squall arrived.', 'The barometer stood high and steady.'], answer: 2,
    why: ['This was in October.', 'This was before she lit the lamp.', 'It came “before nine,” after the lamp was lit.', 'This opens the scene on the last night of November.'] },
  { id: 'r7', skill: 'Inference', stem: 'The detail that Ines “bought a second bowl” mainly suggests that she:', choices: ['expected another cat to arrive.', 'was careless with money.', 'intended the cat to stay despite what she said.', 'planned to give the bowl to the captains.'], answer: 2,
    why: ['Only one cat is ever mentioned.', 'One bowl does not support that.', 'She calls it temporary, but the purchase says otherwise.', 'The captains do not appear until the last paragraph.'] },
]

export const reading: Module = {
  id: 'reading', section: 'Reading', shrine: 'The Whispering Library', topic: 'purpose, proof and how far to infer',
  guide: { name: 'Cocoa', coat: 'chocolate' },
  greeting: 'These stones hold one short story. We will walk through it four times, and each time you will see something you missed.',
  boss: { id: 'moth', name: 'The Inkmoth', taunt: 'I feed on half-remembered lines. You did look back at the text, did you not?' },
  relic: { name: 'Lantern Eye', gives: 'It reveals hidden moonfish all over the island.', how: 'Look for violet glimmers that were not there before.' },
  theme: { top: '#3a2f86', low: '#e3a9c9', ground: '#6f6a9e', rim: '#504a78', accent: '#c8a6ff', sun: '#ffe1d0' },
  format: 'ACT Reading: 36 questions in 40 minutes, about 67 seconds each, including reading time.', pace: 67,
  steps: [
    { id: 'jobs', name: 'Four Stones', hook: 'Good readers remember what each paragraph does, not everything it says. What does each stone do?', Play: Jobs,
      rule: { title: 'Read for jobs', body: 'After each paragraph, give it a job in a few words: sets up, complicates, turns, reveals. You will know where to look when a question sends you back.',
        example: 'Words such as but, yet, still and then often mark the paragraph where the passage turns.', trap: 'Trying to memorize details on the first read. You can always go back for details.' } },
    { id: 'proof', name: 'Chains of Proof', hook: 'Three claims float loose. Can you find the exact words that hold each one down?', Play: Evidence,
      rule: { title: 'Point to the words', body: 'The right answer can always be chained to specific words in the passage. If you cannot point to a line, let the choice go.',
        example: 'Before choosing, put a finger on the sentence that proves it.', trap: 'A true statement that answers a different question. It must be true and prove this claim.' } },
    { id: 'leap', name: 'The Inference Leap', hook: 'An inference is a jump away from the text. How far can you go before the stone sinks?', Play: Leaps,
      rule: { title: 'Small leaps hold', body: 'An inference is something the passage does not say but does support. Pick the choice that needs the shortest jump.',
        example: '“It can reasonably be inferred” means the proof is there, just not in the same words.', trap: 'Choices that could be true in real life. Predictions and other people’s private thoughts usually sink.' } },
    { id: 'ring', name: 'The Fitting Ring', hook: 'Can one sentence hold the whole story, with nothing left out and nothing extra?', Play: Rings,
      rule: { title: 'Main idea: the ring must fit', body: 'Too narrow covers one paragraph. Too broad makes claims beyond the passage. The main idea holds every paragraph and stops there.',
        example: 'Test a choice against the first and last paragraphs. The right one fits both.', trap: 'A choice that is accurate but only covers one paragraph. Being true does not make it the main idea.' } },
  ],
  questions: qs.map(q => ({ ...q, passage: P })) as Question[],
}
