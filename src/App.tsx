import { useEffect } from 'react'
import { CatFace } from './engine/Cat'
import { sfx } from './engine/audio'
import { InScene, Stage } from './engine/stage'
import { Gate, Lesson } from './lesson/Lesson'
import { Game } from './games'
import { HALLS } from './catalog'
import { useGame } from './store'
import { World } from './world/World'
import { Hud } from './world/Hud'
import { Panels } from './world/Panels'
import { Band, Mute } from './world/Sound'
import { takeLink } from './world/SavePanel'

declare const __VERSION__: string

function Title() {
  const g = useGame()
  const begun = HALLS.some(id => g.progress[id].steps.length > 0) || g.fish.length > 0
  const start = () => { sfx('meow'); g.go('world'); if (!g.seenHelp) g.open('help') }
  return (
    <div className="title">
      <InScene><World title /></InScene>
      <div className="title-card">
        <h1>ACT Well</h1>
        <p>Five shrines, five kinds of thinking, one Siamese cat. Learn the ACT by moving stones, bending light and weighing evidence with your own paws.</p>
        <div className="row">
          <button className="btn big" onClick={start}>{begun ? 'Return to the island' : 'Set out'}</button>
          <button className="btn big quiet" onClick={() => { sfx('tap'); g.open('map') }}>Choose a shrine</button>
          <button className="btn big quiet" onClick={() => { sfx('tap'); g.open('games') }}>Play a game</button>
          <button className="btn big quiet" onClick={() => { sfx('tap'); g.open('save') }}>{begun ? 'Save or move' : 'I have a code'}</button>
        </div>
      </div>
      <Mute />
      <p className="tm">An independent study game. ACT® is a registered trademark of ACT, Inc., which is not involved in making it and does not endorse it.</p>
    </div>
  )
}

export function App() {
  const view = useGame(s => s.view), mod = useGame(s => s.mod), game = useGame(s => s.game), toast = useGame(s => s.toast)
  useEffect(() => { takeLink(); addEventListener('hashchange', takeLink); return () => removeEventListener('hashchange', takeLink) }, [])
  // The right button looks around, so the browser menu stays away, except where someone might want to paste or copy.
  useEffect(() => {
    const menu = (e: MouseEvent) => { if (!(e.target as Element).closest?.('input:not([type=range]), textarea, a') && !getSelection()?.toString()) e.preventDefault() }
    addEventListener('contextmenu', menu); return () => removeEventListener('contextmenu', menu)
  }, [])
  return (
    <>
      <Stage />
      {view === 'title' && <Title />}
      {view === 'world' && <><InScene><World /></InScene><Hud /></>}
      {view === 'lesson' && <Lesson key={mod} />}
      {view === 'gate' && <Gate key="gate" />}
      {view === 'review' && <Gate key="review" review />}
      {view === 'game' && <Game key={game} />}
      <Band /><Panels /><span className="version" title={`ACT Well, version ${__VERSION__}`}>{__VERSION__}</span>
      {toast && <div className="toast" role="status"><CatFace coat="seal" size={36} />{toast}</div>}
    </>
  )
}
