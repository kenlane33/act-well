import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CatFace, COATS } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Dial } from '../lesson/ui'
import { RuleCard } from '../lesson/Lesson'
import { CAPES, HATS, priceOf } from '../catalog'
import { nightPool } from '../lesson/Lesson'
import { hallsOf, MODULES } from '../modules'
import { MODULE_IDS, purse, today, touchy, useGame, type Coat, type ModuleId } from '../store'
import { FishIcon } from './Hud'
import { GAME_IDS } from '../catalog'
import { GAMES, play } from '../games'
import { Bench, openBench } from '../algebra/Bench'
import { SavePanel } from './SavePanel'
import { height, SHRINES } from './terrain'

export function Sheet({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), close = () => { sfx('tap'); useGame.getState().open(null) }
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab' && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]')]
        const at = document.activeElement
        if (e.shiftKey && (at === f[0] || at === box.current)) { e.preventDefault(); f.at(-1)?.focus() } else if (!e.shiftKey && at === f.at(-1)) { e.preventDefault(); f[0]?.focus() }
      }
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); back?.focus?.() }
  }, [])
  return (
    <div className="veil" onPointerDown={e => { if (e.target === e.currentTarget) close() }}>
      <div className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <header><h1>{title}</h1><button className="btn small" onClick={close}>Close</button></header>{children}
      </div>
    </div>
  )
}

function MapPanel() {
  const g = useGame(), cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!, N = 150, im = x.createImageData(N, N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const h = height((i / N - 0.5) * 176, (j / N - 0.5) * 176), k = h < -2 ? [38, 126, 178] : h < -0.4 ? [66, 170, 194] : h < 0.7 ? [243, 221, 160] : h < 3.2 ? [124, 196, 84] : h < 6 ? [104, 172, 72] : [205, 180, 92]
      im.data.set([...k, 255], (j * N + i) * 4)
    }
    x.putImageData(im, 0, 0)
  }, [])
  const travel = (id: ModuleId) => {
    const s = SHRINES[id]
    // Arrive on the camp side of the shrine, then remount the world if it is already showing.
    const spot: [number, number] = [s.x - s.x / Math.hypot(s.x, s.z) * 5.6, s.z - s.z / Math.hypot(s.x, s.z) * 5.6]
    useGame.setState({ view: 'title', panel: null })
    requestAnimationFrame(() => useGame.setState({ spot, view: 'world' }))
  }
  return (
    <Sheet title="Island map" wide>
      <div className="map">
        <div className="chart"><canvas ref={cv} width={150} height={150} aria-hidden="true" />
          {MODULE_IDS.map(id => <span key={id} className={g.progress[id].trial !== null ? 'won' : ''} style={{ left: `${(SHRINES[id].x / 176 + 0.5) * 100}%`, top: `${(SHRINES[id].z / 176 + 0.5) * 100}%`, '--accent': MODULES[id].theme.accent } as React.CSSProperties}>{MODULES[id].section}</span>)}
        </div>
        <ul>{MODULE_IDS.map(id => { const m = MODULES[id]; return (
          <li key={id}><CatFace coat={m.guide.coat} size={44} />
            <div className="place"><p><b>{m.section}</b><button className="link" onClick={() => travel(id)}>Walk there</button></p>
              <div className="rooms">{hallsOf(id).map(h => { const p = g.progress[h.hall]; return (
                <button key={h.hall} className={'room' + (p.trial !== null ? ' won' : '')} aria-label={`Enter ${h.shrine}`} onClick={() => { sfx('meow'); g.go('lesson', h.hall) }}>{h.shrine}<small>{p.trial !== null ? `Beaten, best ${Math.round(p.trial * 100)}%` : p.steps.length ? `${p.steps.length} of ${h.steps.length} solved` : h.topic}</small></button>) })}</div></div></li>) })}</ul>
      </div>
    </Sheet>
  )
}

