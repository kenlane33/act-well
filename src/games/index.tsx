import { useCallback, useRef, useState, type ComponentType } from 'react'
import { GAME_IDS, type GameId } from '../catalog'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import type { Theme } from '../engine/stage'
import { Bob } from '../engine/toon'
import { Scene } from '../lesson/ui'
import { touchy, useGame } from '../store'
import { Mute } from '../world/Sound'
import { FAIR } from '../world/terrain'
import { Herd } from './Herd'
import { Hunt } from './Hunt'
import { FULL, Lantern, type GameProps, type Miss } from './kit'
import { Pairs } from './Pairs'
import { Path } from './Path'
import { Rain } from './Rain'
import { Roof } from './Roof'

interface Info { name: string; trains: string; line: string; how: string[]; keys: string; theme: Theme; Play: ComponentType<GameProps> }
const night = (accent: string, top: string, low: string, ground: string, rim: string, air: Theme['air']): Theme => ({ air, accent, top, low, ground, rim, sun: '#fff0d8' })
export const GAMES: Record<GameId, Info> = {
  rain: { name: 'Fish Rain', trains: 'Quick math', line: 'Catch the one fish that is right before they all land.', how: ['Three fish fall. One carries the right answer.', 'Stand under it. A run of catches makes them fall faster.'], keys: 'Arrow keys move. Down drops the fish.', theme: night('#62b8ff', '#2a4fa8', '#a8dcf0', '#5f9fb8', '#3f6f8a', 'bubbles'), Play: Rain },
  roof: { name: 'Rooftop Run', trains: 'Grammar and punctuation', line: 'Climb the tower by leaping to the words that fit.', how: ['Read the sentence and find its gap.', 'Leap to the ledge that fills it. Wrong ledges crumble.'], keys: 'Keys 1, 2 and 3 leap.', theme: night('#ff9ab8', '#5a3f9a', '#ffc0a8', '#b87a8a', '#7a4a68', 'petals'), Play: Roof },
  herd: { name: 'Kitten Herding', trains: 'Sorting ideas', line: 'Send each kitten to the pen its words belong in.', how: ['Each kitten carries a sentence, a clue or a number.', 'Pick its pen. The three pens change from game to game.'], keys: 'Keys 1, 2 and 3 choose a pen.', theme: night('#a5e88a', '#2f86a8', '#d8f4d0', '#7cbf5a', '#4f7a44', 'pollen'), Play: Herd },
  pairs: { name: 'Lantern Pairs', trains: 'Facts, formulas and words', line: 'Set lanterns free by joining two that mean the same.', how: ['Light one lantern, then its partner.', 'Two boards of six pairs. A pair counts if you never mixed it up.'], keys: 'Click or tap the lanterns.', theme: night('#ffc46a', '#1f2458', '#8a6ab8', '#6a5a92', '#433a6a', 'fireflies'), Play: Pairs },
  hunt: { name: 'Moth Hunt', trains: 'Proofreading', line: 'Find the word that a grammar moth has spoiled.', how: ['One word may be wrong. Touch it to net the moth.', 'Some sentences are clean, just as they are on the test.'], keys: 'Click or tap a word.', theme: night('#d0b0ff', '#2c2450', '#a88ad0', '#6a5a80', '#43385a', 'fireflies'), Play: Hunt },
  path: { name: 'Stepping Stones', trains: 'Order and logic', line: 'Cross the river by putting things in order.', how: ['Touch the stones from first to last.', 'Some crossings use numbers, others use the parts of a paragraph.'], keys: 'Keys 1 to 4 choose a stone.', theme: night('#7dffe0', '#1f7f9a', '#c8f4e4', '#6cb87a', '#4a6f5a', 'leaves'), Play: Path },
}
export const play = (game: GameId) => { sfx('meow'); useGame.setState({ game }); useGame.getState().go('game') }
/** The game with the lowest best score, leaving out the one just played. */
const after = (now: GameId, best: Partial<Record<GameId, number>>) => { const i = GAME_IDS.indexOf(now), rest = [...GAME_IDS.slice(i + 1), ...GAME_IDS.slice(0, i)]; return rest.sort((a, b) => (best[a] ?? -1) - (best[b] ?? -1))[0] }

