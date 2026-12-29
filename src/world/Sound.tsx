import { useEffect } from 'react'
import { sfx, tune } from '../engine/audio'
import type { TuneId } from '../engine/score'
import { HALLS_BY_ID } from '../modules'
import { useGame, type State } from '../store'

const flip = () => { const m = !useGame.getState().muted; useGame.setState({ muted: m }); if (!m) sfx('chime') }

/** One press silences everything, and one more brings it back at the same volumes. */
export function Mute() {
  const off = useGame(s => s.muted)
  return (
    <button className="btn small mute" aria-pressed={off} aria-label={off ? 'Turn sound on' : 'Mute all sound'} title={(off ? 'Turn sound on' : 'Mute all sound') + ' (N)'} onClick={e => { e.currentTarget.blur(); flip() }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path className="solid" d="M3 9.2v5.6h3.8L12 19.4V4.6L6.8 9.2z" />{off ? <path d="M15.5 9.2l5.6 5.6m0-5.6l-5.6 5.6" /> : <path d="M15.2 8.9a4.4 4.4 0 010 6.2M18 6.2a8.2 8.2 0 010 11.6" />}</svg>
    </button>
  )
}

const tuneFor = (s: State): TuneId => s.panel === 'fire' || s.view === 'review' ? 'fire' : s.view === 'lesson' ? HALLS_BY_ID[s.mod].id : s.view === 'game' ? 'fair' : s.view === 'gate' ? 'moon' : 'field'

/** Picks the tune for the place, and answers menus and the mute key. */
export function Band() {
  const id = useGame(tuneFor)
  useEffect(() => { tune(id) }, [id])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLInputElement && e.target.type !== 'range')) flip() }
    addEventListener('keydown', key)
    const stop = useGame.subscribe((s, o) => { if (s.panel !== o.panel) { if (s.panel) sfx('open'); else if (s.view === o.view) sfx('close') } })
    return () => { removeEventListener('keydown', key); stop() }
  }, [])
  return null
}
