import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, Tablet } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: slash away the vines that hide the subject ---------- */
// '/' separates pieces. A piece starting with * is cuttable; one starting with ! is the subject.
const VINES = [
  { s: '!The box/*of old maps', v: ['is', 'are'], a: 0, end: 'heavy.', why: 'Box is. The maps were only describing it.' },
  { s: '!The paw prints/*near the frozen gate', v: ['leads', 'lead'], a: 1, end: 'north.', why: 'Prints lead. “Gate” sat closest to the verb, but it was never the subject.' },
  { s: '!Each/*of the seven guardians', v: ['has', 'have'], a: 0, end: 'a key.', why: 'Each has. “Each” means one at a time, however large the crowd behind it.' },
  { s: '!The captain/*, along with her sailors,/*from the northern isles', v: ['waits', 'wait'], a: 0, end: 'below.', why: 'The captain waits. “Along with” adds company but does not make the subject plural.' },
  { s: '*Behind the waterfalls/!a narrow cave', v: ['hides', 'hide'], a: 0, end: 'a shrine.', why: 'A cave hides. Here the vine grew at the front.' },
]
function Slash({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [cut, setCut] = useState<number[]>([]), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const V = VINES[i], parts = V.s.split('/'), need = parts.filter(p => p[0] === '*').length, clear = cut.length === need, done = won > i
  const slash = (j: number) => {
    if (cut.includes(j)) return
    if (parts[j][0] === '!') { sfx('bad'); setNote({ t: 'Your claws bounce off. That is the subject, and the sentence needs it.', k: 'bad' }); return }
    sfx('dash'); setCut([...cut, j]); setNote(cut.length + 1 === need ? { t: 'Only the subject is left facing the verb. Which one agrees?', k: 'good' } : null)
  }
  const verb = (k: number) => {
    if (k === V.a) { sfx('good'); setWon(i + 1); setNote({ t: V.why, k: 'good' }); if (i === VINES.length - 1 && !solved) solve() }
    else { sfx('bad'); setNote({ t: `Say it aloud: “${parts.find(p => p[0] === '!')!.slice(1)} ${V.v[k]}.” Try the other one.`, k: 'bad' }) }
  }
  let y = 5.4
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12]} look={[0, 3, 0]} wide={11} burst={won} burstAt={[0, 2.4, 0.6]}>
        <M a={[8, 0.3, 0.4]} c={theme.rim} p={[0, 6.4, -0.2]} o={0.04} />{[-1, 1].map(k => <M key={k} g="cyl" a={[0.2, 0.3, 6.4, 8]} c={theme.rim} p={[k * 4, 3.2, -0.3]} o={0.04} flat />)}
        {parts.map((p, j) => {
          const t = p.slice(1), gone = cut.includes(j), subj = p[0] === '!', w = Math.max(2.6, t.length * 0.24 + 0.7), at = y; if (!gone) y -= 1.25
          return (
            <Move key={i + '-' + j} p={gone ? [j % 2 ? 4.6 : -4.6, -4, 2] : [0, at, 0]} r={gone ? [1, 0.4, 2] : [0, 0, 0]} k={gone ? 2.4 : 5}>
              {[-0.42, 0.42].map(x => <M key={x} g="cyl" a={[0.05, 0.05, 1, 6]} c="#5f9a4a" p={[x * w, 0.8, -0.05]} />)}
              <Tablet text={t} w={w} h={0.9} max={0.48} c={subj && clear ? theme.accent : '#5f8f55'} ink={subj && clear ? '#22182c' : undefined} onClick={done ? undefined : e => { e.stopPropagation(); slash(j) }} />
              {!(subj && clear) && [-0.5, -0.2, 0.15, 0.45].map((x, k) => <M key={k} g="ball" a={[0.2, 8, 6]} c={k % 2 ? '#7ec25a' : '#4f9a4a'} p={[x * w, k % 2 ? 0.5 : -0.48, 0.18]} s={[1, 0.45, 0.6]} r={[0, 0, k]} />)}
            </Move>
          )
        })}
        <Move p={[0, clear ? 2.7 : 1.4, 0.2]}><Tablet text={done ? V.v[V.a] : 'verb?'} w={2.2} h={0.9} max={0.56} c={done ? theme.accent : '#caa04a'} ink="#22182c" /></Move>
        <group position={[-2.6, 0, 2]} rotation={[0, 2.6, 0]}><Hero /></group>
      </Scene>
      <p>Extra phrases have grown over this sentence like vines. Tap each vine to slash it. Leave the subject standing.</p>
      <div className="line">{parts.map((p, j) => <button key={i + '' + j} className={'word vine' + (cut.includes(j) ? ' off' : '')} disabled={done} onClick={() => slash(j)}>{p.slice(1).replace(/^,\s*|,$/g, '')}</button>)}<span><mark>{done ? V.v[V.a] : '?'}</mark> {V.end}</span></div>
      {clear && !done && <div className="row">{V.v.map((v, k) => <button key={v} className="btn" onClick={() => verb(k)}>{v}</button>)}</div>}
      <Say note={note ?? { t: 'Of, near, along with, behind: words like these start a vine.', k: 'hint' }} /><Help k="slash" at={i} off={done} /><Tally have={won} of={5} what="sentences cleared" />
      {done && i < VINES.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setCut([]); setNote(null) }}>Next sentence</button>}
    </>
  )
}