function Festival({ theme, happy }: { theme: Theme; happy?: boolean }) {
  const a = useRef({ ...restAnim(), cheer: !!happy }), b = useRef({ ...restAnim(), cheer: !!happy })
  return (
    <Scene theme={theme} at={[0, 3.2, 11]} look={[0, 2.1, 0]} wide={9.5} burst={happy ? 1 : 0} burstAt={[0, 3, 0]}>
      <group position={[-0.7, 0, 0.6]} rotation={[0, 0.2, 0]} scale={1.4}><Hero anim={a} /></group>
      <group position={[1.5, 0, 0.9]} rotation={[0, -0.4, 0]} scale={0.85}><Hero anim={b} coat="flame" cape={theme.accent} hat="none" /></group>
      {Array.from({ length: 9 }, (_, i) => <Bob key={i} position={[(i - 4) * 1.15, 4.4 - Math.cos((i - 4) * 0.35) * 0.8, -1.4]} h={0.06}><Lantern c={['#ffb04a', '#ff7a8a', '#7dd8ff'][i % 3]} /></Bob>)}
    </Scene>
  )
}

export function Game() {
  const g = useGame(), info = GAMES[g.game], best = g.games[g.game]
  const [phase, setPhase] = useState<'ready' | 'on' | { points: number; missed: Miss[]; fish: number; record: boolean }>('ready'), [round, setRound] = useState(0)
  const done = useCallback((points: number, missed: Miss[]) => {
    const record = points > (useGame.getState().games[useGame.getState().game] ?? 0), fish = useGame.getState().finishGame(points)
    sfx(points >= 9 ? 'relic' : 'solve'); setPhase({ points, missed, fish, record })
  }, [])
  const leave = () => { useGame.setState({ spot: [FAIR.x - 1.6, FAIR.z + 3.4] }); g.go('world') }
  const start = () => { sfx('tap'); setRound(r => r + 1); setPhase('on') }
  const next = after(g.game, g.games)
  return (
    <div className="lesson game" style={{ '--accent': info.theme.accent } as React.CSSProperties}>
      <header className="lesson-top"><button className="btn small" onClick={leave}>Leave the festival</button><button className="btn small" onClick={() => { sfx('tap'); g.open('games') }}>All games</button><Mute /></header>
      {phase === 'on' ? <info.Play key={round} theme={info.theme} onDone={done} /> : phase === 'ready' ? (
        <>
          <Festival theme={info.theme} />
          <section className="panel">
            <h1>{info.name}</h1><p className="topic">{info.trains}</p><p className="hook">{info.line}</p>
            <ul className="howto">{info.how.map(h => <li key={h}>{h}</li>)}</ul>
            {!touchy() && <p className="fmt">{info.keys}</p>}
            {best !== undefined && <p>Your best is <b>{best}</b> of {FULL}.</p>}
            <button className="btn" onClick={start}>Play</button>
          </section>
        </>
      ) : (
        <>
          <Festival theme={info.theme} happy={phase.points >= 6} />
          <section className="panel">
            <h1>{phase.points === FULL ? 'Perfect' : phase.points >= 9 ? 'Splendid' : phase.points >= 6 ? 'Well played' : 'A good warm-up'}</h1>
            <p className="score"><b>{phase.points}</b> of {FULL}, and {phase.fish} moonfish earned.</p>
            {phase.record && <p className="topic">A new best.</p>}
            <div className="row"><button className="btn" onClick={start}>Play again</button><button className="btn quiet" onClick={() => play(next)}>Next: {GAMES[next].name}</button></div>
            {phase.missed.length > 0 && <><h2>Worth another look</h2><ul className="missed">{phase.missed.map((m, i) => <li key={i}><p>{m.q}</p><b>{m.a}</b><p>{m.why}</p></li>)}</ul></>}
          </section>
        </>
      )}
    </div>
  )
}
