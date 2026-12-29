import { useMemo, useRef, useState } from 'react'
import { Hero, restAnim, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Sign, type V3 } from '../engine/toon'
import { Scene } from '../lesson/ui'
import type { Coat } from '../store'
import { HERD, shuffle } from './data'
import { digit, FULL, Go, Head, Told, useAfter, useKeys, useRun, type GameProps } from './kit'

const X = [-4.4, 0, 4.4], TINT = ['#62b8ff', '#ffb52e', '#e0668a'], COATS: Coat[] = ['seal', 'flame', 'blue', 'lilac', 'chocolate']
const seat = (pen: number, n: number): V3 => [X[pen] + [0, -0.85, 0.85, -0.45, 0.5, 0][n % 6], 0.05, -2.4 + [0.5, 0.1, 0.1, -0.7, -0.7, -0.2][n % 6]]
let turn = Math.floor(Math.random() * HERD.length)

export function Herd({ theme, onDone }: GameProps) {
  const run = useRun(FULL, onDone), anim = useRef(restAnim())
  const [set] = useState(() => HERD[turn++ % HERD.length]), kits = useMemo(() => shuffle(set.items).slice(0, FULL), [set])
  const [pick, setPick] = useState<number | null>(null), [home, setHome] = useState<number[]>([])
  const [text, pen, why] = kits[run.at], ok = pick === pen, coat = COATS[run.at % 5]
  const send = (i: number) => {
    if (pick !== null) return
    setPick(i)
    if (i === pen) { run.win(); sfx('meow') } else { run.miss({ q: text, a: set.pens[pen].name, why }); sfx('bad'); anim.current.hurt = true }
  }
  const next = () => { anim.current.hurt = false; setHome(h => [...h, pen]); setPick(null); run.next() }
  useAfter(pick !== null && ok, 1700, next)
  useKeys(c => { const d = digit(c); if (d >= 0 && d < 3) send(d); else if (c === 'Enter' && pick !== null && !ok) next() })
  const count = home.filter(h => h === pen).length
  return (
    <>
      <Scene theme={theme} at={[0, 7, 12.5]} look={[0, 1.7, -0.6]} wide={13.6} burst={run.points} burstAt={[X[pen], 1.6, -2]}>
        <Sign key={text} text={text} w={11.5} h={1.7} max={0.85} position={[0, 5, -3.4]} />
        {X.map((x, i) => (
          <group key={i} position={[x, 0, -2.4]}>
            <M g="cyl" a={[1.9, 1.9, 0.06, 28]} c={TINT[i]} p={[0, 0.03, 0]} onClick={() => send(i)} />
            {Array.from({ length: 11 }, (_, k) => { const an = Math.PI / 2 + 0.45 + k * (Math.PI * 2 - 0.9) / 10; return <M key={k} g="cap" a={[0.1, 0.6, 4, 8]} c="#f3e3c8" p={[Math.cos(an) * 1.9, 0.4, Math.sin(an) * 1.9]} o={0.025} /> })}
            <Sign text={set.pens[i].name} w={3.8} h={0.85} max={0.75} font="display" c={pick !== null && i === pen ? '#c9ff9e' : '#fff6e4'} position={[0, 2.5, -0.6]} />
          </group>))}
        {home.map((h, i) => <group key={i} position={seat(h, home.slice(0, i).filter(k => k === h).length)}><Sitter coat={COATS[i % 5]} scale={0.6} /></group>)}
        <group key={run.at}><Go to={pick !== null && ok ? seat(pen, count) : pick !== null ? [X[pick], 0, 0.3] : [0, 0, 3]} anim={anim} speed={6} turn scale={0.95}><Hero anim={anim} coat={coat} cape={theme.accent} hat="none" /></Go></group>
      </Scene>
      <section className="panel">
        <Head run={run} name="Kitten Herding" what="Kitten" />
        {run.at === 0 && pick === null && <p>{set.intro}</p>}
        <p className="ask book">{text}</p>
        <div className="stack" role="group" aria-label="Choose a pen">{set.pens.map((p, i) => <button key={i} className={'opt pen' + (pick !== null && i === pen ? ' ok' : pick === i ? ' no' : '')} disabled={pick !== null} style={{ '--tint': TINT[i] } as React.CSSProperties} onClick={() => send(i)}><b>{p.name}</b> <small>{p.clue}</small></button>)}</div>
        {pick !== null && <Told right={ok} onNext={ok ? undefined : next} last={run.at + 1 === FULL}>{!ok && <>This one is <b>{set.pens[pen].name}</b>. </>}{why}</Told>}
      </section>
    </>
  )
}
