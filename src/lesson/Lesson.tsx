import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CatFace, Hero, restAnim, Sitter } from '../engine/Cat'
import { sfx, tune } from '../engine/audio'
import { Bob, M } from '../engine/toon'
import { findQuestions, HALL_LIST, hallOfQuestion, HALLS_BY_ID, hallsOf } from '../modules'
import { dueNow, touchy, useGame, type State } from '../store'
import { Mute } from '../world/Sound'
import { SHRINES } from '../world/terrain'
import { Boss } from './Boss'
import { Duel, type DuelResult } from './Duel'
import type { Hall, Module, Question, Rule } from './types'
import { Scene } from './ui'

export function RuleCard({ rule }: { rule: Rule }) {
  return (
    <article className="rule">
      <h3>{rule.title}</h3>
      <p>{rule.body}</p>
      <dl><dt>On the test</dt><dd>{rule.example}</dd><dt>The trap</dt><dd>{rule.trap}</dd></dl>
    </article>
  )
}

export function Results({ r, onAgain, children }: { r: DuelResult; onAgain: (() => void) | null; children?: React.ReactNode }) {
  return (
    <>
      <p className="score"><b>{r.firstTry}</b> of {r.total} right on the first try, and {r.fish} moonfish earned.</p>
      <ul className="skills">
        {Object.entries(r.skills).map(([k, v]) => <li key={k}><span>{k}</span><span className="bar"><i style={{ width: `${(v.right / Math.max(1, v.seen)) * 100}%` }} /></span><b>{v.right}/{v.seen}</b></li>)}
      </ul>
      {r.pounces > 0 && <p>You pounced {r.pounces} {r.pounces === 1 ? 'time' : 'times'} and landed {r.pouncesLanded}. {r.pouncesLanded === r.pounces ? 'Your sense of what you know is sharp.' : 'The misses show where feeling sure and being right come apart. Review those first.'}</p>}
      {children}
      {onAgain && <button className="btn quiet" onClick={onAgain}>Duel again</button>}
    </>
  )
}

function RelicScene({ m }: { m: Module }) {
  const anim = useRef({ ...restAnim(), cheer: true })
  return (
    <Scene theme={m.theme} at={[0, 3, 10]} look={[0, 2, 0]} wide={8} burst={1} burstAt={[0, 3.6, 0]}>
      <group position={[0, 0, 0]} scale={1.4}><Hero anim={anim} /></group>
      {m.relic.kitten ? <group position={[1.9, 0, 0.6]} rotation={[0, -0.4, 0]} scale={0.85}><Hero anim={anim} coat={m.relic.kitten} cape={m.theme.accent} hat="none" /></group> : <Bob position={[0, 3.9, 0]} spin={1.4}>
        <M g="oct" a={[0.5, 0]} c={m.theme.accent} glow={1.6} /><M g="torus" a={[0.8, 0.05, 8, 40]} c="#ffd257" glow={1.4} /><M g="torus" a={[0.8, 0.05, 8, 40]} c="#ffd257" glow={1.4} r={[0, Math.PI / 2, 0]} />
      </Bob>}
      {Array.from({ length: 10 }, (_, i) => <M key={i} g="cone" a={[0.14, 5, 4]} c={m.theme.accent} add op={0.22} p={[0, 3.9, -0.6]} r={[0, 0, (i / 10) * Math.PI * 2]} />)}
    </Scene>
  )
}

/** Five questions for a duel: missed ones first, then ones never seen, then the shakiest. Ties keep their order, so a shared passage stays together. */
export const drawFive = (qs: Question[], memory: State['memory']) => {
  const rank = (q: Question) => { const m = memory[q.id]; return !m ? 1 : m.box === 0 ? 0 : 1 + m.box }
  return [...qs].sort((a, b) => rank(a) - rank(b)).slice(0, 5)
}

