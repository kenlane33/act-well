import { useState } from 'react'
import { Hero, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: a tug of war that is won by giving a little rope ---------- */
type Line = { t: string; ok?: boolean; why: string }
const PULLS: { says: string; first: Line[]; then: Line[] }[] = [
  { says: 'A later bell cannot work. Parents have to leave for their jobs.',
    first: [{ t: 'That is a silly worry,', why: 'The crowd winces and grabs their end of the rope. An insult makes a reader take the other side.' }, { t: 'A later bell would upset some families’ mornings,', ok: true, why: 'Your rival blinks. You admitted the part that is true, and they stopped pulling.' }, { t: 'Sleep is important for health,', why: 'True, but it is not an answer. The rope keeps sliding, because their point is still standing.' }],
    then: [{ t: 'so perhaps nothing should change.', why: 'You let go of the rope! Granting a point is not the same as giving up yours.' }, { t: 'but a later bell is still better.', why: 'That repeats your view with no reason. What makes the worry smaller?' }, { t: 'but schools can open the doors early and start lessons late.', ok: true, why: 'Granted, then answered with a way round it. That is a whole counterargument in one sentence.' }] },
  { says: 'Sports practice would end in the dark.',
    first: [{ t: 'Practice would indeed finish later,', ok: true, why: 'Fair, and short. You keep your footing.' }, { t: 'Nobody really cares about sports,', why: 'Half the crowd plays something. They pull against you now.' }, { t: 'There are many opinions about this,', why: 'That says nothing, so nothing holds the rope.' }],
    then: [{ t: 'yet sports are a lot of fun.', why: 'Pleasant, but it helps neither side. Answer the lost daylight.' }, { t: 'yet a rested team needs less time to learn the same play.', ok: true, why: 'You turned their own example into support for your side. Strong pull.' }, { t: 'and that is a serious problem.', why: 'Now you are pulling for them.' }] },
  { says: 'Teenagers will only stay up an hour later.',
    first: [{ t: 'Schools have had bells for centuries,', why: 'A fact, but about something else.' }, { t: 'Adults always say that,', why: 'That attacks the speaker and leaves the point alone.' }, { t: 'Some students certainly would,', ok: true, why: '“Some” is honest, and it is also a limit. It leaves room for everyone else.' }],
    then: [{ t: 'but they would lose nothing, while the rest gained an hour.', ok: true, why: '“Some” became the hinge of the whole answer. The rope is yours.' }, { t: 'but that is wrong.', why: 'You just agreed that it happens. Say why it does not matter much.' }, { t: 'so the extra hour is pointless.', why: 'That hands over the rope.' }] },
]
function Tug({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [a, setA] = useState<number | null>(null), [b, setB] = useState<number | null>(null), [x, setX] = useState(-0.6), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const P = PULLS[i], done = won > i, held = a !== null && !!P.first[a].ok
  const pick = (n: number, second: boolean) => {
    const L = (second ? P.then : P.first)[n]; (second ? setB : setA)(n); setNote({ t: L.why, k: L.ok ? 'good' : 'bad' })
    if (!L.ok) { sfx('bad'); setX(v => Math.max(-2, v - 0.6)); return }
    sfx(second ? 'good' : 'place'); setX(second ? 2 : 0.3)
    if (second) { setWon(i + 1); if (i === PULLS.length - 1 && !solved) solve() }
  }
  const opts = (L: Line[], v: number | null, second: boolean, off: boolean) => <div className="stack">{L.map((o, n) => <button key={o.t} className={'opt' + (v === n ? ' on' : '')} disabled={off} onClick={() => pick(n, second)}>{o.t}</button>)}</div>
  return (
    <>
      <Scene theme={theme} at={[0, 3, 10]} look={[0, 1.3, 0]} wide={8.8} burst={won} burstAt={[-2.5, 2, 0.5]}>
        <M g="rbox" a={[0.16, 0.05, 2.6, 1, 0.02]} c="#fff1d4" p={[0, 0.05, 0.4]} />{[-1.1, 1.1].map(q => <M key={q} g="rbox" a={[0.12, 0.05, 2, 1, 0.02]} c={q < 0 ? '#ffb84d' : '#8fb6ff'} glow={1.2} p={[q, 0.05, 0.4]} />)}
        <Move p={[-x * 0.55, 0, 0]} k={4}>
          <M g="cyl" a={[0.07, 0.07, 6.6, 10]} c="#e8c890" p={[0, 0.82, 0.62]} r={[0, 0, Math.PI / 2]} o={0.02} /><M g="cone" a={[0.26, 0.6, 4]} c="#ff5f5f" p={[0, 0.5, 0.62]} r={[Math.PI, 0, 0]} o={0.03} />
          <group position={[-2.1, 0, 0.2]} rotation={[0, Math.PI / 2, 0.16]}><Hero /></group>{[-3.2].map(q => <group key={q} position={[q, 0, 0]} rotation={[0, Math.PI / 2, 0.1]} scale={0.8}><Hero coat="flame" cape="#ff9a3c" hat="none" /></group>)}
          <group position={[2.1, 0, 0.2]} rotation={[0, -Math.PI / 2, -0.16]}><Hero coat="blue" cape="#5a6ec8" hat="none" /></group><group position={[3.2, 0, 0]} rotation={[0, -Math.PI / 2, -0.1]} scale={0.8}><Hero coat="lilac" cape="#5a6ec8" hat="none" /></group>
        </Move>
      </Scene>
      <p className="claim"><small>You argue that school should start an hour later. Rival {i + 1} of 3 says:</small>“{P.says}”</p>
      <p>{held ? 'Now turn the rope around.' : 'How do you begin your answer?'}</p>
      {!held ? opts(P.first, a, false, false) : <><p className="formula">{P.first[a!].t} {b !== null && P.then[b].ok ? <b>{P.then[b].t}</b> : '…'}</p>{!done && opts(P.then, b, true, false)}</>}
      <Say note={note} /><Help k="tug" at={i} off={done} /><Tally have={won} of={3} what="ropes won" />
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setA(null); setB(null); setX(-0.6); setNote(null) }}>Next rival</button>}
    </>
  )
}