/* ---------- Chamber 2: a live sorting belt ---------- */
const MAIL: { s: string; o: string[]; a: number; why: string }[] = [
  { s: 'The cat licked ___ paw.', o: ['its', 'it’s'], a: 0, why: '“It is paw” makes no sense, so no apostrophe.' },
  { s: '___ too cold to swim.', o: ['Its', 'It’s'], a: 1, why: '“It is too cold” works, so it’s.' },
  { s: 'The twins forgot ___ map.', o: ['their', 'there', 'they’re'], a: 0, why: 'The map belongs to them: their.' },
  { s: '___ waiting by the gate.', o: ['Their', 'There', 'They’re'], a: 2, why: '“They are waiting” works, so they’re.' },
  { s: 'One ___ tail was striped.', o: ['cats', 'cat’s', 'cats’'], a: 1, why: 'One cat owns the tail: cat’s.' },
  { s: 'All six ___ tails were striped.', o: ['cats', 'cat’s', 'cats’'], a: 2, why: 'Six cats own the tails. The apostrophe goes after the s.' },
  { s: 'Three ___ slept in the sun.', o: ['cats', 'cat’s', 'cats’'], a: 0, why: 'Nothing is owned here. It is only a plural.' },
  { s: 'She knew ___ cape it was.', o: ['whose', 'who’s'], a: 0, why: '“Who is cape” fails, so whose.' },
  { s: '___ climbing the tower?', o: ['Whose', 'Who’s'], a: 1, why: '“Who is climbing” works, so who’s.' },
]
function Belt({ gap, stop, n }: { gap: React.RefObject<number>; stop: boolean; n: number }) {
  const box = useRef<THREE.Group>(null!)
  useEffect(() => { gap.current = 0 }, [n, gap])
  useFrame((_, dt) => { if (!stop) gap.current = Math.min(1, gap.current + Math.min(dt, 0.05) / 11); box.current.position.x = -4.6 + gap.current * 7.4; box.current.position.y = 1.55 + Math.abs(Math.sin(gap.current * 60)) * 0.03 })
  return <group ref={box}><M g="rbox" a={[1.3, 0.9, 1, 3, 0.08]} c="#d9a45f" o={0.04} /><M a={[0.2, 0.92, 1.02]} c="#c8553d" /><M a={[1.32, 0.92, 0.2]} c="#c8553d" /></group>
}
function Post({ theme, solved, solve }: PlayProps) {
  const [line, setLine] = useState(MAIL.map((_, i) => i)), [n, setN] = useState(0), [note, setNote] = useState<Note>(null), [pick, setPick] = useState<number | null>(null), [ok, setOk] = useState(0), [quick, setQuick] = useState(0)
  const gap = useRef(0), L = MAIL[line[0]] ?? MAIL[0], over = line.length === 0
  const route = (k: number) => {
    const right = k === L.a, fast = gap.current < 0.75
    setPick(k); setNote({ t: <>{right ? (fast ? 'Express delivery. ' : 'Delivered. ') : 'Returned to sender. This parcel will come round again. '}{L.why}</>, k: right ? 'good' : 'bad' })
    sfx(right ? 'good' : 'bad'); if (right) { setOk(o => o + 1); if (fast) setQuick(q => q + 1) }
  }
  const next = () => {
    const right = pick === L.a, rest = line.slice(1), q = right ? rest : [...rest, line[0]]
    setLine(q); setN(n + 1); setPick(null); setNote(null); sfx('tap')
    if (!q.length && !solved) solve()
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4.6, 12]} look={[0, 1.9, 0]} wide={12.5} burst={ok} burstAt={[3.6, 2.4, 0]}>
        <M g="rbox" a={[9, 0.4, 1.6, 2, 0.1]} c="#4a4358" p={[-0.6, 0.85, 0]} o={0.04} />{Array.from({ length: 9 }, (_, i) => <M key={i} g="cyl" a={[0.3, 0.3, 1.5, 12]} c="#8c86a0" p={[-4.6 + i, 0.85, 0]} r={[Math.PI / 2, 0, 0]} />)}{[-4, 2.8].map(x => <M key={x} a={[0.3, 0.7, 1.2]} c="#352f42" p={[x, 0.35, 0]} />)}
        {!over && <Belt gap={gap} stop={pick !== null} n={n} />}
        {(over ? [] : L.o).map((o, k) => { const y = 5 - k * 1.5; return <group key={n + o} position={[4, y, -0.4]} rotation={[0, -0.25, 0]}><M g="rbox" a={[2.5, 1.2, 1, 3, 0.12]} c={pick === k ? (k === L.a ? '#6fc443' : '#d0605a') : '#c8553d'} o={0.045} /><M a={[1.9, 0.14, 0.06]} c="#2b1a22" p={[0, 0.34, 0.5]} /><Sign text={o} w={2.3} h={0.7} max={0.62} position={[0, -0.18, 0.53]} /></group> })}
        <M g="cyl" a={[0.14, 0.14, 5.4, 8]} c={theme.rim} p={[4.1, 2.7, -1]} o={0.03} />
        <group position={[-2.6, 0, 2.2]} rotation={[0, 2.4, 0]}><Hero /></group>
      </Scene>
      <p>Parcels roll in with a word missing. Send each one down the right chute. Beat the end of the belt for an express delivery; a parcel that reaches the end simply waits.</p>
      {!over ? <><p className="claim"><small>{line.length} {line.length === 1 ? 'parcel' : 'parcels'} to go</small>{L.s}</p>
        <Chips label="Send it to" options={L.o.map((t, v) => ({ v, t }))} value={pick} disabled={pick !== null} onPick={route} /></> : <p className="claim">The belt is empty. {quick} of 9 went express.</p>}
      <Say note={note} /><Help k="post" at={line[0] ?? 0} off={over || pick !== null} />{pick !== null && !over && <button className="btn" onClick={next}>{line.length === 1 && pick === L.a ? 'Close the post office' : 'Next parcel'}</button>}
      <Tally have={ok} of={9} what="parcels delivered" />
    </>
  )
}

