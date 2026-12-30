import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { GAME_IDS, HALLS, priceOf, type GameId, type HallId } from './catalog'

export type ModuleId = 'english' | 'math' | 'reading' | 'science' | 'writing'
export const MODULE_IDS: ModuleId[] = ['english', 'math', 'reading', 'science', 'writing']
export type { HallId }
export type Coat = 'seal' | 'blue' | 'chocolate' | 'lilac' | 'flame'
export type Hat = 'none' | 'leaf' | 'wizard' | 'crown'
export type View = 'title' | 'world' | 'lesson' | 'gate' | 'review' | 'game'
export type Panel = null | 'map' | 'codex' | 'tailor' | 'settings' | 'help' | 'fire' | 'save' | 'games' | 'bench'
/** What to put on the algebra bench. With no equation it opens on the practice shelf. */
export interface BenchJob { work?: { eq: string; for?: string; positive?: boolean }; back?: string; ask?: { stem: string; choices: string[] }; onSolve?: () => void }
export type Near = null | ModuleId | 'fire' | 'tailor' | 'gate' | 'fair'

export interface Progress { steps: string[]; trial: number | null }
/** box 0 = missed, higher = remembered longer. due = local day number. */
export interface Memory { box: number; due: number }
const fresh = () => Object.fromEntries(HALLS.map(id => [id, { steps: [], trial: null }])) as unknown as Record<HallId, Progress>

export interface Saved {
  progress: Record<HallId, Progress>
  fish: string[]          // ids of moonfish picked up on the island
  earned: number          // moonfish won in lessons and duels
  owned: string[]         // wardrobe items bought
  coat: Coat; cape: string; hat: Hat
  memory: Record<string, Memory>
  nights: number; streak: number; lastNight: number   // campfire sessions
  gateBest: number
  games: Partial<Record<GameId, number>>   // best score in each festival game, out of 12
  essay: string
  /** Volumes run from 0 to 10. */
  soundVol: number; musicVol: number; muted: boolean; quality: 'high' | 'low'
  seenHelp: boolean
}
export interface State extends Saved {
  view: View; mod: HallId; game: GameId; panel: Panel; near: Near; toast: string | null
  spot: [number, number] | null; bench: BenchJob
  /** Progress read from a link, waiting for the player to accept it. */
  incoming: Saved | null
  go: (view: View, mod?: HallId) => void
  open: (p: Panel) => void
  say: (t: string) => void
  solveStep: (m: HallId, step: string) => void
  finishTrial: (m: HallId, accuracy: number, fish: number) => void
  answer: (qid: string, right: boolean) => void
  finishNight: () => void
  /** Records a festival score and returns the moonfish it earned. */
  finishGame: (points: number) => number
  pick: (id: string) => void
  buy: (id: string) => boolean
  erase: () => void
}

/** Days since 1 January 2026 in the player's own time zone. */
export const today = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5)
const WAIT = [0, 1, 3, 7, 14, 30]
export const nextMemory = (m: Memory | undefined, right: boolean, day = today()): Memory => {
  const box = right ? Math.min(5, (m?.box ?? 0) + 1) : 0
  return { box, due: day + WAIT[box] }
}
export const dueNow = (memory: Record<string, Memory>, day = today()) =>
  Object.keys(memory).filter(k => memory[k].due <= day).sort((a, b) => memory[a].box - memory[b].box || memory[a].due - memory[b].due)

export const blank = (): Saved => ({
  progress: fresh(), fish: [], earned: 0, owned: ['cape:#2f6fe0', 'coat:seal', 'hat:none'],
  coat: 'seal', cape: '#2f6fe0', hat: 'none', memory: {}, nights: 0, streak: 0, lastNight: -9, gateBest: 0, games: {}, essay: '',
  soundVol: 7, musicVol: 6, muted: false, quality: 'high', seenHelp: false,
})
export const pickSaved = (s: Saved): Saved => Object.fromEntries((Object.keys(blank()) as (keyof Saved)[]).map(k => [k, s[k]])) as unknown as Saved

