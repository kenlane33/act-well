import { insert, pieces, plain } from './ask'
import { HALL_LIST } from '../modules'
import { expect, test } from 'bun:test'
import { act, amounts, evaluate, holds, lettersIn, num, parse, show, str, targets, terms, vr, type Aim, type BothOp, type Line, type Move, type SpotOp } from './engine'
import { check, distance, formula, next, settled, worry } from './coach'
import { LEVELS } from './problems'
import { WORK } from './work'
import { QUESTIONS } from '../catalog'

const X: Aim = { v: 'x' }
const both = (eq: string, op: BothOp, a?: string, aim = X) => { const r = act(parse(eq), { t: 'both', op, a: a ? parse(a).l : undefined }, aim); return 'no' in r ? r.no : r.out.map(show).join(' | ') }
const spot = (eq: string, op: SpotOp, n = 0, aim = X) => { const t = targets(parse(eq), op, aim); return t[n]?.out.map(show).join(' | ') ?? null }
const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
const OPS: SpotOp[] = ['combine', 'multiply', 'divide', 'power', 'root', 'distribute', 'factor', 'split', 'formula']
const solve = (eq: string, aim: Aim) => { let row = [parse(eq)]; const said: string[] = []; for (let n = 0; n < 30 && !settled(row, aim); n++) { const s = next(row, aim); if (!s) return null; const r = act(row[s.i], s.move, aim); if ('no' in r) return null; said.push(s.say); row = [...row.slice(0, s.i), ...r.out, ...row.slice(s.i + 1)] } return { row, said } }
const answer = (eq: string, v = 'x') => solve(eq, { v })?.row.map(show).join(' | ')