function Codex() {
  const g = useGame(), n = (id: ModuleId) => hallsOf(id).reduce((k, h) => k + g.progress[h.hall].steps.length, 0), all = (id: ModuleId) => hallsOf(id).reduce((k, h) => k + h.steps.length, 0)
  const [tab, setTab] = useState<ModuleId>(MODULE_IDS.find(n) ?? 'english')
  return (
    <Sheet title="Codex" wide>
      <div className="tabs" role="group" aria-label="Section">{MODULE_IDS.map(id => <button key={id} aria-pressed={id === tab} className={id === tab ? 'on' : ''} onClick={() => { sfx('tap'); setTab(id) }}>{MODULES[id].section} <small>{n(id)}/{all(id)}</small></button>)}</div>
      <p className="fmt">{MODULES[tab].format}</p>
      {hallsOf(tab).map(h => { const have = h.steps.filter(s => g.progress[h.hall].steps.includes(s.id)), left = h.steps.length - have.length; return (
        <section key={h.hall} className="wing"><h2>{h.shrine}</h2>
          {have.length > 0 && <div className="pages">{have.map(s => <RuleCard key={s.id} rule={s.rule} />)}</div>}
          {left > 0 && <p>{left} {left === 1 ? 'page is' : 'pages are'} still hidden here. Solve a chamber to find its page.</p>}</section>) })}
    </Sheet>
  )
}

function Tailor() {
  const g = useGame()
  const get = (id: string, cost: number, wear: () => void, name: string) => { if (g.buy(id)) { wear(); sfx('good') } else { sfx('bad'); g.say(`${name} costs ${cost} moonfish. You have ${purse(g)}.`) } }
  const item = (id: string, name: string, cost: number, on: boolean, wear: () => void, art: ReactNode) => (
    <button key={id} className={'ware' + (on ? ' on' : '')} aria-pressed={on} onClick={() => get(id, cost, wear, name)}>{art}<b>{name}</b><small>{on ? 'Wearing' : g.owned.includes(id) ? 'Owned' : <><FishIcon /> {cost}</>}</small></button>
  )
  return (
    <Sheet title="The tailor's stall" wide>
      <p className="purse"><FishIcon /><b>{purse(g)}</b> moonfish to spend</p>
      <h2>Capes</h2><div className="wares">{CAPES.map(([c, n, p]) => item('cape:' + c, n, p, g.cape === c, () => useGame.setState({ cape: c }), <i className="swatch" style={{ background: c }} />))}</div>
      <h2>Siamese coats</h2><div className="wares">{(Object.keys(COATS) as Coat[]).map(c => item('coat:' + c, COATS[c].label, priceOf('coat:' + c), g.coat === c, () => useGame.setState({ coat: c }), <CatFace coat={c} size={48} />))}</div>
      <h2>Hats</h2><div className="wares">{HATS.map(([h, n, p]) => item('hat:' + h, n, p, g.hat === h, () => useGame.setState({ hat: h }), null))}</div>
    </Sheet>
  )
}

function Settings() {
  const g = useGame(), [sure, setSure] = useState(false)
  const dial = (k: 'soundVol' | 'musicVol', t: string) => <Dial id={k} label={t} value={g[k]} min={0} max={10} show={g.muted ? 'Muted' : g[k] ? g[k] * 10 + '%' : 'Off'} onChange={n => { useGame.setState({ [k]: n, muted: false }); if (k === 'soundVol') sfx('chime') }} />
  return (
    <Sheet title="Settings">
      <div className="mix">{dial('musicVol', 'Music')}{dial('soundVol', 'Sound effects')}</div>
      <label className="toggle"><span>Mute everything<small>{touchy() ? 'The speaker button does this from any screen. If you hear nothing, check the silent switch on the side of your device.' : 'The speaker button and the N key do this from any screen.'}</small></span><input type="checkbox" checked={g.muted} onChange={e => { useGame.setState({ muted: e.target.checked }); sfx('chime') }} /></label>
      <label className="toggle"><span>Rich graphics<small>Glow, shadows and dense grass. Turn this off if the game feels slow.</small></span><input type="checkbox" checked={g.quality === 'high'} onChange={e => useGame.setState({ quality: e.target.checked ? 'high' : 'low' })} /></label>
      <p>Progress is saved in this browser as you play.</p><button className="btn" onClick={() => g.open('save')}>Save and move to another device</button>
      <div className="row"><button className="btn quiet" onClick={() => g.go('title')}>Title screen</button>
        <button className="btn quiet" onClick={() => { if (sure) { g.erase(); g.say('Erased. You can undo this under Save.') } else setSure(true) }}>{sure ? 'Really start over?' : 'Erase progress'}</button></div>
    </Sheet>
  )
}