/** Reads any older save into today's shape. New halls start empty; nothing already earned is dropped. */
export function upgrade(old: unknown): Saved {
  const o = (old ?? {}) as Partial<Saved> & { missed?: string[]; sound?: boolean; music?: boolean }, b = blank()
  // Before there were volumes, each was only on or off.
  if (o.sound === false) b.soundVol = 0
  if (o.music === false) b.musicVol = 0
  const progress = { ...b.progress }
  for (const [k, v] of Object.entries(o.progress ?? {})) progress[k as HallId] = { steps: v.steps ?? [], trial: v.trial ?? null }
  const memory = { ...o.memory }
  for (const id of o.missed ?? []) memory[id] ??= { box: 0, due: 0 }
  return pickSaved({ ...b, ...o, progress, memory, games: { ...o.games } })
}

/** Settings that belong to this device, not to the player. */
export const device = (s: Saved) => ({ soundVol: s.soundVol, musicVol: s.musicVol, muted: s.muted, quality: s.quality })
export const KEY = 'act-well-v1', BACKUP = 'act-well-backup'
/** Keeps the save as it was before anything that rewrites it, so it can be undone. */
export function backup() { try { localStorage.setItem(BACKUP, JSON.stringify(pickSaved(useGame.getState()))) } catch { /* storage may be blocked */ } }
export function restore() {
  try {
    const raw = localStorage.getItem(BACKUP)
    if (!raw) return false
    const now = pickSaved(useGame.getState())
    useGame.setState({ ...upgrade(JSON.parse(raw)), ...device(now) })
    localStorage.setItem(BACKUP, JSON.stringify(now))
    return true
  } catch { return false }
}
export const hasBackup = () => { try { return !!localStorage.getItem(BACKUP) } catch { return false } }

let toastTimer: ReturnType<typeof setTimeout>
export const useGame = create<State>()(persist((set, get) => ({
  ...blank(), view: 'title', mod: 'english', game: GAME_IDS[0], panel: null, near: null, toast: null, spot: null, bench: {}, incoming: null,
  go: (view, mod) => set(s => ({ view, mod: mod ?? s.mod, panel: null, near: null })),
  open: panel => set({ panel }),
  say: toast => { clearTimeout(toastTimer); set({ toast }); toastTimer = setTimeout(() => set({ toast: null }), 3200) },
  solveStep: (m, step) => {
    const p = get().progress[m]
    if (p.steps.includes(step)) return
    set(s => ({ earned: s.earned + 2, progress: { ...s.progress, [m]: { ...p, steps: [...p.steps, step] } } }))
  },
  finishTrial: (m, accuracy, fish) => set(s => {
    const p = s.progress[m]
    return { earned: s.earned + fish, progress: { ...s.progress, [m]: { ...p, trial: Math.max(p.trial ?? 0, accuracy) } } }
  }),
  answer: (qid, right) => set(s => ({ memory: { ...s.memory, [qid]: nextMemory(s.memory[qid], right) } })),
  finishNight: () => set(s => {
    const day = today()
    if (s.lastNight === day) return {}
    // Missing a single day does not break the streak.
    return { nights: s.nights + 1, streak: day - s.lastNight <= 2 ? s.streak + 1 : 1, lastNight: day, earned: s.earned + 5 }
  }),
  finishGame: points => {
    const s = get(), was = s.games[s.game] ?? 0, fish = Math.ceil(points / 3) + Math.max(0, points - was)
    set({ earned: s.earned + fish, games: { ...s.games, [s.game]: Math.max(was, points) } })
    return fish
  },
  pick: id => { if (!get().fish.includes(id)) set(s => ({ fish: [...s.fish, id] })) },
  buy: id => {
    const s = get()
    if (s.owned.includes(id)) return true
    if (purse(s) < priceOf(id)) return false
    set({ owned: [...s.owned, id] })
    return true
  },
  erase: () => { backup(); set({ ...blank(), ...device(get()), view: 'title', panel: null, spot: null }) },
}), { name: KEY, partialize: s => pickSaved(s) as unknown as State, merge: (saved, now) => ({ ...now, ...upgrade(saved) }) }))

/** What was spent is worked out from what is owned, so merging two saves can never charge twice. */
export const purse = (s: Pick<Saved, 'fish' | 'earned' | 'owned'>) => s.fish.length + s.earned - s.owned.reduce((n, id) => n + priceOf(id), 0)
/** A shrine's relic is earned by beating the guardian of its first hall. */
export const hasRelic = (m: ModuleId) => useGame.getState().progress[m].trial !== null
export const useRelic = (m: ModuleId) => useGame(s => s.progress[m].trial !== null)
export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const touchy = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
