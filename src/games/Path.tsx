import { useMemo, useRef, useState } from 'react'
import { Hero, restAnim, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, type V3 } from '../engine/toon'
import { Scene } from '../lesson/ui'
import { PATH_NUM, PATH_TEXT, shuffle } from './data'
import { digit, Go, Head, Told, useKeys, useRun, type GameProps } from './kit'

const SLOT = [-3.6, -1.2, 1.2, 3.6]
export function Path({ theme, onDone }: GameProps) {
  const run = useRun(6, onDone), anim = useRef(restAnim())
  const sets = useMemo(() => { const n = shuffle(PATH_NUM).map(f => f(Math.random)), t = shuffle(PATH_TEXT); return [n[0], t[0], n[1], n[2], t[1], n[3]].map(o => ({ ...o, show: shuffle([0, 1, 2, 3]) })) }, [])
  const [laid, setLaid] = useState(0), [slips, setSlips] = useState(0), [sunk, setSunk] = useState<number | null>(null)
  const q = sets[run.at], done = laid === 4
  const step = (n: number) => {
    if (done || n < laid) return
    if (n === laid) {
      setSunk(null); setLaid(laid + 1); sfx(laid === 3 ? 'solve' : 'place')
      if (laid === 3) { if (slips < 2) run.win(2 - slips); anim.current.cheer = true }
    } else {
      setSunk(n); setSlips(s => s + 1); sfx('splash')
      if (!slips) run.miss({ q: q.ask, a: q.items.map(i => i.text ?? i.label).join('  →  '), why: q.why })
    }
  }
  const next = () => { anim.current.cheer = false; setLaid(0); setSlips(0); setSunk(null); run.next() }
  useKeys(c => { const d = digit(c); if (d >= 0 && d < 4) step(q.show[d]); else if (c === 'Enter' && done) next() })
  const cat: V3 = done ? [6.3, 0.5, 0] : laid ? [SLOT[laid - 1], 0.32, -0.1] : [-6.3, 0.5, 0]
  return (
    <>
      <Scene theme={theme} at={[0, 8, 12]} look={[0, 0.9, 0.6]} wide={14.6} disc={false} burst={run.points} burstAt={[6, 1.8, 0]}>
        <M g="cyl" a={[9, 8.4, 0.5, 40]} c="#2f9fd0" p={[0, -0.3, 0]} /><M g="cyl" a={[8.6, 5, 2.4, 11]} c={theme.rim} p={[0, -1.7, 0]} flat />
        {[2, 4, 6].map(r => <M key={r} g="ring" a={[r, r + 0.05, 48]} c="#bff0ff" glow={1.1} op={0.4} p={[0, -0.03, 0.6]} r={[-Math.PI / 2, 0, 0]} />)}
        {[-1, 1].map(k => <group key={k}><M g="cyl" a={[1.7, 1.9, 0.9, 18]} c={theme.ground} p={[k * 6.7, 0, -0.2]} o={0.04} /><M g="cap" a={[0.1, 0.9, 4, 8]} c="#5f9a4a" p={[k * 7.6, 0.9, -1]} /></group>)}
        <Sitter coat="lilac" position={[7.2, 0.45, -0.7]} scale={0.75} rotation={[0, -1, 0]} />
        {q.items.map((it, n) => { const set = n < laid, x = set ? SLOT[n] : SLOT[q.show.indexOf(n)]; return (
          <Move key={run.at + '-' + n} from={[x, -1.6, 3.4]} p={[x, sunk === n ? -0.55 : 0.1, set ? -0.1 : 3.4]} k={5}>
            <M g="cyl" a={[1.08, 1.16, 0.4, 12]} c={set ? '#8fc46a' : sunk === n ? '#a07878' : '#c5bba3'} o={0.04} flat onClick={() => step(n)} />
            <Sign text={it.label} w={2.1} h={1.05} max={0.66} position={set ? [0, 0.95, 0.95] : [0, 0.85, 0.3]} rotation={[-0.5, 0, 0]} />
          </Move>) })}
        <Go to={cat} anim={anim} lift={1.3} speed={6} face={done ? 0 : 0.9}><Hero anim={anim} /></Go>
      </Scene>
      <section className="panel">
        <Head run={run} name="Stepping Stones" what="Crossing" />
        <p className="hook">{q.ask}</p>
        <p>{q.items[0].text ? 'Touch what comes first, then second, and so on.' : 'Touch the smallest first and work upward.'} A clean crossing is worth 2 points.</p>
        <div className={q.items[0].text ? 'stack' : 'cards four'} role="group" aria-label="Stones">{q.show.map(n => { const it = q.items[n]; return (
          <button key={run.at + '-' + n} className={(it.text ? 'opt num' : 'chip') + (n < laid ? ' done' : '') + (sunk === n ? ' off' : '') + (slips > 1 && n === laid ? ' hintme' : '')} disabled={n < laid} onClick={() => step(n)}>{it.text ? <><b>{n < laid ? n + 1 : '·'}</b><span><small>{it.label} stone</small> {it.text}</span></> : it.label}</button>) })}</div>
        {sunk !== null && !done && <div className="say bad" role="status">Splash. Something else comes before “{q.items[sunk].label}.”{slips > 1 && ' The next stone is glowing.'}</div>}
        {done && <Told right={slips < 2} onNext={next} last={run.at === 5}>{slips === 0 ? 'Across without a splash. ' : 'Across, a little damp. '}{q.why}</Told>}
      </section>
    </>
  )
}
