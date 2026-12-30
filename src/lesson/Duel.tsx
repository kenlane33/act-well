import { useCallback, useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { restAnim, Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M } from '../engine/toon'
import type { Theme } from '../engine/stage'
import { useGame } from '../store'
import { Boss } from './Boss'
import type { BossId, Question } from './types'
import { Scene } from './ui'
import { TilesButton } from '../algebra/Bench'
import { WORK } from '../algebra/work'
import { plain } from '../algebra/ask'

export interface DuelResult {
  won: boolean; total: number; firstTry: number; fish: number
  pounces: number; pouncesLanded: number
  skills: Record<string, { right: number; seen: number }>
}

function Yarn({ go }: { go: number }) {
  const ref = useRef<THREE.Group>(null!), t = useRef(9)
  useEffect(() => { if (go) t.current = 0 }, [go])
  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.05) * 2.4
    const k = t.current
    ref.current.visible = k < 1
    ref.current.position.set(-3 + k * 6, 1.4 + Math.sin(k * Math.PI) * 1.6, 0.4); ref.current.rotation.z -= dt * 14
  })
  return <group ref={ref} visible={false}><M g="ball" a={[0.3, 14, 10]} c="#62b8ff" glow={1.7} /><M g="torus" a={[0.3, 0.04, 6, 18]} c="#ffffff" glow={1.4} /><M g="torus" a={[0.3, 0.04, 6, 18]} c="#ffffff" glow={1.4} r={[1.2, 0.6, 0]} /></group>
}

