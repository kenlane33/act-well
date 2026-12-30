import { expect, test } from 'bun:test'
import { FISH_IDS, HALLS, QUESTIONS, STEPS } from './catalog'
import { HALL_LIST } from './modules'
import { decode, encode, join } from './save'
import { blank, dueNow, nextMemory, purse, upgrade } from './store'
import { FISH } from './world/terrain'

const rich = () => {
  const s = blank()
  s.progress.english = { steps: ['stand', 'lift'], trial: 0.8 }; s.progress.science2 = { steps: ['brew'], trial: null }
  s.fish = ['a1', 'g3']; s.earned = 321; s.owned.push('hat:wizard', 'coat:flame'); s.coat = 'flame'; s.hat = 'wizard'
  s.memory = { e1: { box: 0, due: 3 }, sb7: { box: 5, due: 99 } }; s.nights = 14; s.streak = 6; s.lastNight = 362; s.gateBest = 0.7; s.games = { rain: 12, path: 5 }
  return s
}
test('the catalog lists everything in the game', () => {
  expect(HALL_LIST.map(m => m.hall).sort()).toEqual([...HALLS].sort())
  expect(HALL_LIST.flatMap(m => m.steps.map(s => `${m.hall}/${s.id}`)).sort()).toEqual([...STEPS].sort())
  expect(HALL_LIST.flatMap(m => m.questions.map(q => q.id)).sort()).toEqual([...QUESTIONS].sort())
  expect(FISH.map(f => f.id).sort()).toEqual([...FISH_IDS].sort())
})
test('a code survives the trip, typed sloppily', () => {
  const s = rich(), back = decode(' ' + encode(s).toLowerCase().replaceAll('-', ' '))!
  expect(back.progress).toEqual(s.progress); expect(back.fish).toEqual(s.fish); expect(back.owned.sort()).toEqual(s.owned.sort())
  expect([back.coat, back.hat, back.earned, back.nights, back.streak, back.lastNight, back.gateBest]).toEqual(['flame', 'wizard', 321, 14, 6, 362, 0.7])
  expect(back.games).toEqual(s.games)
  expect(back.memory.e1.box).toBe(0); expect(back.memory.sb7.box).toBe(3)
  expect(decode('https://x.test/act/#p-' + encode(s))!.earned).toBe(321)
})
test('a damaged code is refused', () => {
  const c = encode(rich()), i = 8
  expect(decode(c.slice(0, i) + (c[i] === '7' ? '8' : '7') + c.slice(i + 1))).toBeNull()
  expect(decode('hello')).toBeNull(); expect(decode('')).toBeNull(); expect(decode(c.slice(0, -4))).toBeNull()
})
test('joining keeps the best of both and never charges twice', () => {
  const a = blank(), b = rich(); a.fish = ['a1', 'a2']; a.progress.english.trial = 1; a.progress.math.steps = ['ramp']; a.earned = 60; a.owned.push('hat:wizard')
  const j = join(a, b)
  expect(join({ ...a, games: { rain: 3, roof: 9 } }, b).games).toEqual({ rain: 12, roof: 9, path: 5 })
  expect(j.progress.english).toEqual({ steps: ['stand', 'lift'], trial: 1 }); expect(j.progress.math.steps).toEqual(['ramp'])
  expect(j.fish.sort()).toEqual(['a1', 'a2', 'g3']); expect(purse(j)).toBe(3 + 321 - 14 - 10)
})
test('old saves are upgraded, not dropped', () => {
  const s = upgrade({ progress: { english: { steps: ['stand'], trial: 0.6 } }, missed: ['e3'], fish: ['a4'], earned: 9 })
  expect(s.progress.english.trial).toBe(0.6); expect(s.progress.math3.steps).toEqual([]); expect(s.memory.e3.box).toBe(0); expect(s.earned).toBe(9)
})
test('misses return today, hits drift further out', () => {
  let m = nextMemory(undefined, false, 10); expect(dueNow({ x: m }, 10)).toEqual(['x'])
  const gaps = [1, 2, 3, 4, 5].map(() => { const d = 10; m = nextMemory(m, true, d); return m.due - d }); expect(gaps).toEqual([1, 3, 7, 14, 30])
})

test('volumes stay with the device, and old on or off switches carry over', () => {
  const old = upgrade({ sound: false, music: true })
  expect([old.soundVol, old.musicVol, old.muted]).toEqual([0, 6, false])
  const here = { ...blank(), soundVol: 3, musicVol: 0, muted: true }, there = decode(encode({ ...blank(), soundVol: 9 }))!
  const both = join(here, there)
  expect([both.soundVol, both.musicVol, both.muted]).toEqual([3, 0, true])
})
test('a code made before the fourth math hall still brings everything back', () => {
  // A real code from that version. Never edit it: if this fails, people's saved codes are broken.
  const s = decode('20P05-000JH-1054R-CH5NF-9PA9K-1HN20-FHRPF-W0E70-C0402-BJYF2-2620E-67GZ0-2YCCG-P0R00-4M5R8-SZ30S-ZS011-DHSEG-6V645-8E0S0-GG00X-ZG00W-03000-0C0TA-4CMNT-R')!, was: Record<string, [string[], number | null]> = {"english": [["lean", "lift"], null], "math": [["bench"], null], "reading": [["jobs", "proof"], 0.9], "science": [["graph"], null], "writing": [["thesis", "time"], null], "english2": [["post", "slash"], null], "english3": [["balloon", "mud"], 0.1], "math2": [["gates", "marbles"], 0.4], "math3": [["corner", "rope", "unwrap"], 0], "reading2": [["rings"], null], "science2": [["dive", "wheel"], 0.7]}
  for (const [h, [steps, trial]] of Object.entries(was)) expect([[...s.progress[h as keyof typeof s.progress].steps].sort(), s.progress[h as keyof typeof s.progress].trial]).toEqual([steps, trial])
  expect(s.earned).toBe(3838); expect(s.fish.length).toBe(11); expect(Object.keys(s.memory).length).toBe(87); expect(s.progress.math4).toEqual({ steps: [], trial: null })
})