/* ---------- Chamber 2: focus the glass until the detail proves something ---------- */
const VIEWS: { claim: string; best: number; at: [string, string][] }[] = [
  { claim: 'A later start helps students learn.', best: 3, at: [
    ['Sleep matters to everybody.', 'From this far away you can see everything, and nothing in particular. Who would disagree?'],
    ['Many students are tired in the morning.', 'Closer. But “many” and “tired” are still a crowd. Find one face.'],
    ['My friend Dana is tired at school.', 'A person, but no event yet. What happened to Dana?'],
    ['Dana fell asleep in chemistry twice last week and failed the quiz on what she had missed.', 'One person, one event, and a result that touches learning. This proves something.'],
    ['Dana’s desk is third from the window, with a blue chair.', 'Too close. It is exact, but it proves nothing about sleep or learning.']] },
  { claim: 'A later start makes the roads safer.', best: 3, at: [
    ['Safety is always important.', 'Every reader already agrees. That is a sign that it says nothing.'],
    ['Tired people can have accidents.', 'It is on the topic, but it could be about anyone, anywhere.'],
    ['Some students drive when they are tired.', 'Good direction. Show it happening once.'],
    ['One dark morning my brother nodded off at a red light and woke to the horns behind him.', 'We can see the danger, and the cause is lack of sleep. That is evidence.'],
    ['My brother’s car is silver, with a cracked mirror and a pine air freshener.', 'Vivid, but the air freshener is not on your side of the argument.']] },
  { claim: 'A later start would help families.', best: 2, at: [
    ['Families are the heart of every community.', 'A lovely thought for a card. It does not mention mornings at all.'],
    ['Mornings can be hard for families.', 'On the topic, but blurry. Whose morning? Hard in what way?'],
    ['My mother drives three children to three schools before six. With a later bell, two of us could take the bus.', 'A real morning, and exactly what would change. You may stop here. More detail would not help.'],
    ['My mother’s alarm plays a song about rain at five each day.', 'You have gone past it. The hour matters. The song does not.'],
    ['The song has two verses and a whistling part.', 'Now nobody remembers what you were arguing.']] },
]
const CLASS: V3[] = [[-3.4, 0, -3], [-1.2, 0, -3.2], [1.2, 0, -3.2], [3.4, 0, -3], [-4, 0, -0.8], [-2, 0, -0.6], [2, 0, -0.6], [4, 0, -0.8]]
const Desk = () => <><M g="rbox" a={[1.3, 0.12, 0.6, 1, 0.04]} c="#a06a42" p={[0, 0.62, 0.85]} o={0.025} />{[-0.52, 0.52].map(x => <M key={x} g="cyl" a={[0.05, 0.05, 0.6, 8]} c="#6b4630" p={[x, 0.3, 0.85]} />)}</>
function Lens({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [z, setZ] = useState(0), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const V = VIEWS[i], done = won > i, s = [0.55, 0.8, 1.15, 1.6, 3.4][z]
  const use = () => {
    if (z === V.best) { sfx('good'); setWon(i + 1); setNote({ t: V.at[z][1], k: 'good' }); if (i === VIEWS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: V.at[z][1], k: 'bad' }) }
  }
  return (
    <>
      <Scene theme={theme} at={[0, 3.4, 11]} look={[0, 1.7, 0]} wide={9.5} burst={won} burstAt={[0, 2, 1]}>
        <Move p={[0, z === 4 ? -2.6 : 0.1, z === 4 ? -1.5 : 0]} s={s} k={4}>
          <Sitter coat="chocolate" /><Desk /><M g="rbox" a={[0.4, 0.03, 0.5, 1, 0.01]} c="#fff6e4" p={[0.1, 0.7, 0.85]} />
          {CLASS.map((p, k) => <group key={k} position={p}><Sitter coat={(['seal', 'blue', 'lilac', 'flame'] as const)[k % 4]} /><Desk /></group>)}
        </Move>
        <group position={[0, 2.2, 3.4]}><M g="torus" a={[2.35, 0.16, 10, 48]} c="#d69a3e" o={0.03} /><M g="torus" a={[2.12, 0.05, 8, 48]} c={done ? '#fff3a0' : theme.accent} glow={done ? 1.8 : 1.1} /><M g="cyl" a={[0.14, 0.18, 1.6, 10]} c="#8a5638" p={[0, -3.1, 0]} /></group>
      </Scene>
      <p className="claim"><small>Your claim, {i + 1} of 3</small>{V.claim}</p>
      <Dial id="lens" label="Focus" value={z + 1} min={1} max={5} show={['far away', 'nearer', 'near', 'close', 'very close'][z]} disabled={done} onChange={n => { setZ(n - 1); setNote(null) }} />
      <p className="formula" style={{ minHeight: '4.6em' }}>“{V.at[z][0]}”</p>
      {!done && <button className="btn" onClick={use}>Use this as evidence</button>}
      <Say note={note} /><Help k="lens" at={i} off={done} /><Tally have={won} of={3} what="claims supported" />
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setZ(0); setNote(null) }}>Next claim</button>}
    </>
  )
}

