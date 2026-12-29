import { useMemo, useRef, useState } from 'react'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Tablet } from '../engine/toon'
import { Say, Scene, type Note } from '../lesson/ui'
import { PAIRS, shuffle } from './data'
import { Head, Lantern, useRun, type GameProps } from './kit'

const EACH = 6
export function Pairs({ theme, onDone }: GameProps) {
  const run = useRun(2, onDone), anim = useRef(restAnim())
  const boards = useMemo(() => shuffle(PAIRS).slice(0, 2).map(m => { const pairs = shuffle(m.pairs).slice(0, EACH); return { title: m.title, pairs, cards: shuffle(pairs.flatMap((p, k) => [{ k, t: p[0] }, { k, t: p[1] }])) } }), [])
  const [sel, setSel] = useState<number | null>(null), [won, setWon] = useState<number[]>([]), [bad, setBad] = useState<number[]>([]), spoiled = useRef(new Set<number>())
  const [note, setNote] = useState<Note>(null), [flash, setFlash] = useState(0)
  const b = boards[run.at], done = won.length === EACH
  const touch = (i: number) => {
    const c = b.cards[i]
    if (won.includes(c.k) || done) return
    setBad([])
    if (sel === null) { setSel(i); sfx('tap'); return }
    if (sel === i) { setSel(null); sfx('tap'); return }
    const o = b.cards[sel]; setSel(null)
    if (o.k === c.k) {
      const p = b.pairs[c.k]
      setWon(w => [...w, c.k]); setFlash(f => f + 1); sfx(won.length + 1 === EACH ? 'solve' : 'good')
      if (!spoiled.current.has(c.k)) run.win()
      setNote({ k: 'good', t: <><b>{p[0]}</b> ↔ <b>{p[1]}</b>. {p[2]}</> })
    } else {
      for (const k of [o.k, c.k]) if (!spoiled.current.has(k)) { spoiled.current.add(k); const p = b.pairs[k]; run.miss({ q: p[0], a: p[1], why: p[2] }) }
      setBad([sel, i]); sfx('bad')
      setNote({ k: 'bad', t: <>Those two don’t match. A clue for <b>{o.t}</b>: {b.pairs[o.k][2]}</> })
    }
  }
  const next = () => { setSel(null); setWon([]); setBad([]); setNote(null); spoiled.current = new Set(); run.next() }
  return (
    <>
      <Scene theme={theme} at={[0, 5, 14]} look={[0, 4.3, 0]} wide={13.4} burst={flash} burstAt={[0, 4, 0.5]}>
        {b.cards.map((c, i) => { const gone = won.includes(c.k), x = (i % 3 - 1) * 4, y = 8.1 - Math.floor(i / 3) * 1.75; return (
          <Move key={run.at + '-' + i} from={[x, -3, 0]} p={[x, gone ? y + 12 : y, sel === i ? 0.7 : 0]} s={gone ? 0.6 : sel === i ? 1.08 : 1} k={gone ? 1.4 : 6}>
            <Bob h={0.07}><Tablet text={c.t} w={3.7} h={1.2} max={0.62} c={bad.includes(i) ? '#e8806c' : sel === i ? '#fff3c0' : gone ? '#c9ff9e' : '#ffd08a'} ink="#2b1a22" glow={sel === i ? '#ffffff' : undefined} onClick={() => touch(i)} />
              <M g="cyl" a={[0.03, 0.03, 0.35, 5]} c="#fff6e4" p={[0, 0.75, 0]} /></Bob>
          </Move>) })}
        <group position={[-3.4, 0, 1.6]} rotation={[0, 0.5, 0]}><Hero anim={anim} /></group><Lantern position={[4.2, 0.4, 1.6]} />
      </Scene>
      <section className="panel">
        <Head run={run} name="Lantern Pairs" what="Board" />
        <p className="topic">{b.title}</p>
        <p>Light two lanterns that belong together. A pair counts if you never mixed it up.</p>
        <div className="cards" role="group" aria-label="Lanterns">{b.cards.map((c, i) => <button key={run.at + '-' + i} className={'chip' + (sel === i ? ' on' : '') + (won.includes(c.k) ? ' done' : '') + (bad.includes(i) ? ' off' : '')} aria-pressed={sel === i} disabled={won.includes(c.k)} onClick={() => touch(i)}>{c.t}</button>)}</div>
        <Say note={note} />
        {done && <button className="btn" onClick={next}>{run.at === 1 ? 'See how you did' : 'Next board'}</button>}
      </section>
    </>
  )
}