test('typing', () => {
  for (const [a, b] of [['4x−3=8', '4x - 3 = 8'], ['2(x+3) <= 10', '2(x + 3) ≤ 10'], ['x²−5x−14=0', 'x^2 - 5x - 14 = 0'], ['sqrt(x+3)=5', '√(x + 3) = 5'], ['0.5x = 1.25', '(1/2)x = 5/4'], ['3x/2', '3x/2'], ['-(x+1)=2', '-(x + 1) = 2'], ['6/4', '6/4']]) expect(show(parse(a))).toBe(b)
  for (const bad of ['', '4x=', '4x=3=2', '(x+1=2', '5/0', 'x$2', '=3', '2^9']) expect(() => parse(bad)).toThrow()
})
test('both sides', () => {
  expect(both('4x-3=8', 'add', '3')).toBe('4x = 11')
  expect(both('4x=11', 'div', '4')).toBe('x = 11/4')
  expect(both('4x+2x-3=9', 'add', '3')).toBe('4x + 2x = 12')
  expect(both('2(x+3)=10', 'div', '2')).toBe('x + 3 = 5')
  expect(both('x/3+2=5', 'mul', '3')).toBe('x + 6 = 15')
  expect(both('(x+1)/2=(x-3)/5', 'mul', '10')).toBe('5(x + 1) = 2(x - 3)')
  expect(both('12/x=4', 'mul', 'x')).toBe('12 = 4x')
  expect(both('3x+2y=8', 'sub', '3x')).toBe('2y = 8 - 3x')
  expect(both('-2x+7>1', 'sub', '7')).toBe('-2x > -6')
  expect(both('-2x>-6', 'div', '-2')).toBe('x < 3')
  expect(both('x^2=49', 'rt')).toBe('x = 7 | x = -7')
  expect(both('(x-3)^2=16', 'rt')).toBe('x - 3 = 4 | x - 3 = -4')
  expect(both('x^2=12', 'rt')).toBe('x = 2√(3) | x = -2√(3)')
  expect(both('√(x+3)=5', 'sq')).toBe('x + 3 = 25')
})
test('one place', () => {
  expect(spot('4+2', 'combine')).toBe('6'); expect(spot('4x+2x=12', 'combine')).toBe('6x = 12'); expect(spot('4x+3+2x=9', 'combine')).toBe('6x + 3 = 9')
  expect(spot('4x+3=9', 'combine')).toBeNull(); expect(spot('x+x^2=9', 'combine')).toBeNull()
  expect(spot('3*4x=24', 'multiply')).toBe('12x = 24'); expect(spot('8x/4=6', 'divide')).toBe('2x = 6'); expect(spot('(4x+8)/4=6', 'divide')).toBe('x + 2 = 6')
  expect(spot('(x+3)^2=16', 'power')).toBe('x^2 + 6x + 9 = 16'); expect(spot('√49=x', 'root')).toBe('7 = x'); expect(spot('√12', 'root')).toBe('2√(3)')
  expect(spot('3(x+2)=9', 'distribute')).toBe('3x + 6 = 9'); expect(spot('5-(x+2)=9', 'distribute')).toBe('5 - x - 2 = 9'); expect(spot('(x+2)(x-7)=0', 'distribute')).toBe('x^2 - 5x - 14 = 0')
  expect(spot('x^2-5x-14=0', 'factor')).toBe('(x + 2)(x - 7) = 0'); expect(spot('x^2-25=0', 'factor')).toBe('(x + 5)(x - 5) = 0'); expect(spot('4x+8=0', 'factor')).toBe('4(x + 2) = 0'); expect(spot('2x^2+7x+3=0', 'factor')).toBe('(x + 3)(2x + 1) = 0')
  expect(spot('(x-7)(x+2)=0', 'split')).toBe('x - 7 = 0 | x + 2 = 0'); expect(spot('(x-7)(x+2)=5', 'split')).toBeNull()
  expect(spot('x^2-4x+1=0', 'formula')).toBe('x = 2 + √(3) | x = 2 - √(3)')
})
test('moves that would lose an answer are explained, not made', () => {
  expect(both('x^2=5x', 'div', 'x')).toContain('might be 0'); expect(both('4x=8', 'mul', '0')).toContain('0 = 0'); expect(both('4x=8', 'div', '0')).toContain('divided by 0')
  expect(both('x^2=-9', 'rt')).toContain('negative'); expect(both('3x^2=12', 'rt')).toContain('Divide'); expect(both('4x+2', 'add', '2')).toContain('one side'); expect(both('ax>4', 'div', 'a')).toContain('negative')
})
test('the tutor can finish every kind of problem', () => {
  expect(answer('4x-3=8')).toBe('x = 11/4'); expect(answer('3x+2y=8', 'y')).toBe('y = 4 - (3/2)x'); expect(answer('3(x+2)=2x+11')).toBe('x = 5')
  expect(answer('x^2-5x-14=0')).toBe('x = -2 | x = 7'); expect(answer('√(x+6)=x')).toBe('x = -2 | x = 3'); expect(answer('12/x=4')).toBe('3 = x'); expect(answer('ax+bx=c')).toBe('x = c/(a + b)')
  expect(answer('A=bh/2', 'h')).toBe('2A/b = h'); expect(answer('x^2-4x+1=0')).toBe('x = 2 + √(3) | x = 2 - √(3)'); expect(answer('2x+3=2x+5')).toBe('3 = 5'); expect(answer('(x+1)/2=(x-3)/5')).toBe('x = -11/3')
  expect(solve('2x/3+8=10', X)!.said.length).toBe(3); expect(answer('x(x+3)=10')).toBe('x = -5 | x = 2'); expect(answer('7-2x>1')).toBe('x < 3')
  expect(solve('2(x+3)-4x+1', { v: null })!.row.map(show)[0]).toBe('-2x + 7')
})
test('a false answer is caught by putting it back', () => {
  expect(check(parse('√(x+6)=x'), parse('x=-2'), 'x')!.ok).toBe(false); expect(check(parse('√(x+6)=x'), parse('x=3'), 'x')!.ok).toBe(true)
  expect(check(parse('4x-3=8'), parse('x=11/4'), 'x')).toEqual({ ok: true, text: '8 = 8' }); expect(check(parse('3x+2y=8'), parse('y=4-3x/2'), 'y')!.ok).toBe(true)
})
test('two hundred of each practice level can be solved, and the tray always holds the tile that is needed', () => {
  for (const L of LEVELS) for (let s = 1; s <= 200; s++) {
    const w = L.make(seeded(s * 7919)), aim: Aim = { v: w.for ?? 'x' }; let row = [parse(w.eq)]; const first = row[0]
    let n = 0
    for (; n < 25 && !settled(row, aim); n++) {
      const st = next(row, aim); if (!st) throw new Error(`stuck: ${w.eq} at ${row.map(show)}`)
      if (st.move.t === 'both' && st.move.a) { const m = st.move, have = amounts(row[st.i], m.op, aim).map(str); if (!have.includes(str(m.a!))) throw new Error(`${w.eq} at ${row.map(show)}: no ${m.op} ${str(m.a!)} in ${have}`) }
      const r = act(row[st.i], st.move, aim); if ('no' in r) throw new Error(`${w.eq}: ${r.no}`)
      row = [...row.slice(0, st.i), ...r.out, ...row.slice(st.i + 1)]
    }
    if (n === 25 || n === 0) throw new Error(`${L.id}: ${w.eq} took ${n}`)
    if (first.rel === '=') expect({ eq: w.eq, ok: row.some(l => check(first, l, aim.v!)?.ok !== false) }).toEqual({ eq: w.eq, ok: true })
  }
})
test('wandering at random never breaks an equation, and there is always a way home', () => {
  let lost = 0, rows = 0
  for (const L of LEVELS) for (let s = 1; s <= 60; s++) {
    const r = seeded(s * 104729), w = L.make(r), aim: Aim = { v: w.for ?? 'x' }, v = aim.v!, first = parse(w.eq), env: Record<string, number> = {}
    lettersIn(first).forEach((k, i) => { env[k] = 2.31 + i * 0.83 })
    const fin = solve(w.eq, aim)!.row, roots = first.rel === '=' ? fin.map(l => evaluate(l.l.k === 'var' && l.l.v === v ? l.r! : l.l, env)).filter(x => holds(first, { ...env, [v]: x })) : []
    let row: Line[] = [first]
    for (let n = 0; n < 7; n++) {
      const i = Math.floor(r() * row.length), line = row[i], moves: Move[] = [{ t: 'flip' }, { t: 'both', op: 'sq' }, { t: 'both', op: 'rt' }]
      for (const op of ['add', 'sub', 'mul', 'div'] as const) for (const a of amounts(line, op, aim)) moves.push({ t: 'both', op, a })
      for (const op of OPS) for (const t of targets(line, op, aim)) moves.push({ t: 'spot', op, at: t.at })
      const m = moves[Math.floor(r() * moves.length)]
      if (m.t === 'both' && m.op === 'sq' && r() < 0.8) continue
      const res = act(line, m, aim); if ('no' in res) continue
      const was = row; row = [...row.slice(0, i), ...res.out, ...row.slice(i + 1)]; rows++
      for (const x of roots) if (!row.some(l => holds(l, { ...env, [v]: x }))) throw new Error(`${w.eq}: ${v} = ${x} lost by ${JSON.stringify(m)}\n${was.map(show)}\n${row.map(show)}`)
      if (first.rel !== '=') for (const x of [-20, -3.3, 0.4, 2.9, 20]) if (holds(first, { x }) !== row.every(l => holds(l, { x }))) throw new Error(`${w.eq}: x = ${x} changed at ${row.map(show)}`)
      if (distance(row, aim) === null) lost++
    }
  }
  console.log(`wandered ${rows} rows, no way home from ${lost}`)
  expect(lost / rows).toBeLessThan(0.08)
})
test('the tutor waits, then speaks up', () => {
  expect(worry([4, 3], 5).level).toBe(0); expect(worry([4, 5], 5).level).toBe(0); expect(worry([4, 5, 6], 5).level).toBe(1); expect(worry([4, 5, 7, 8], 5)).toMatchObject({ level: 3, best: 0 })
  expect(worry([4, 3, null], 0)).toMatchObject({ level: 3, best: 1, why: 'lost' }); expect(worry([4], 50).level).toBe(1); expect(worry([4, 4, 4, 4, 4], 0).level).toBe(1)
})
test('huge numbers stop politely', () => { const r = act({ l: vr('x'), r: num(999999999999), rel: '=' }, { t: 'both', op: 'mul', a: num(99999) }, X); expect('no' in r).toBe(true) })
test('every question laid on the bench can be solved there', () => {
  for (const [id, w] of Object.entries(WORK)) { expect(QUESTIONS).toContain(id); expect({ id, ok: !!solve(w.eq, { v: parse(w.eq).r ? w.for ?? 'x' : null, positive: w.positive }) }).toEqual({ id, ok: true }) }
  const end = (id: string) => solve(WORK[id].eq, { v: WORK[id].for ?? 'x', positive: WORK[id].positive })!.row.map(show).join(' | ')
  expect(end('mc1')).toBe('h = 24'); expect(end('m2')).toBe('y = -3 + (2/3)x'); expect(end('mb4')).toBe('p = 72'); expect(end('mb1')).toBe('x = 97'); expect(end('m10')).toBe('m = 6')
})
test('the worked formula always ends where the tile does', () => {
  let n = 0
  for (let a = -4; a <= 4; a++) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c++) {
    if (!a) continue
    const line = parse(`${a}x^2 + ${b}x + ${c} = 0`), t = targets(line, 'formula', X)[0], f = formula(line)
    expect({ a, b, c, ok: !!f }).toEqual({ a, b, c, ok: !!t }); if (!t || !f) continue
    n++; expect(f.ends.length).toBe(t.out.length)
    for (const e of f.ends) expect(terms(e.at(-1)!).length).toBeLessThanOrEqual(2)
    const go = (l: ReturnType<typeof parse>['l'][]) => l.map(x => evaluate(x, {}).toFixed(9)).sort(); expect(go(f.ends.map(e => e.at(-1)!))).toEqual(go(t.out.map(o => o.r!)))
    for (const row of [f.inside, ...f.ends]) for (const s of row) expect(evaluate(s, {})).toBeCloseTo(evaluate(row[0], {}), 8)
  }
  expect(n).toBeGreaterThan(1500)
  expect(formula(parse('x^2-5x-14=0'))!.ends[0].map(e => show({ l: e, rel: '=' }))).toEqual(['(5 + 9)/2', '14/2', '7'])
})
test('a question breaks into pieces that go in whole', () => {
  const v = (s: string) => pieces(s).filter(p => p.v !== undefined).map(p => p.v)
  expect(v('What is the slope of the line 4x − 6y = 18?')).toEqual(['4x − 6y = 18']); expect(v('A studio charges a $25 fee plus $8 for each class.')).toEqual(['25', '8'])
  expect(v('through (−2, 7) and (4, −5)')).toEqual(['−2', '7', '4', '−5']); expect(v('If f(x) = 2x² − 3x + 1, what is x?')).toEqual(['2x² − 3x + 1', 'x'])
  expect(v('A 25% discount on 1,000 in the ratio 3:5')).toEqual(['25/100', '1000', '3/5']); expect(v('Three notebooks and two pens cost $13. I am a cat')).toEqual(['3', '2', '13']); expect(v('A 25-foot ladder')).toEqual(['25'])
  expect(v('tan A = 5/12. What is sin A?')).toEqual(['5/12']); expect(v('what is f(−2)?')).toEqual([])
  expect(v('C = 8(c + 25)')).toEqual(['C = 8(c + 25)']); expect(v('y = −(5/2)x + 1')).toEqual(['y = −(5/2)x + 1']); expect(v('perpendicular to y = −(2/5)x + 3?')).toEqual(['y = −(2/5)x + 3']); expect(v('equal to (x − 3)²?')).toEqual(['(x − 3)²'])
  expect(v('x = −2 and x = 7')).toEqual(['x = −2', 'x = 7']); expect(v('4% lower')).toEqual(['4/100'])
  for (const m of HALL_LIST) if (m.section.includes('Math')) for (const q of m.questions) for (const s of [plain(q.stem), ...q.choices]) {
    const ps = pieces(s); expect(ps.map(p => p.t).join('').replace(/\s+/g, ' ')).toBe(s.trim().replace(/\s+/g, ' ')); for (const p of ps) if (p.v !== undefined) parse(p.v)
  }
})
test('pieces keep their value when they land in the box', () => {
  const type = (...vs: string[]) => vs.reduce((b, v) => insert(b.text, b.at, v), { text: '', at: 0 }).text
  expect(type('4x − 6y = 18')).toBe('4x − 6y = 18'); expect(type('25', '8')).toBe('25 8'); expect(() => parse('25 8')).toThrow('side by side'); expect(type('8', 'c')).toBe('8 c'); expect(show(parse('8 c = 16'))).toBe('8c = 16')
  expect(insert('7 −', 3, '−2').text).toBe('7 − (−2)'); expect(insert('x =', 3, '−2').text).toBe('x = −2'); expect(insert('5 ×', 3, '2x + 1').text).toBe('5 × (2x + 1)'); expect(insert('12 ÷', 4, '3/5').text).toBe('12 ÷ (3/5)'); expect(insert('x = 4', 5, 'y = 2x + 1').text).toBe('y = 2x + 1')
})
