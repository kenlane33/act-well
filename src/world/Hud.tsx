import { useEffect, useRef, useState } from 'react'
import { sfx } from '../engine/audio'
import { HALL_LIST, MODULES, doorOf, HALLS_BY_ID } from '../modules'
import { nightPool } from '../lesson/Lesson'
import { MODULE_IDS, purse, today, touchy, useGame, type ModuleId, type Near, type Panel } from '../store'
import { Mute } from './Sound'
import { input } from './World'

export const FishIcon = () => <svg className="fish" viewBox="0 0 28 18" aria-hidden="true"><path d="M1 3l6 6-6 6c-1-4-1-8 0-12z" /><ellipse cx="16" cy="9" rx="11" ry="7" /><circle cx="21.5" cy="7.5" r="1.5" fill="#16324a" /></svg>

function act(near: Near) {
  const g = useGame.getState()
  if (!near) return
  if (near === 'fire') g.open('fire')
  else if (near === 'tailor') { sfx('meow'); g.open('tailor') }
  else if (near === 'fair') { sfx('meow'); g.open('games') }
  else if (near === 'gate') {
    if (MODULE_IDS.filter(id => g.progress[id].trial !== null).length >= 2) { sfx('meow'); g.go('gate') }
    else g.say('The Moon Gate sleeps until you carry two relics.')
  } else { sfx('meow'); g.go('lesson', doorOf(near, g.progress)) }
}
const LABEL = { fire: 'Rest by the fire', tailor: 'Visit the tailor', gate: 'Step into the Moon Gate', fair: 'Join the lantern festival' }
const KEYS: Record<ModuleId, string> = { english: 'Bridge mended', math: 'Space twice', reading: 'Always on', science: 'Hold Space', writing: 'Shift' }
const TOUCH: Record<ModuleId, string> = { ...KEYS, math: 'Jump twice', science: 'Hold Jump', writing: 'Dash' }

function Stick({ dash }: { dash: boolean }) {
  const [p, setP] = useState([0, 0]), id = useRef<number | null>(null), box = useRef<HTMLDivElement>(null)
  const set = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y))
    input.x = x / l; input.y = -y / l; setP([x / l, y / l])
  }
  const end = () => { id.current = null; input.x = input.y = 0; setP([0, 0]) }
  return (
    <div className="touch">
      <div className="stick" ref={box} onPointerDown={e => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); set(e) }} onPointerMove={e => { if (id.current === e.pointerId) set(e) }} onPointerUp={end} onPointerCancel={end}>
        <i style={{ transform: `translate(${p[0] * 34}px, ${p[1] * 34}px)` }} /></div>
      <div className="pads">
        {dash && <button onPointerDown={() => { input.dash = true }}>Dash</button>}
        <button className="jump" onPointerDown={() => { input.jump = true; input.keys.add('glide') }} onPointerUp={() => input.keys.delete('glide')} onPointerCancel={() => input.keys.delete('glide')} onPointerLeave={() => input.keys.delete('glide')}>Jump</button>
      </div>
    </div>
  )
}

export function Hud() {
  const g = useGame()
  const relics = MODULE_IDS.filter(id => g.progress[id].trial !== null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.repeat) return
      const s = useGame.getState()
      if (s.panel) return
      if (e.code === 'KeyE' || e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); act(s.near) }
      if (e.code === 'KeyM') s.open('map')
      if (e.code === 'KeyC') s.open('codex')
      if (e.code === 'KeyG') s.open('games')
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const deeper = HALL_LIST.filter(h => h.relic.kitten), found = deeper.filter(h => g.progress[h.hall].trial !== null).length
  const night = nightPool(g), waiting = night.due.length + night.fresh.length, keys = touchy() ? TOUCH : KEYS
  const goal = relics.length === 0 ? 'Follow a beam of light to any shrine.' : relics.length < 2 ? 'Win one more relic to wake the Moon Gate.' : relics.length < 5 ? `${5 - relics.length} ${relics.length === 4 ? "shrine remains" : "shrines remain"}. The Moon Gate is awake.` : found < deeper.length ? `Kittens found: ${found} of ${deeper.length}. The rest wait in the deeper halls.` : 'Everyone is home. Keep the fire going, and face the Moon Judge.'
  const nav: [Panel, string][] = [['map', 'Map'], ['games', 'Games'], ['codex', 'Codex'], ['save', 'Save'], ['help', 'Help'], ['settings', 'Settings']]
  // Buttons hand focus back to the game so that Space keeps jumping.
  const open = (p: Panel) => (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.blur(); sfx('tap'); g.open(p) }
  return (
    <div className="hud">
      <div className="hud-tl"><p className="purse"><FishIcon /><b>{purse(g)}</b> moonfish</p><p className="goal">{goal}</p>{g.lastNight !== today() && waiting > 0 && relics.length > 0 && <p className="goal night">{g.streak > 1 && today() - g.lastNight <= 2 ? `${g.streak} nights kept. ` : ''}{waiting} {waiting === 1 ? 'question waits' : 'questions wait'} by the fire.</p>}</div>
      <nav className="hud-tr">{nav.map(([p, t]) => <button key={t} className="btn small" onClick={open(p)}>{t}</button>)}</nav>
      <Mute />
      {relics.length > 0 && <ul className="relics">{relics.map(id => <li key={id} style={{ '--accent': MODULES[id].theme.accent } as React.CSSProperties}><i /><span>{MODULES[id].relic.name}<small>{keys[id]}</small></span></li>)}</ul>}
      {g.near && !g.panel && <button className="prompt" onClick={() => act(g.near)}><kbd>E</kbd>{g.near in LABEL ? LABEL[g.near as keyof typeof LABEL] : <>Enter {HALLS_BY_ID[doorOf(g.near as ModuleId, g.progress)].shrine}<small>{MODULES[g.near as ModuleId].section}</small></>}</button>}
      <Stick dash={relics.includes('writing')} />
    </div>
  )
}
