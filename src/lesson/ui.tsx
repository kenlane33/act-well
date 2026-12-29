import { useEffect, useState, type ReactNode } from 'react'
import { heard, sfx } from '../engine/audio'
import { Burst, emit } from '../engine/particles'
import { Arena, InScene, Shot, type Theme } from '../engine/stage'
import type { V3 } from '../engine/toon'
import { HINTS } from './hints'

/** The 3D half of a step. */
export function Scene({ theme, at = [0, 4.2, 12.5], look = [0, 2, 0], wide = 12, burst = 0, burstAt, disc, children }:
  { theme: Theme; at?: V3; look?: V3; wide?: number; burst?: number; burstAt?: V3; disc?: boolean; children: ReactNode }) {
  // The solve and relic tunes always come with confetti, whichever puzzle played them.
  useEffect(() => {
    const f = (n: string) => { if (n !== 'solve' && n !== 'relic') return; for (const x of [-4.5, 4.5]) emit('confetti', [x, 1, 1], { n: n === 'relic' ? 80 : 45 }); emit('ring', [0, 0.4, 0], { c: theme.accent, size: 1.4, v: 1.5 }) }
    heard.add(f); return () => { heard.delete(f) }
  }, [theme])
  return (
    <InScene>
      <Arena theme={theme} disc={disc}>{children}</Arena>
      <Shot at={at} look={look} wide={wide} />
      <Burst go={burst} p={burstAt} c={theme.accent} kind={['star', 'spark', 'ring']} n={22} />
    </InScene>
  )
}

export function Chips<T extends string | number>({ label, options, value, done = [], onPick, disabled }:
  { label?: string; options: { v: T; t: ReactNode }[]; value?: T | null; done?: T[]; onPick: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {label && <span className="chips-label">{label}</span>}
      {options.map(o => (
        <button key={o.v} className={'chip' + (value === o.v ? ' on' : '') + (done.includes(o.v) ? ' done' : '')} aria-pressed={value === o.v}
          disabled={disabled} onClick={() => { sfx('tap'); onPick(o.v) }}>{o.t}</button>
      ))}
    </div>
  )
}

export function Dial({ id, label, value, min, max, step = 1, show, onChange, disabled }:
  { id: string; label: string; value: number; min: number; max: number; step?: number; show?: ReactNode; onChange: (n: number) => void; disabled?: boolean }) {
  const set = (n: number) => { const v = Math.min(max, Math.max(min, Math.round(n / step) * step)); if (v !== value) { sfx('tap'); onChange(v) } }
  return (
    <div className="dial">
      <label htmlFor={id}>{label}</label><output htmlFor={id}>{show ?? value}</output>
      <button aria-label={'Lower ' + label} disabled={disabled || value <= min} onClick={() => set(value - step)}>−</button>
      <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={e => set(+e.target.value)} />
      <button aria-label={'Raise ' + label} disabled={disabled || value >= max} onClick={() => set(value + step)}>+</button>
    </div>
  )
}

export type Note = { t: ReactNode; k: 'good' | 'bad' | 'hint' } | null
export function Say({ note }: { note: Note }) {
  return <div className={'say ' + (note?.k ?? 'hint')} role="status" aria-live="polite">{note?.t}</div>
}

/** Help on request, one line at a time: a nudge, the method, then the answer. `at` is the round, and a new round starts folded. */
export function Help({ k, at = 0, off = false }: { k: string; at?: number; off?: boolean }) {
  const [open, setOpen] = useState({ at, n: 0 })
  const lines = HINTS[k][at], n = open.at === at ? open.n : 0
  if (off) return null
  return (
    <div className="help" aria-live="polite">
      {n > 0 && <ol>{lines.slice(0, n).map((t, i) => <li key={i} className={i === lines.length - 1 ? 'answer' : ''}>{t}</li>)}</ol>}
      {n < lines.length && <button className="help-ask" onClick={() => { sfx('tap'); setOpen({ at, n: n + 1 }) }}>{n === 0 ? 'Stuck? Get a hint' : n < lines.length - 1 ? 'Another hint' : 'Show me the answer'}</button>}
    </div>
  )
}

/** Small progress row: how many of the step's goals are met. */
export function Tally({ have, of, what }: { have: number; of: number; what: string }) {
  return (
    <p className="tally"><span className="pips" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i < have ? 'on' : ''} />)}</span>{have} of {of} {what}</p>
  )
}