const LIVES = 9
export function Duel({ questions, theme, boss, bossName, pace, onDone, onQuit }:
  { questions: Question[]; theme: Theme; boss: BossId; bossName: string; pace?: (q: Question) => number; onDone: (r: DuelResult) => void; onQuit: () => void }) {
  const record = useGame(s => s.answer)
  const [queue, setQueue] = useState(questions)
  const [at, setAt] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [struck, setStruck] = useState<number[]>([])
  const [told, setTold] = useState<null | { right: boolean; bold: boolean }>(null)
  const [lives, setLives] = useState(LIVES)
  const [combo, setCombo] = useState(0)
  const [hits, setHits] = useState(0)
  const [cleared, setCleared] = useState<string[]>([])
  const [pose, setPose] = useState<'idle' | 'hit' | 'lunge' | 'gone'>('idle')
  const [clock, setClock] = useState(0)
  const res = useRef<DuelResult>({ won: false, total: questions.length, firstTry: 0, fish: 0, pounces: 0, pouncesLanded: 0, skills: {} })
  const tried = useRef(new Set<string>())
  const anim = useRef(restAnim())
  const box = useRef<HTMLDivElement>(null)
  const q = queue[at]
  const over = lives <= 0 || cleared.length === questions.length

  useEffect(() => {
    if (!pace || told) return
    const t = setInterval(() => setClock(c => c + 1), 1000)
    return () => clearInterval(t)
  }, [pace, told, at])

  const commit = useCallback((bold: boolean) => {
    if (pick === null || told) return
    const right = pick === q.answer, first = !tried.current.has(q.id), r = res.current
    tried.current.add(q.id)
    const sk = (r.skills[q.skill] ??= { right: 0, seen: 0 })
    if (first) { sk.seen++; record(q.id, right) }
    if (bold) { r.pounces++; if (right) r.pouncesLanded++ }
    if (right) {
      if (first) { r.firstTry++; sk.right++ }
      const c = combo + 1
      setCombo(c); r.fish += (bold ? 2 : 1) + (c >= 3 ? 1 : 0)
      const done = [...cleared, q.id]
      setCleared(done); setHits(h => h + 1); sfx('good')
      const last = done.length === questions.length
      setTimeout(() => { setPose(last ? 'gone' : 'hit'); sfx(last ? 'fall' : 'hit') }, 380)
      anim.current.cheer = true
    } else {
      setCombo(0); setLives(l => Math.max(0, l - (bold ? 2 : 1)))
      setQueue(k => [...k, q]); sfx('lunge'); setTimeout(() => sfx('bad'), 320); setPose('lunge'); anim.current.hurt = true
    }
    setTimeout(() => { setPose(p => p === 'gone' ? p : 'idle'); anim.current.hurt = anim.current.cheer = false }, 1100)
    setTold({ right, bold })
  }, [pick, told, q, combo, cleared, questions.length, record])

  const next = useCallback(() => {
    if (over) { res.current.won = lives > 0; onDone(res.current); return }
    setAt(at + 1); setPick(null); setStruck([]); setTold(null); setClock(0); sfx('tap')
    box.current?.scrollTo(0, 0)
  }, [over, lives, at, onDone])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (useGame.getState().panel) return
      const n = '1234'.indexOf(e.key)
      if (n >= 0 && e.key && !told) { setPick(n); setStruck(s => s.filter(x => x !== n)) }
      // Enter on a focused button should press that button, not also commit an answer.
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (told) next(); else commit(e.shiftKey) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [told, next, commit])

  useEffect(() => { if (told) box.current?.querySelector('.verdict')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [told])
  const target = pace?.(q)
  return (
    <>
      <Scene theme={theme} at={[0, 3.4, 12]} look={[0, 1.9, 0]} wide={12.8} burst={hits} burstAt={[3, 2.2, 0]}>
        <group position={[-3.2, 0, 0.4]} rotation={[0, 1.1, 0]} scale={1.35}><Hero anim={anim} /></group>
        <group position={[3, 0, 0]} rotation={[0, -0.7, 0]}><Boss id={boss} state={pose} /></group>
        <Yarn go={hits} />
      </Scene>
      <div className="duel-hud">
        <div className="hp"><b>{bossName}</b><span className="bar"><i style={{ width: `${100 - (cleared.length / questions.length) * 100}%` }} /></span></div>
        <div className="lives" aria-label={`${lives} of ${LIVES} lives left`}>{Array.from({ length: LIVES }, (_, i) => <Paw key={i} on={i < lives} />)}</div>
      </div>
      <section className="panel" ref={box}>
        <div className="qmeta">
          <span>{q.skill}</span>
          {tried.current.has(q.id) && !told && <span className="again">Back for another try</span>}
          {combo >= 2 && <span className="combo">{combo} in a row</span>}
          {target && <span className={clock > target ? 'late' : ''}>{clock}s <small>of {target}s pace</small></span>}
        </div>
        {q.passage}
        <div className="stem">{q.stem}</div>
        {!told && /^m[b-e]?\d/.test(q.id) && <TilesButton key={q.id} work={WORK[q.id]} ask={{ stem: plain(q.stem), choices: q.choices }} back="Back to the question">{WORK[q.id] ? 'Work it out with tiles' : 'Open the algebra bench'}</TilesButton>}
        <ol className="choices">
          {q.choices.map((c, i) => {
            const cls = told ? (i === q.answer ? ' right' : i === pick ? ' wrong' : ' dim') : pick === i ? ' on' : ''
            return (
              <li key={i} className={struck.includes(i) ? 'struck' : ''}>
                <button className={'choice' + cls} disabled={!!told} aria-pressed={pick === i}
                  onClick={() => { sfx('tap'); setPick(i); setStruck(s => s.filter(x => x !== i)) }}><b>{'ABCD'[i]}</b><span>{c}</span></button>
                {!told && <button className="strike" aria-label={`Cross out choice ${'ABCD'[i]}`} aria-pressed={struck.includes(i)}
                  onClick={() => { sfx('tap'); setStruck(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i]); if (pick === i) setPick(null) }}>×</button>}
                {told && (i === pick || i === q.answer) && <p className="why">{q.why[i]}</p>}
              </li>
            )
          })}
        </ol>
        {!told ? (
          <div className="commit">
            <button className="btn quiet" disabled={pick === null} onClick={() => commit(false)}>Tap <small>not sure: risk 1 life</small></button>
            <button className="btn" disabled={pick === null} onClick={() => commit(true)}>Pounce <small>certain: double fish, risk 2</small></button>
          </div>
        ) : (
          <div className={'verdict ' + (told.right ? 'good' : 'bad')} role="status">
            <p>{told.right ? (told.bold ? 'Pounce lands. Double moonfish.' : 'That lands.') : `${told.bold ? 'The pounce misses. Two lives gone.' : 'It slips past you. One life gone.'} This one will come back.`}</p>
            <button className="btn" onClick={next}>{over ? (lives > 0 ? 'Claim victory' : 'Fall back') : 'Next question'}</button>
          </div>
        )}
        <button className="link" onClick={onQuit}>Retreat from the duel</button>
      </section>
    </>
  )
}

export const Paw = ({ on = true }: { on?: boolean }) => (
  <svg className={'paw' + (on ? '' : ' off')} viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="6" ry="5" /><circle cx="4.5" cy="10.5" r="2.4" /><circle cx="9" cy="6" r="2.6" /><circle cx="15" cy="6" r="2.6" /><circle cx="19.5" cy="10.5" r="2.4" /></svg>
)
