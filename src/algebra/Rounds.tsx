import { useState } from 'react'
import { Hero, Sitter } from '../engine/Cat'
import { Bob, M, Move, Sign } from '../engine/toon'
import type { PlayProps } from '../lesson/types'
import { Help, Say, Scene, Tally } from '../lesson/ui'
import { sfx } from '../engine/audio'
import { Maths, TilesButton } from './Bench'
import { parse, show } from './engine'
import type { Work } from './problems'

export interface Round extends Work { q: string; why: string }
const face = (eq: string, s: 'l' | 'r') => show({ l: parse(eq)[s]!, rel: '=' }).replace(/-/g, '−').replace(/\^2/g, '²')
/** A chamber played on the algebra bench: a beam that stays level as long as both sides get the same. */
export const bench = (key: string, rounds: Round[]) => function Bench({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [won, setWon] = useState(0), R = rounds[i], done = won > i
  const win = () => { if (won > i) return; setWon(i + 1); if (i === rounds.length - 1 && !solved) solve() }
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 13]} look={[0, 2.4, 0]} wide={13} burst={won} burstAt={[0, 4, 0]}>
        <M g="cone" a={[0.95, 2.4, 6]} c="#7a6a9a" p={[0, 1.2, 0]} o={0.05} /><M g="ball" a={[0.34, 14, 10]} c={done ? theme.accent : '#e9d9b8'} glow={done ? 1.6 : 0} p={[0, 2.62, 0]} />
        <Move key={i} from={[0, 3.3, 0]} p={[0, 2.5, 0]} k={2.5}>
          <group><M g="rbox" a={[8.6, 0.24, 0.6, 2, 0.08]} c="#a9744a" o={0.04} />
            {([-1, 1] as const).map(s => <group key={s} position={[s * 3.7, 0, 0]}>
              {[-0.9, 0.9].map(x => <M key={x} a={[0.05, 1.1, 0.05]} c="#5a2f22" p={[x * 0.6, -0.5, 0]} r={[0, 0, x * 0.3]} />)}
              <M g="cyl" a={[1.35, 1.05, 0.34, 20]} c="#c98a4c" p={[0, -1.12, 0]} o={0.04} />
              <M g="rbox" a={[2.5, 1, 0.5, 2, 0.12]} c={done ? '#4a9a5a' : '#2f7ed8'} p={[0, -0.42, 0.3]} o={0.04} /><Sign text={face(R.eq, s < 0 ? 'l' : 'r')} w={2.3} h={0.8} max={0.62} position={[0, -0.42, 0.62]} />
            </group>)}</group>
        </Move>
        {(['+3', '÷4', '√', '−x'] as const).map((t, k) => <Bob key={t} h={0.16} w={1.1 + k * 0.17} position={[-3.6 + k * 2.4, 4.9 + (k % 2) * 0.45, -1]}><M g="rbox" a={[0.95, 0.8, 0.28, 2, 0.1]} c={['#2f7ed8', '#2f7ed8', '#a8551b', '#5a4a86'][k]} o={0.035} /><Sign text={t} w={0.8} h={0.6} max={0.5} position={[0, 0, 0.17]} /></Bob>)}
        <group position={[-1.9, 0, 2.3]} rotation={[0, 0.6, 0]}><Hero /></group><group position={[2.1, 0, 2.2]} rotation={[0, -0.5, 0]}><Sitter coat="blue" /></group>
      </Scene>
      <p className="claim"><small>Row {i + 1} of {rounds.length}</small>{R.q}</p>
      <div className="board"><Maths eq={R.eq} /></div>
      {done ? <Say note={{ t: R.why, k: 'good' }} /> : <TilesButton work={R} onSolve={win} back="Back to the hall">Open the bench</TilesButton>}
      <Help k={key} at={i} off={done} /><Tally have={won} of={rounds.length} what="rows solved" />
      {done && i < rounds.length - 1 && <button className="btn" onClick={() => { sfx('tap'); setI(i + 1) }}>Next equation</button>}
    </>
  )
}