/* ---------- Chamber 3: sit in the scorer's chair ---------- */
const DOMAINS = ['Ideas', 'Support', 'Order', 'Language'] as const
const FULL = ['Ideas and Analysis', 'Development and Support', 'Organization', 'Language Use']
const PAPERS: { text: string; low: number; nudge: string; fixes: [string, string][]; ok: number; why: string }[] = [
  { text: 'A later start would help students. It would be very good for them. They would feel better in many ways, and it would improve their lives a great deal.', low: 1, nudge: 'The view is clear and the sentences are clean. But what does any of them prove?', ok: 1,
    fixes: [['Say “extremely good” instead of “very good.”', 'Louder is not stronger. The reader still has no case to look at.'], ['Replace the last two sentences with one real case and what it shows.', ''], ['Add a sentence saying the topic is important.', 'That adds words, not support.']], why: 'Three sentences made one claim three times. A case, and what it proves, lifts Development and Support.' },
  { text: 'Rested students learn more. Also, buses cost money. A rested driver is a safer driver. When students learn more, their grades rise.', low: 2, nudge: 'Each sentence is fine alone. Read only the topics: learning, buses, driving, learning.', ok: 2,
    fixes: [['Begin every sentence with a transition.', '“Also” is already there, and it did not help. Words cannot join ideas that do not belong together.'], ['Cut the sentence about grades.', 'That one belongs. It finishes the first idea.'], ['Join the two learning sentences, and give buses and driving their own paragraphs.', '']], why: 'One idea per paragraph, and each idea finished before the next begins. That is Organization.' },
  { text: 'Due to the fact that students are in a state of tiredness, the learning that is done by them is not as good as the learning that could be done.', low: 3, nudge: 'There is a good idea in here. How many words is it buried under?', ok: 0,
    fixes: [['Tired students learn less than they could.', ''], ['Owing to their tiredness, the learning done by students is of a lower quality.', 'Shorter, but the students are still not doing anything. Make them the subject.'], ['Students are tired, and learning, and it is not good.', 'Now the link between the two ideas is gone.']], why: 'Thirty words became seven. Someone does something: that is what Language Use rewards.' },
  { text: 'Some people want school to start later, because sleep helps learning. Others want the early bell, because parents work. Both sides have good reasons, and it depends on the person.', low: 0, nudge: 'It is orderly, correct and even gives reasons. But what does the writer think?', ok: 1,
    fixes: [['Add a third group of people and their reasons.', 'More views to report, and still none that is yours.'], ['Take a side, and say why its reasons outweigh the other’s.', ''], ['Say “in my opinion” at the start.', 'The words are there, but there is no opinion after them.']], why: 'Reporting views is not analysis. Weighing them against each other is, and it needs a position of your own.' },
]
function Judge({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [d, setD] = useState<number | null>(null), [f, setF] = useState<number | null>(null), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const P = PAPERS[i], done = won > i, found = d === P.low
  const name = (n: number) => { setD(n); if (n === P.low) { sfx('place'); setNote({ t: `Yes, ${FULL[n]} burns lowest. ${P.nudge}`, k: 'good' }) } else { sfx('bad'); setNote({ t: `${FULL[n]} is not the weakest here. ${P.nudge}`, k: 'bad' }) } }
  const mend = (n: number) => { setF(n); if (n === P.ok) { sfx('good'); setWon(i + 1); setNote({ t: P.why, k: 'good' }); if (i === PAPERS.length - 1 && !solved) solve() } else { sfx('bad'); setNote({ t: P.fixes[n][1], k: 'bad' }) } }
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 11.5]} look={[0, 1.7, 0]} wide={10.4} burst={won} burstAt={[(P.low - 1.5) * 2.3, 2.6, 0.4]}>
        {DOMAINS.map((t, n) => { const low = found && n === P.low && !done, big = done ? 1 : low ? 0.4 : 0.85; return <group key={t} position={[(n - 1.5) * 2.3, 0, n % 3 ? -0.4 : 0.2]}>
          <M g="cyl" a={[0.42, 0.6, 1.3, 12]} c="#7a5a68" p={[0, 0.65, 0]} o={0.04} /><M g="cyl" a={[0.85, 0.45, 0.45, 20]} c="#d69a3e" p={[0, 1.45, 0]} o={0.04} />
          <Move p={[0, 1.65, 0]} s={big} k={5}><M g="cone" a={[0.52, 1.7, 14]} c="#ff7a2c" glow={1.4} p={[0, 0.85, 0]} /><M g="cone" a={[0.3, 1.1, 12]} c="#ffe07a" glow={1.8} p={[0, 0.6, 0.3]} /></Move>
          <Sign text={t} w={2.1} h={0.5} max={0.46} position={[0, 0.7, 0.72]} c={low ? '#ff9a8a' : '#fff6e4'} /></group> })}
        <group position={[-4.9, 0, 1.4]} rotation={[0, 0.7, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Paper {i + 1} of 4. You are the scorer.</small>{found ? 'What one change helps it most?' : 'Which part of this paragraph is weakest?'}</p>
      <p className="formula">{P.text}</p>
      {!found ? <Chips label="Lowest score in" options={DOMAINS.map((t, n) => ({ v: n, t }))} value={d} onPick={name} />
        : <div className="stack">{P.fixes.map(([t], n) => <button key={t} className={'opt' + (f === n ? ' on' : '')} disabled={done} onClick={() => mend(n)}>{t}</button>)}</div>}
      <Say note={note} /><Help k="judge" at={i} off={done} /><Tally have={won} of={4} what="papers improved" />
      {done && i < 3 && <button className="btn" onClick={() => { setI(i + 1); setD(null); setF(null); setNote(null) }}>Next paper</button>}
    </>
  )
}

