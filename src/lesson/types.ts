import type { ComponentType, ReactNode } from 'react'
import type { Coat, HallId, ModuleId } from '../store'
import type { Theme } from '../engine/stage'

export interface PlayProps { theme: Theme; solved: boolean; solve: () => void }
export interface Rule { title: string; body: string; example: string; trap: string }
export interface Step {
  id: string
  name: string
  /** The puzzle, asked before anything is explained. */
  hook: string
  Play: ComponentType<PlayProps>
  /** The codex page revealed once the player has found the idea by hand. */
  rule: Rule
}
export interface Question {
  id: string
  skill: string
  stem: ReactNode
  passage?: ReactNode
  choices: [string, string, string, string]
  answer: 0 | 1 | 2 | 3
  /** Why each choice is right or wrong, in choice order. */
  why: [string, string, string, string]
}
export type BossId = 'splicer' | 'golem' | 'moth' | 'fog' | 'page' | 'moon' | 'bell' | 'clutter' | 'dice' | 'web' | 'twins' | 'kraken' | 'engine' | 'blot' | 'owl'
/** `kitten`: a follower instead of a power. `howTouch`: the same help for touch screens. */
export interface Relic { name: string; gives: string; how: string; howTouch?: string; kitten?: Coat }
export interface Module {
  /** The shrine this hall belongs to. */
  id: ModuleId
  /** Its own key in the save. The first hall of a shrine shares the shrine's name and may leave this out. */
  hall?: HallId
  section: string
  shrine: string
  topic: string
  guide: { name: string; coat: Coat }
  greeting: string
  boss: { id: BossId; name: string; taunt: string }
  relic: Relic
  theme: Theme
  /** Official Enhanced ACT shape, and seconds per question it implies. */
  format: string
  pace: number
  steps: Step[]
  questions: Question[]
}
export type Hall = Module & { hall: HallId }