/* ---------- Chamber 3: a weather vane that points through time ---------- */
const TIMES = ['Past', 'Present', 'Future']
const WINDS = [
  { w: 'Last winter the river froze, and the boats ___ until spring.'.split(' '), clue: [0, 1, 4], t: 0, o: ['wait', 'waited', 'will wait'], a: 1, why: '“Last winter” and “froze” both point to the past, so the boats waited.' },
  { w: 'Every morning the baker opens at six and ___ the ovens.'.split(' '), clue: [0, 1, 4], t: 1, o: ['lights', 'lit', 'had lit'], a: 0, why: '“Every morning” and “opens” describe a habit, so the present tense matches: lights.' },
  { w: 'By the time the bell rang, the thief ___ already.'.split(' '), clue: [0, 2, 5, 9], t: 0, o: ['escapes', 'has escaped', 'had escaped'], a: 2, why: 'Two past events. The earlier one takes “had”: first the escape, then the bell.' },
  { w: 'Since 2019 the choir ___ in this hall every week.'.split(' '), clue: [0, 1, 8, 9], t: 1, o: ['sings', 'has sung', 'had sung'], a: 1, why: '“Since” starts in the past and reaches now. That bridge is “has sung.”' },
]
const bare = (w: string) => w.replace(/[.,]/g, '')
function Vane({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [clue, setClue] = useState<number | null>(null), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const W = WINDS[i], hit = clue !== null && W.clue.includes(clue), done = won > i, turn = hit ? (W.t === 0 ? 0.95 : W.t === 1 ? 0 : -0.95) : 0
  const look = (j: number) => { if (done || hit) return; setClue(j); if (W.clue.includes(j)) { sfx('good'); setNote({ t: `“${bare(W.w[j])}” swings the vane to the ${TIMES[W.t].toLowerCase()}. Which verb fits?`, k: 'good' }) } else { sfx('bad'); setNote({ t: `“${bare(W.w[j])}” could belong to any time. Find a word that tells you when.`, k: 'bad' }) } }
  const verb = (k: number) => { if (k === W.a) { sfx('good'); setWon(i + 1); setNote({ t: W.why, k: 'good' }); if (i === WINDS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: `Read it back: “${W.w.map(w => /_/.test(w) ? W.o[k] : w).join(' ')}” The vane shudders. ${['Which form shows it is over?', 'Which form shows it still happens today?'][W.t]}`, k: 'bad' }) } }
  return (
    <>
      <Scene theme={theme} at={[0, 5.2, 12]} look={[0, 2.2, 0]} wide={14} burst={won} burstAt={[0, 4.2, -1.6]}>
        {TIMES.map((t, k) => { const x = (k - 1) * 4, on = hit && W.t === k; return <group key={t} position={[x, 0, k === 1 ? 2 : 1]}><M g="cyl" a={[1.3, 1.6, 0.7 + k * 0.35, 9]} c={on ? theme.accent : ['#8a6f9a', '#7f8fc0', '#6fa7b8'][k]} p={[0, 0.35 + k * 0.17, 0]} o={0.04} flat /><Sign text={t} w={2.6} h={0.8} max={0.7} font="display" position={[0, 0.5 + k * 0.17, 1.65]} /></group> })}
        <M g="cyl" a={[0.12, 0.2, 3.6, 8]} c="#5a4a68" p={[0, 1.8, -1.6]} o={0.03} />
        <Move p={[0, 3.7, -1.6]} r={[0, Math.PI - turn, 0]} k={2.5}>
          <M g="cyl" a={[0.09, 0.09, 2.8, 8]} c="#ffd257" p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} o={0.02} /><M g="cone" a={[0.36, 0.8, 4]} c="#ffd257" p={[0, 0, -1.7]} r={[-Math.PI / 2, 0, 0]} o={0.03} /><M a={[0.06, 0.8, 0.9]} c="#ffd257" p={[0, 0, 1.4]} o={0.02} />
          <group position={[0, 0.1, 0]} rotation={[0, Math.PI, 0]} scale={0.8}><Hero /></group>
        </Move>
      </Scene>
      <p>First tap a word that tells you <b>when</b>. The vane will turn. Then choose the verb that agrees with it.</p>
      <div className="line pickline">{W.w.map((w, j) => /_/.test(w) ? <mark key={j}>{done ? W.o[W.a] : '?'}</mark> : <button key={j} className={'plain' + (clue === j ? (hit ? ' ok' : ' no') : '')} disabled={done || hit} onClick={() => look(j)}>{w}</button>)}</div>
      {hit && !done && <div className="row">{W.o.map((o, k) => <button key={o} className="btn" onClick={() => verb(k)}>{o}</button>)}</div>}
      <Say note={note} /><Help k="vane" at={i} off={done} /><Tally have={won} of={4} what="winds read" />
      {done && i < WINDS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setClue(null); setNote(null) }}>Next wind</button>}
    </>
  )
}