export const writing2: Module = {
  id: 'writing', hall: 'writing2', section: 'Writing', shrine: 'The Court of Embers', topic: 'counterarguments, evidence and scoring',
  guide: { name: 'Cinder', coat: 'flame' }, greeting: 'Anyone can argue with a wall. In this court, somebody argues back. That is when your writing gets good.',
  boss: { id: 'blot', name: 'The Blot', taunt: 'Some say yes. Some say no. It depends. Many things are very important in many ways.' },
  relic: { name: 'Smudge the kitten', gives: 'A lilac point kitten who fell in the inkwell. She will follow you around the island.', how: 'She leaves small, well-organized footprints.', kitten: 'lilac' },
  theme: { top: '#3a1f4e', low: '#ff9a70', ground: '#8f6a62', rim: '#5e4048', accent: '#ffb35c', sun: '#ffd8b0', air: 'cinders' },
  format: 'Two readers score your essay in four areas: ideas, support, organization and language.', pace: 60,
  steps: [
    { id: 'tug', name: 'Tug of Words', hook: 'Pulling harder is losing you the rope. What if you gave a little?', Play: Tug,
      rule: { title: 'Grant it, then turn it', body: 'Name the true part of the other view first. Then show why your position still stands: a way round the problem, a limit on it, or a bigger gain.', example: '“Practice would finish later, yet a rested team needs less time to learn the same play.”', trap: 'Granting without turning gives up your argument. Turning without granting looks as if you did not listen.' } },
    { id: 'lens', name: 'The Focusing Glass', hook: 'Too far and it is a blur. Too close and it is a blue chair. Where does detail become proof?', Play: Lens,
      rule: { title: 'Detail that does a job', body: 'Good evidence is one person or place, one event, and a result that touches your claim. Cut anything exact that proves nothing.', example: '“Dana fell asleep in chemistry twice last week and failed the quiz” supports a claim about learning.', trap: 'Vague words such as many, things, important and in many ways. And colorful details that wander off.' } },
    { id: 'judge', name: 'The Scorer’s Chair', hook: 'You have two minutes and somebody else’s paragraph. What would you mark down?', Play: Judge,
      rule: { title: 'Four fires to feed', body: 'Ideas and Analysis: a position that weighs other views. Development and Support: cases and what they prove. Organization: one idea at a time, in order. Language Use: clear, exact, correct.', example: 'With four minutes left, ask which fire is lowest in your own essay, and feed that one.', trap: 'Polishing the language of a paragraph that proves nothing.' } },
  ],
  questions: [
    { id: 'wb1', skill: 'Counterarguments', stem: 'A writer argues that schools should replace textbooks with tablets. Which sentence answers the worry about cost most effectively?', choices: ['Tablets are the future, and cost should not matter.', 'Tablets do cost more at first, but one device replaces eight books that go out of date.', 'Some people worry about cost.', 'Cost is a serious problem, so textbooks may be better.'], answer: 1, why: ['This waves the worry away without answering it.', 'It grants the true part, then shows why the total is smaller than it looks.', 'This mentions the worry and stops there.', 'This gives up the writer’s own position.'] },
    { id: 'wb2', skill: 'Evidence', stem: 'Which detail best supports the claim that tablets help students who are ill at home?', choices: ['Many students get ill every year.', 'Tablets come in several sizes and colors.', 'Health is more important than anything else.', 'During her month at home, Ana joined each lesson and came back ready for the test.'], answer: 3, why: ['It is about illness, but no tablet appears.', 'This is exact but proves nothing about being ill.', 'Nobody disagrees, and it does not touch the claim.', 'One student, one event, and a result that fits the claim.'] },
    { id: 'wb3', skill: 'Analysis', stem: 'Which sentence analyzes two perspectives instead of only reporting them?', choices: ['Both views want students to focus, but only the second asks what they should focus on.', 'Perspective One likes tablets, and Perspective Two does not.', 'There are three perspectives, and all of them are interesting.', 'Perspective Two is the best one by far.'], answer: 0, why: ['It finds what the views share and exactly where they part.', 'This repeats what the prompt already says.', 'This could be written without reading them.', 'This is a verdict with no reasoning.'] },
    { id: 'wb4', skill: 'Organization', stem: 'A paragraph about cost includes this sentence: “Tablets are also lighter to carry.” What should the writer do?', choices: ['Keep it, since it supports tablets.', 'Move it to the first line of the paragraph.', 'Move it to a paragraph about daily use.', 'Add “in addition” before it.'], answer: 2, why: ['It supports the essay, but not this paragraph.', 'Then the paragraph would open on the wrong idea.', 'Each paragraph should finish one idea. Weight belongs with daily use.', 'A transition cannot make weight a question of cost.'] },
    { id: 'wb5', skill: 'Language', stem: 'Which revision is clearest? “The usage of tablets by students is something that has the effect of improving their engagement.”', choices: ['Students pay more attention when they use tablets.', 'Tablet usage by students has an engagement-improving effect.', 'Tablets are used, and engagement is something that improves.', 'The usage of tablets is engaging in its effect.'], answer: 0, why: ['The students act, and the verb is a plain one.', 'The students are still buried in a pile of nouns.', 'Nobody is doing anything in this sentence.', 'Shorter, but now it is hard to say what it means.'] },
    { id: 'wb6', skill: 'Reasoning', stem: 'A paragraph ends: “My school bought tablets, and the next year grades went up.” What should the writer add?', choices: ['A second school where grades went up', 'The brand and price of the tablets', 'A sentence saying that grades matter', 'How the tablets led to better grades'], answer: 3, why: ['Another example has the same gap in it.', 'Exact, but it does not explain the grades.', 'The reader already believes this.', 'One thing after another is not a cause. The missing step is the reasoning.'] },
    { id: 'wb7', skill: 'Introductions', stem: 'Which opening gives the reader the clearest idea of what the essay will argue?', choices: ['Since the beginning of time, people have used tools to learn.', 'What is a tablet? The dictionary has an answer.', 'Tablets belong in every classroom, as long as teachers decide when the screens go dark.', 'In this essay I will discuss tablets, textbooks and my opinion.'], answer: 2, why: ['It is far too wide. The topic has not arrived yet.', 'A definition everyone knows wastes the best spot.', 'It gives a position and its limit, so the reader can guess what follows.', 'This announces an opinion and does not give one.'] },
  ],
}
