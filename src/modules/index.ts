import { HALLS } from '../catalog'
import type { Hall, Module, Question } from '../lesson/types'
import type { HallId, ModuleId, Progress } from '../store'
import { BANK } from './bank'
import { english } from './english'
import { english2 } from './english2'
import { english3 } from './english3'
import { math } from './math'
import { math2 } from './math2'
import { math3 } from './math3'
import { math4 } from './math4'
import { math5 } from './math5'
import { reading } from './reading'
import { reading2 } from './reading2'
import { science } from './science'
import { science2 } from './science2'
import { writing } from './writing'
import { writing2 } from './writing2'

const RAW: Record<HallId, Module> = { english, math, reading, science, writing, english2, english3, math2, math3, math4, math5, reading2, science2, writing2 }
export const HALL_LIST: Hall[] = HALLS.map(hall => ({ ...RAW[hall], questions: [...RAW[hall].questions, ...BANK[hall]], hall }))
export const HALLS_BY_ID = Object.fromEntries(HALL_LIST.map(h => [h.hall, h])) as Record<HallId, Hall>
/** The first hall of each shrine, which is what stands on the island. */
export const MODULES: Record<ModuleId, Module> = { english, math, reading, science, writing }
export const hallsOf = (id: ModuleId) => HALL_LIST.filter(h => h.id === id)
/** Where a shrine's door leads: the first hall whose guardian still stands. */
export const doorOf = (id: ModuleId, progress: Record<HallId, Progress>) => (hallsOf(id).find(h => progress[h.hall].trial === null) ?? hallsOf(id)[0]).hall

const ALL = HALL_LIST.flatMap(h => h.questions)
export const findQuestions = (ids: string[]) => ids.map(i => ALL.find(q => q.id === i)).filter((q): q is Question => !!q)
export const hallOfQuestion = (id: string) => HALL_LIST.find(h => h.questions.some(q => q.id === id))!