export function Lesson() {
  const g = useGame()
  // Step back out on the camp side of this shrine, close enough to try a new relic.
  const leave = () => {
    const s = SHRINES[m.id], L = Math.hypot(s.x, s.z)
    useGame.setState({ spot: [s.x - (s.x / L) * 5.6, s.z - (s.z / L) * 5.6] }); g.go('world')
  }
  const m = HALLS_BY_ID[g.mod], prog = g.progress[g.mod]
  const [at, setAt] = useState(() => {
    const i = m.steps.findIndex(s => !prog.steps.includes(s.id))
    return prog.steps.length === 0 ? -1 : i < 0 ? m.steps.length : i
  })
  const [fresh, setFresh] = useState(false)      // solved during this visit
  const [round, setRound] = useState(0)
  const [duel, setDuel] = useState<'gate' | 'on' | DuelResult>('gate')
  const box = useRef<HTMLDivElement>(null)
  const goto = (i: number) => { setAt(i); setFresh(false); setRound(r => r + 1); setDuel('gate'); sfx('tap'); box.current?.scrollTo(0, 0) }
  const step = m.steps[at]
  const solve = useCallback(() => {
    if (!step) return
    setFresh(true); sfx('solve'); useGame.getState().solveStep(m.hall, step.id)
  }, [step, m.hall])
  useEffect(() => { if (fresh) setTimeout(() => box.current?.querySelector('.rule')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 900) }, [fresh])
  const questions = useMemo<Question[]>(() => drawFive(m.questions, useGame.getState().memory), [m, round])
  const done = useCallback((r: DuelResult) => {
    if (r.won) { useGame.getState().finishTrial(m.hall, r.firstTry / r.total, r.fish); sfx('relic') }
    setDuel(r)
  }, [m.hall])
  useEffect(() => { if (at === m.steps.length && duel === 'on') { tune('duel', 'over'); return () => tune(null, 'over') } }, [at, duel, m])
  const onward = hallsOf(m.id).find(h => h.hall !== m.hall && g.progress[h.hall].trial === null)
  const idle = at < 0 || (!step && duel === 'gate')

  return (
    <div className="lesson" style={{ '--accent': m.theme.accent } as React.CSSProperties}>
      <header className="lesson-top">
        <button className="btn small" onClick={leave}>Leave shrine</button><Mute />
        <nav aria-label="Chambers">
          {m.steps.map((s, i) => <button key={s.id} className={'dot' + (i === at ? ' on' : '') + (prog.steps.includes(s.id) ? ' done' : '')} aria-current={i === at} onClick={() => goto(i)}><span>{s.name}</span></button>)}
          <button className={'dot duel' + (at === m.steps.length ? ' on' : '') + (prog.trial !== null ? ' done' : '')} aria-current={at === m.steps.length} onClick={() => goto(m.steps.length)}><span>Duel</span></button>
        </nav>
      </header>

      {idle && (
        <Scene theme={m.theme} at={[0, 3.2, 11]} look={[0, 1.7, 0]} wide={10}>
          <GuideScene m={m} duel={at === m.steps.length} />
        </Scene>
      )}

      {at < 0 && (
        <section className="panel" ref={box}>
          <h1>{m.shrine}</h1>
          <p className="topic">{m.section}: {m.topic}</p>
          <div className="talk"><CatFace coat={m.guide.coat} /><p><b>{m.guide.name}</b>{m.greeting}</p></div>
          <Halls m={m} />
          <p className="fmt">{m.format}</p>
          <h2>Inside this hall</h2>
          <ol className="plan">{m.steps.map(s => <li key={s.id}>{s.name}</li>)}<li>Duel with {m.boss.name}</li></ol>
          <p>Beat the guardian to {m.relic.kitten ? <>free <b>{m.relic.name}</b></> : <>win the <b>{m.relic.name}</b></>}. {m.relic.gives}</p>
          <button className="btn" onClick={() => goto(0)}>Enter the first chamber</button>
        </section>
      )}

      {step && (
        <section className="panel" ref={box} key={step.id + round}>
          <h1>{step.name}</h1>
          <p className="hook">{step.hook}</p>
          <step.Play theme={m.theme} solved={fresh} solve={solve} />
          {(fresh || prog.steps.includes(step.id)) && (
            <div className="found">
              <p className="found-label">{fresh ? 'Codex page found' : 'From your codex'}</p>
              <RuleCard rule={step.rule} />
              <button className="btn" onClick={() => goto(at + 1)}>{at + 1 < m.steps.length ? `On to ${m.steps[at + 1].name}` : `Face ${m.boss.name}`}</button>
            </div>
          )}
        </section>
      )}

      {at === m.steps.length && duel === 'gate' && (
        <section className="panel" ref={box}>
          <h1>{m.boss.name}</h1>
          <p className="hook">“{m.boss.taunt}”</p>
          <p>Five ACT-style questions. Each right answer strikes the guardian. A miss costs a life, tells you why, and the question comes back before the duel ends.</p>
          <ul className="howto">
            <li><b>Cross out</b> choices you can rule out with the × beside them.</li>
            <li><b>Tap</b> when you are unsure. A miss costs one life.</li>
            <li><b>Pounce</b> when you are certain. It pays double, but a miss costs two.</li>
          </ul>
          <button className="btn" onClick={() => { setDuel('on'); sfx('meow') }}>Begin the duel</button>
        </section>
      )}
      {at === m.steps.length && duel === 'on' && (
        <Duel key={round} questions={questions} theme={m.theme} boss={m.boss.id} bossName={m.boss.name} onQuit={() => setDuel('gate')} onDone={done} />
      )}
      {typeof duel === 'object' && (
        <>
          {duel.won ? <RelicScene m={m} /> : <Scene theme={m.theme} at={[0, 3.2, 11]}><GuideScene m={m} duel /></Scene>}
          <section className="panel" ref={box}>
            <h1>{duel.won ? m.relic.name : 'Nine lives spent'}</h1>
            {duel.won
              ? <p className="hook">{m.relic.gives} <b>{(touchy() && m.relic.howTouch) || m.relic.how}</b></p>
              : <p className="hook">{m.boss.name} holds the hall for now. Reread the codex pages, then come back.</p>}
            <Results r={duel} onAgain={() => { setRound(r => r + 1); setDuel('on') }}>
              {duel.won && <div className="row"><button className="btn" onClick={leave}>{m.relic.kitten ? 'Walk out together' : 'Take it to the island'}</button>
                {onward && <button className="btn quiet" onClick={() => { sfx('meow'); g.go('lesson', onward.hall) }}>Next: {onward.shrine}</button>}</div>}
            </Results>
          </section>
        </>
      )}
    </div>
  )
}

