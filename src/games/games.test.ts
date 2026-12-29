import { expect, test } from 'bun:test'
import { HERD, HUNT, PAIRS, PATH_NUM, PATH_TEXT, RAIN, ROOF, shuffle } from './data'

test('made-up maths always has one right answer and two different wrong ones', () => {
  for (const make of RAIN) for (let i = 0; i < 400; i++) { const a = make(Math.random); expect({ a, n: new Set(a.opts).size }).toEqual({ a, n: 3 }); expect(a.ask + a.opts + a.why).not.toMatch(/NaN|undefined|\d\.\d{4,}/) }
})
test('rooftops have three different ledges', () => { for (const a of ROOF) { expect(new Set(a.opts).size).toBe(3); expect(a.ask).toMatch(/___|\[ \]/) } expect(new Set(ROOF.map(a => a.ask)).size).toBe(ROOF.length) })
test('each pen gets at least three kittens, and there are enough for a game', () => {
  for (const h of HERD) { expect(h.items.length).toBeGreaterThanOrEqual(12); for (let p = 0; p < 3; p++) expect(h.items.filter(i => i[1] === p).length).toBeGreaterThanOrEqual(3); expect(new Set(h.items.map(i => i[0])).size).toBe(h.items.length) }
})
test('no two lanterns on a board say the same thing', () => { for (const m of PAIRS) { expect(m.pairs.length).toBeGreaterThanOrEqual(6); expect(new Set(m.pairs.flatMap(p => [p[0], p[1]])).size).toBe(m.pairs.length * 2) } })
test('the spoiled word is in its sentence exactly once', () => { for (const h of HUNT) if (h.bad) expect({ t: h.text, n: h.text.split(' ').filter(w => w.replace(/[.,?!]+$/, '') === h.bad).length }).toEqual({ t: h.text, n: 1 }) })
test('stones can always be put in order', () => {
  for (const make of PATH_NUM) for (let i = 0; i < 300; i++) { const o = make(Math.random); expect(o.items.length).toBe(4); expect(new Set(o.items.map(x => x.label)).size).toBe(4) }
  for (const o of PATH_TEXT) expect(o.items.length).toBe(4)
  expect(shuffle([1, 2, 3]).sort()).toEqual([1, 2, 3])
})