export const english2: Module = {
  id: 'english', hall: 'english2', section: 'English', shrine: 'Hall of Echoes', topic: 'words that must agree with each other',
  guide: { name: 'Sable', coat: 'seal' },
  greeting: 'In this hall every word calls out and waits for its match. If the wrong word answers, the echo comes back sour.',
  boss: { id: 'bell', name: 'The Cracked Bell', taunt: 'Each of us are ringing. Or is ringing? You hesitated.' },
  relic: { name: 'Pepper the kitten', gives: 'A seal point kitten who was trapped in the bell. She will follow you around the island.', how: 'Go outside and see who is waiting.', kitten: 'seal' },
  theme: { top: '#46338f', low: '#f0b8d2', ground: '#9a86c4', rim: '#6b5a94', accent: '#ffd36b', sun: '#ffe6d8', air: 'petals' },
  format: 'Agreement, apostrophes and verb tense appear in nearly every ACT English passage.', pace: 42,
  steps: [
    { id: 'slash', name: 'Slash the Vines', hook: 'The box of old maps is heavy, or are heavy? What is the verb really listening to?', Play: Slash,
      rule: { title: 'Cut to the subject', body: 'Cross out everything between the subject and the verb: of, near, with, along with, and anything inside commas. Then match the verb to what remains.', example: 'Each, every, either, neither, everyone and anybody are singular.', trap: 'The noun right before the verb. It is placed there to mislead you.' } },
    { id: 'post', name: 'The Night Post', hook: 'One tiny mark decides where each parcel goes. Can you route it before the belt runs out?', Play: Post,
      rule: { title: 'Say it in full', body: 'It’s, they’re and who’s are short for it is, they are and who is. If the long form sounds wrong, use its, their or whose. For owners, find the owner first and put the apostrophe right after it.', example: 'One cat’s tail. Six cats’ tails. Three cats slept.', trap: 'Its’ is not a word. If it is in a choice, cross that choice out.' } },
    { id: 'vane', name: 'The Time Vane', hook: 'Verbs show when things happen. What tells the verb?', Play: Vane,
      rule: { title: 'Find the time clue', body: 'Other verbs and time words in the sentence set the tense. Match them unless the time really changes.', example: 'Had + verb: the earlier of two past events. Has + verb: began in the past and still true.', trap: 'Choosing the longest verb because it sounds formal. Simple tenses are right far more often.' } },
  ],
  questions: [
    { id: 'eb1', skill: 'Subject and verb', stem: <>The collection of glass beetles <u>are displayed</u> beside the window.</>, choices: ['NO CHANGE', 'is displayed', 'were displayed', 'have been displayed'], answer: 1, why: ['“Beetles” is not the subject. Cut “of glass beetles.”', 'Collection is displayed. Singular subject, singular verb.', '“Were” is plural too.', '“Have” is plural too.'] },
    { id: 'eb2', skill: 'Apostrophes', stem: <>The museum changed <u>it’s</u> opening hours in March.</>, choices: ['NO CHANGE', 'its’', 'its', 'their'], answer: 2, why: ['“It is opening hours” does not work.', '“Its’” is never a word.', 'The hours belong to the museum: its.', 'A museum is one thing, so it takes “its.”'] },
    { id: 'eb3', skill: 'Verb tense', stem: <>When the lights went out, the audience <u>gasps</u> and then began to laugh.</>, choices: ['NO CHANGE', 'gasped', 'will gasp', 'has gasped'], answer: 1, why: ['“Went” and “began” are past, so this must be too.', 'Went, gasped, began: all three match.', 'Nothing here is in the future.', '“Has gasped” reaches into now, but the story is over.'] },
    { id: 'eb4', skill: 'Pronouns', stem: <>Every volunteer on the girls’ softball team brought <u>their</u> own glove, and the coach thanked Maya and <u>I</u>. Which change must be made to the second underlined word?</>, choices: ['NO CHANGE', 'Change “I” to “me.”', 'Change “I” to “myself.”', 'Change “I” to “we.”'], answer: 1, why: ['Take Maya out: “thanked I” is wrong.', 'Take Maya out: “thanked me.” That is the test.', '“Myself” needs “I” as the subject of the same verb.', '“Thanked we” fails the same test.'] },
    { id: 'eb5', skill: 'Apostrophes', stem: <>Both <u>sister’s</u> bicycles were stolen from the same porch.</>, choices: ['NO CHANGE', 'sisters', 'sisters’s', 'sisters’'], answer: 3, why: ['That is one sister, but the sentence says both.', 'The bicycles belong to the sisters, so an apostrophe is needed.', 'A plural ending in s takes only the apostrophe.', 'Two sisters own them, so the mark follows the s.'] },
    { id: 'eb6', skill: 'Subject and verb', stem: <>Neither the maps nor the compass <u>were</u> any use in the fog.</>, choices: ['NO CHANGE', 'are', 'was', 'have been'], answer: 2, why: ['With neither…nor, match the nearer subject: compass.', '“Are” is plural and present.', 'The compass was. The nearer subject decides.', '“Have” is plural.'] },
    { id: 'eb7', skill: 'Verb tense', stem: <>By the time the rescue boat arrived, the sailors <u>swim</u> to shore.</>, choices: ['NO CHANGE', 'have swum', 'had swum', 'will have swum'], answer: 2, why: ['The rest of the sentence is in the past.', '“Have swum” is tied to the present.', 'The swim was finished before the boat arrived, so it takes “had.”', 'Nothing here is in the future.'] },
  ],
}