function GuideScene({ m, duel }: { m: Module; duel: boolean }) {
  return (
    <>
      <group position={[-2, 0, 1.2]} rotation={[0, 1, 0]} scale={1.2}><Hero /></group>
      {duel ? <group position={[2.2, 0, 0]} rotation={[0, -0.6, 0]}><Boss id={m.boss.id} state="idle" /></group> : (
        <group position={[1.7, 0, 0]} rotation={[0, -0.6, 0]}>
          <M g="cyl" a={[1.1, 1.3, 0.6, 20]} c={m.theme.rim} p={[0, 0.3, 0]} o={0.04} /><M g="torus" a={[1.12, 0.05, 8, 40]} c={m.theme.accent} glow={1.5} p={[0, 0.6, 0]} r={[Math.PI / 2, 0, 0]} />
          <Sitter coat={m.guide.coat} position={[0, 0.6, 0]} scale={1.5} />
        </group>
      )}
    </>
  )
}

/** A shrine goes deeper than its first hall. Any of them can be opened at any time. */
function Halls({ m }: { m: Hall }) {
  const g = useGame()
  return (
    <div className="halls" role="group" aria-label={`Halls of the ${m.section} shrine`}>
      {hallsOf(m.id).length > 1 && hallsOf(m.id).map(h => { const p = g.progress[h.hall]; return (
        <button key={h.hall} className={'opt' + (h.hall === m.hall ? ' on' : '')} aria-pressed={h.hall === m.hall} onClick={() => { if (h.hall !== m.hall) { sfx('tap'); g.go('lesson', h.hall) } }}>
          <b>{h.shrine}</b><small>{p.trial !== null ? `Guardian beaten, best ${Math.round(p.trial * 100)}%` : p.steps.length ? `${p.steps.length} of ${h.steps.length} chambers solved` : h.topic}</small></button>) })}
    </div>
  )
}

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** Tonight's questions: what is due first, then ones from open halls that were never asked. */
export function nightPool(s: Pick<State, 'memory' | 'progress'>) {
  const due = dueNow(s.memory).slice(0, 8)
  const unseen = HALL_LIST.filter(h => s.progress[h.hall].steps.length > 0).flatMap(h => h.questions.map(q => q.id)).filter(id => !s.memory[id])
  return { due, fresh: unseen.slice(0, Math.max(0, 6 - due.length)) }
}

/** The Moon Gate mixes every beaten hall against the clock. The campfire brings back what is due, without one. */
export function Gate({ review = false }: { review?: boolean }) {
  const g = useGame()
  const pool = useMemo(() => {
    if (review) { const n = nightPool(g); return findQuestions([...n.due, ...shuffle(n.fresh)]) }
    const open = HALL_LIST.filter(h => g.progress[h.hall].trial !== null).flatMap(h => h.questions), due = new Set(dueNow(g.memory))
    const first = shuffle(open.filter(q => due.has(q.id))).slice(0, 5)
    return shuffle([...first, ...shuffle(open.filter(q => !first.includes(q))).slice(0, 10 - first.length)])
  }, [])
  const [res, setRes] = useState<DuelResult | null>(null)
  const theme = { top: '#0d1a4a', low: '#4c62b8', ground: '#5b6ea8', rim: '#3b4678', accent: '#9fd0ff', sun: '#dfe8ff', air: review ? 'cinders' as const : 'stars' as const }
  const pace = useCallback((q: Question) => hallOfQuestion(q.id).pace, [])
  const done = useCallback((r: DuelResult) => {
    if (r.won) sfx('relic')
    useGame.setState(s => ({ earned: s.earned + r.fish, gateBest: review ? s.gateBest : Math.max(s.gateBest, r.firstTry / r.total) }))
    useGame.getState().finishNight()
    setRes(r)
  }, [review])
  return (
    <div className="lesson" style={{ '--accent': theme.accent } as React.CSSProperties}>
      <header className="lesson-top"><button className="btn small" onClick={() => g.go('world')}>Back to the island</button><Mute /></header>
      {!res ? <Duel questions={pool} theme={theme} boss="moon" bossName={review ? 'Tonight’s shadow' : 'The Moon Judge'} pace={review ? undefined : pace} onQuit={() => g.go('world')} onDone={done} /> : (
        <>
          <Scene theme={theme} at={[0, 3, 10]} burst={1} wide={8}><group scale={1.4}><Hero /></group></Scene>
          <section className="panel"><h1>{res.won ? (review ? 'The fire burns on' : 'The Moon Gate opens') : 'Nine lives spent'}</h1>
            {review && <p className="hook">{g.streak > 1 ? `${g.streak} nights in a row.` : 'One night kept.'} What you got right will wait longer before it returns. What you missed is ready to try again whenever you are.</p>}
            <Results r={res} onAgain={null} /></section>
        </>
      )}
    </div>
  )
}
