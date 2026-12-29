import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CatAnim } from '../engine/Cat'
import type { Theme } from '../engine/stage'
import { M, type V3 } from '../engine/toon'
import { useGame } from '../store'

export interface Miss { q: string; a: string; why: string }
export interface GameProps { theme: Theme; onDone: (points: number, missed: Miss[]) => void }
export const FULL = 12

/** Counts rounds and points, and hands the finished run back. */
export function useRun(rounds: number, onDone: GameProps['onDone']) {
  const [at, setAt] = useState(0), [points, setPoints] = useState(0), [streak, setStreak] = useState(0), missed = useRef<Miss[]>([])
  return {
    at, points, streak, rounds,
    win: (n = 1) => { setPoints(p => p + n); setStreak(s => s + 1) },
    miss: (m: Miss) => { missed.current.push(m); setStreak(0) },
    next: () => { if (at + 1 >= rounds) onDone(points, missed.current); else setAt(at + 1) },
  }
}
export function Head({ run, name, what }: { run: ReturnType<typeof useRun>; name: string; what: string }) {
  return (
    <>
      <h1>{name}</h1>
      <p className="tally"><span className="pips" aria-hidden="true">{Array.from({ length: FULL }, (_, i) => <i key={i} className={i < run.points ? 'on' : ''} />)}</span>{what} {Math.min(run.at + 1, run.rounds)} of {run.rounds}{run.streak > 1 && <b className="combo">{run.streak} in a row</b>}</p>
    </>
  )
}

export const paused = () => !!useGame.getState().panel || document.hidden
/** Key presses while no menu is open. Buttons keep Enter and Space for themselves. */
export function useKeys(f: (code: string, e: KeyboardEvent) => void) {
  const now = useRef(f); now.current = f
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || paused()) return
      if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return
      now.current(e.code, e)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
}
export const digit = (code: string) => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(code); return m ? +m[1] - 1 : -1 }
/** Runs `f` a moment after `on` becomes true, unless the player leaves first. */
export function useAfter(on: boolean, ms: number, f: () => void) {
  const now = useRef(f); now.current = f
  useEffect(() => { if (!on) return; const t = setTimeout(() => now.current(), ms); return () => clearTimeout(t) }, [on, ms])
}

/** Carries its children to `to`, in an arc if `lift` is set. Turns to face the way it goes if `turn` is set. */
export function Go({ to, anim, lift = 0, speed = 9, turn = false, face = 0, scale = 1, children }: { to: V3; anim?: RefObject<CatAnim>; lift?: number; speed?: number; turn?: boolean; face?: number; scale?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!), s = useRef({ a: to, b: to, k: 1, time: 1 })
  useFrame((_, raw) => {
    const q = s.current, g = ref.current, dt = Math.min(raw, 0.05)
    if (q.b[0] !== to[0] || q.b[1] !== to[1] || q.b[2] !== to[2]) { q.a = [g.position.x, g.position.y, g.position.z]; q.b = to; q.k = 0; q.time = Math.max(0.25, Math.hypot(to[0] - q.a[0], to[1] - q.a[1], to[2] - q.a[2]) / speed) }
    const moving = q.k < 1
    q.k = Math.min(1, q.k + dt / q.time)
    g.position.set(q.a[0] + (q.b[0] - q.a[0]) * q.k, q.a[1] + (q.b[1] - q.a[1]) * q.k + Math.sin(q.k * Math.PI) * lift, q.a[2] + (q.b[2] - q.a[2]) * q.k)
    if (anim) { anim.current.air = moving && lift > 0; anim.current.speed = moving && !lift ? speed : 0 }
    const want = turn && moving ? Math.atan2(q.b[0] - q.a[0], q.b[2] - q.a[2]) : face, d = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y))
    g.rotation.y += d * (1 - Math.exp(-12 * dt))
  })
  return <group ref={g => { if (g && !ref.current) { g.position.set(...to); g.rotation.y = face } ref.current = g! }} scale={scale}>{children}</group>
}

export function Lantern({ c = '#ffb04a', ...rest }: { c?: string; position?: V3 }) {
  return <group {...rest}><M g="cyl" a={[0.2, 0.2, 0.42, 10]} c={c} glow={1.5} /><M g="cyl" a={[0.13, 0.22, 0.12, 10]} c="#5a3440" p={[0, 0.27, 0]} /><M g="cyl" a={[0.22, 0.13, 0.12, 10]} c="#5a3440" p={[0, -0.27, 0]} /></group>
}
/** The bottom of the panel once a round is settled. */
export function Told({ right, children, onNext, last }: { right: boolean; children: ReactNode; onNext?: () => void; last?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  return <div className="told" ref={ref}><div className={'say ' + (right ? 'good' : 'bad')} role="status">{children}</div>{onNext && <button className="btn" onClick={onNext}>{last ? 'See how you did' : 'Next'}</button>}</div>
}