const Help = () => {
  useEffect(() => { useGame.setState({ seenHelp: true }) }, [])
  return (
    <Sheet title="How to wander">
      {touchy() ? <dl className="keys">
        <dt>Left thumb</dt><dd>Push the round pad to walk</dd>
        <dt>Drag</dt><dd>Drag anywhere else to look around</dd>
        <dt>Jump</dt><dd>The big blue button</dd>
        <dt>Enter</dt><dd>Tap the sign that appears near a shrine</dd>
      </dl> : <dl className="keys">
        <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk (arrow keys work too)</dd>
        <dt>Drag</dt><dd>Look around, with either mouse button. Scroll to zoom.</dd>
        <dt><kbd>Space</kbd></dt><dd>Jump</dd>
        <dt><kbd>E</kbd></dt><dd>Enter a shrine or talk</dd>
        <dt><kbd>M</kbd> <kbd>G</kbd> <kbd>C</kbd></dt><dd>Map, games and codex</dd>
        <dt><kbd>N</kbd></dt><dd>Sound on or off</dd>
      </dl>}
      <p>Each beam of light marks a shrine. Inside, solve puzzles to find codex pages, then duel the guardian for a relic. Every relic changes how you move, so places you could not reach open up.</p>
      <button className="btn" onClick={() => useGame.getState().open(null)}>Start exploring</button>
    </Sheet>
  )
}

function Fire() {
  const g = useGame(), { due, fresh } = nightPool(g), n = due.length + fresh.length, kept = g.lastNight === today()
  return (
    <Sheet title="By the fire">
      <div className="talk"><CatFace coat={g.coat} /><p>{!n ? 'Nothing is waiting. Solve a chamber or fight a duel, and its questions will find their way here.'
        : due.length ? `${due.length} ${due.length === 1 ? 'question has' : 'questions have'} come back to you${fresh.length ? `, and ${fresh.length} new` : ''}. Meeting a question again just as it starts to fade is one of the surest ways to keep it.`
          : `${n} new ${n === 1 ? 'question' : 'questions'} from halls you have opened. There is no clock here.`}</p></div>
      <p className="nights"><b>{g.nights}</b> {g.nights === 1 ? 'night' : 'nights'} by the fire{g.streak > 1 && <>, <b>{g.streak}</b> in a row</>}.</p>
      {kept ? <p>Tonight is already kept. More is always welcome.</p> : n > 0 && <p>Keep tonight’s fire for 5 extra moonfish. Missing a single day will not break your run.</p>}
      {n > 0 && <button className="btn" onClick={() => { sfx('meow'); g.go('review') }}>Go over them now</button>}
    </Sheet>
  )
}

function Games() {
  const best = useGame(s => s.games)
  return (
    <Sheet title="Lantern festival" wide>
      <p>Six short games. Every one trains something the ACT asks for, and the questions change each time.</p>
      <div className="games">{GAME_IDS.map(id => { const m = GAMES[id]; return (
        <button key={id} className="room" style={{ '--accent': m.theme.accent } as React.CSSProperties} onClick={() => play(id)}><b>{m.name}</b><em>{m.trains}</em><span>{m.line}</span><small>{best[id] === undefined ? 'Not played yet' : `Best ${best[id]} of 12`}</small></button>) })}
        <button className="room" style={{ '--accent': '#7db4ee' } as React.CSSProperties} onClick={() => openBench()}><b>Algebra bench</b><em>Solving equations</em><span>Drop action tiles on a row and watch it become the next one. Practice, or bring your own equation.</span><small>A moonfish for each one you solve</small></button></div>
    </Sheet>
  )
}

export function Panels() {
  const p = useGame(s => s.panel)
  return p === 'map' ? <MapPanel /> : p === 'codex' ? <Codex /> : p === 'tailor' ? <Tailor /> : p === 'settings' ? <Settings /> : p === 'help' ? <Help /> : p === 'fire' ? <Fire /> : p === 'save' ? <SavePanel /> : p === 'games' ? <Games /> : p === 'bench' ? <Bench /> : null
}
