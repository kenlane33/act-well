import { useMemo, useRef, useState } from 'react'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Tablet } from '../engine/toon'
import { Scene } from '../lesson/ui'
import { ROOF, shuffle } from './data'
import { digit, FULL, Go, Head, Lantern, Told, useAfter, useKeys, useRun, type GameProps } from './kit'

const X = [-3.8, 0, 3.8], UP = 2.7
const NAMES: Record<string, string> = { ', ': 'comma  ,', '; ': 'semicolon  ;', ': ': 'colon  :', ' ': 'nothing' }
const label = (s: string) => NAMES[s] ?? s
const Ledge = ({ c = '#b8506a' }: { c?: string }) => <><M g="rbox" a={[3, 0.3, 2, 2, 0.08]} c={c} p={[0, -0.15, 0]} o={0.04} /><M g="rbox" a={[2.6, 0.3, 1.6, 2, 0.06]} c="#e6ddc8" p={[0, -0.42, 0]} o={0.03} /></>

export function Roof({ theme, onDone }: GameProps) {
  const run = useRun(FULL, onDone), anim = useRef(restAnim())
  const asks = useMemo(() => shuffle(ROOF).slice(0, FULL).map(a => ({ ...a, show: shuffle(a.opts) })), [])
  const [past, setPast] = useState<number[]>([1]), [pick, setPick] = useState<number | null>(null), [fell, setFell] = useState(false)
  const q = asks[run.at], right = q.show.indexOf(q.opts[0]), ok = pick === right, y = (past.length - 1) * UP, here = past[past.length - 1]
  const leap = (i: number) => {
    if (pick !== null) return
    setPick(i); setFell(false); sfx('jump')
    if (i === right) { run.win(); setTimeout(() => sfx('good'), 420) } else { run.miss({ q: q.ask.replace('[ ]', ' ___ '), a: label(q.opts[0]), why: q.why }); setTimeout(() => sfx('bad'), 480) }
  }
  const next = () => { anim.current.hurt = false; if (ok) setPast(p => [...p, right]); setPick(null); setFell(false); run.next() }
  useAfter(pick !== null && !ok, 620, () => { setFell(true); anim.current.hurt = true })
  useAfter(pick !== null && ok, 1700, next)
  useKeys(c => { const d = digit(c); if (d >= 0 && d < 3) leap(d); else if (c === 'Enter' && pick !== null && !ok) next() })
  const [a, b] = q.ask.split(/___|\[ \]/), filled = pick !== null ? q.opts[0] : null, eye = y + (pick !== null && ok ? UP : 0)
  return (
    <>
      <Scene theme={theme} at={[0, eye + 3.4, 13]} look={[0, eye + 2.1, 0]} wide={12.8} burst={run.points} burstAt={[X[right], y + UP + 0.8, 0.4]}>
        <M g="cyl" a={[2.7, 3.3, 46, 14]} c="#d9c7b8" p={[0, 21, -4.6]} o={0.06} flat /><M g="cone" a={[4, 5, 14]} c="#7c5cd6" p={[0, 46.5, -4.6]} o={0.06} flat />
        {Array.from({ length: 14 }, (_, i) => <group key={i} position={[0, 2.2 + i * UP, -4.6]}><M g="torus" a={[3 - i * 0.02, 0.12, 6, 28]} c="#a98f86" r={[Math.PI / 2, 0, 0]} p={[0, 1.2, 0]} /><M g="rbox" a={[0.8, 1.2, 0.3, 2, 0.1]} c="#ffd98a" glow={1.2} p={[((i % 3) - 1) * 1.2, 0, 2.75]} /></group>)}
        <Bob position={[0, FULL * UP + 5, 1]} spin={1}><M g="ball" a={[1, 20, 16]} c="#fff3c0" glow={1.7} /></Bob>
        {past.slice(-4).map((l, i, all) => { const lv = past.length - all.length + i; return <group key={lv} position={[X[l], lv * UP, 0]}><Ledge /><Lantern position={[1.3, 0.35, 0.6]} c={theme.accent} /></group> })}
        {run.at < FULL && !(ok && pick === null) && q.show.map((s, i) => (
          <Move key={run.at + '-' + i} from={[X[i], y + UP + 1, -1]} p={[X[i], y + UP - (fell && i === pick ? 14 : 0), 0]} r={[fell && i === pick ? 1.2 : 0, 0, 0]} k={fell ? 2 : 7}>
            <group onClick={() => leap(i)}><Ledge c={pick === null ? '#5b77b8' : i === right ? '#5fae4a' : '#8a6a78'} /></group>
            <Tablet text={label(s)} w={3} h={0.9} d={0.2} max={0.55} c="#fdf1dc" ink="#2b1a22" position={[0, -0.75, 1]} onClick={() => leap(i)} />
          </Move>))}
        <Go to={pick !== null && !fell ? [X[pick], y + UP, 0.3] : [X[here], y, 0.3]} anim={anim} lift={fell ? 0.3 : 1.5} speed={9} scale={1.05}><Hero anim={anim} /></Go>
      </Scene>
      <section className="panel">
        <Head run={run} name="Rooftop Run" what="Leap" />
        <p className="ask book">{a}{filled !== null ? <mark>{filled === ' ' ? ' ' : filled.trim()}</mark> : <mark className="blank">?</mark>}{filled && /\s$/.test(filled) ? ' ' : ''}{b}</p>
        <div className="lanes" role="group" aria-label="Leap to a ledge">{q.show.map((s, i) => <button key={i} className={'chip' + (pick !== null && i === right ? ' done' : '') + (pick === i ? ' on' : '')} disabled={pick !== null} onClick={() => leap(i)}>{label(s)}</button>)}</div>
        {pick === null ? <p>Leap to the ledge that finishes the sentence. The wrong ones crumble.</p>
          : <Told right={ok} onNext={ok ? undefined : next} last={run.at + 1 === FULL}>{q.why}</Told>}
      </section>
    </>
  )
}
