import { expect, test } from 'bun:test'
import { HALL_LIST, MODULES } from './modules'
import { drawFive } from './lesson/Lesson'
import { nextMemory, type Memory } from './store'
import { HINTS } from './lesson/hints'
import { BRIDGE, FISH, height, SHRINES, PILLARS } from './world/terrain'

const mods = HALL_LIST, qs = mods.flatMap(m => m.questions)

test('ids are unique', () => {
  expect(new Set(qs.map(q => q.id)).size).toBe(qs.length)
  for (const m of mods) expect(new Set(m.steps.map(s => s.id)).size).toBe(m.steps.length)
})
test('every question has four different choices, each explained', () => {
  for (const q of qs) {
    expect(new Set(q.choices).size).toBe(4)
    expect(q.why.length).toBe(4)
    for (const w of q.why) expect(w.length).toBeGreaterThan(15)
  }
})
test('no letter is a giveaway within a shrine', () => {
  for (const m of mods) for (let k = 0; k < 4; k++) expect(m.questions.filter(q => q.answer === k).length).toBeLessThanOrEqual(6)
})
test('three duels in a row show fifteen different questions, and a miss comes straight back', () => {
  for (const m of mods) {
    const mem: Record<string, Memory> = {}, seen: string[] = []
    for (let d = 0; d < 3; d++) for (const q of drawFive(m.questions, mem)) { seen.push(q.id); mem[q.id] = nextMemory(undefined, true, 1) }
    expect(new Set(seen).size).toBe(15)
    mem[m.questions[9].id] = nextMemory(undefined, false, 1)
    expect(drawFive(m.questions, mem)[0].id).toBe(m.questions[9].id)
  }
})
test('every shrine is complete', () => {
  for (const m of mods) { expect(m.steps.length).toBeGreaterThanOrEqual(m.hall in MODULES ? 4 : 3); expect(m.questions.length).toBeGreaterThanOrEqual(5) }
})
test('the mended bridge can be reached on foot', () => {
  for (let x = -36; x > BRIDGE.x2 - 0.5; x -= 0.5) expect(Math.abs(height(x, BRIDGE.z) - BRIDGE.y)).toBeLessThan(0.45)
})
test('shrines, pillars and moonfish stand on dry land', () => {
  for (const s of Object.values(SHRINES)) expect(height(s.x, s.z)).toBeGreaterThan(1.5)
  for (const p of PILLARS) expect(height(p.x, p.z)).toBeGreaterThan(0.8)
  for (const f of FISH) expect({ id: f.id, dry: height(f.x, f.z) > 0.6 }).toEqual({ id: f.id, dry: true })
})
test('every chamber has help that ends in an answer', () => {
  const ids = mods.flatMap(m => m.steps.map(s => s.id))
  expect(new Set(ids).size).toBe(ids.length)
  expect(Object.keys(HINTS).sort()).toEqual([...ids].sort())
  for (const rounds of Object.values(HINTS)) for (const r of rounds) { expect(r.length).toBe(3); for (const l of r) expect(l.length).toBeGreaterThan(8) }
})
