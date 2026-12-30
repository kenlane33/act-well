import { act, amounts, evaluate, has, holds, isNegative, letters, lettersIn, num, parse, quad, show, str, strip, targets, terms, type Aim, type Line, type Move, type N, type SpotOp } from './engine'

/*
 * The tutor. `next` finds one sensible move from any row, however strange, so the distance home is always known.
 * A row is never called wrong for being unusual: only the distance matters, and any order that shortens it is fine.
 */
export interface Step { i: number; move: Move; nudge: string; say: string }
const TIDY: SpotOp[] = ['multiply', 'root', 'power', 'divide', 'combine']
const zero = (n?: N) => n?.k === 'num' && n.n === 0
const deg = (n: N, v: string): number => n.k === 'var' ? +(n.v === v) : n.k === 'pow' ? n.e * deg(n.a[0], v) : n.k === 'mul' ? n.a.reduce((s, t) => s + deg(t, v), 0) : n.k === 'sum' ? Math.max(...n.a.map(t => deg(t, v))) : n.k === 'div' ? deg(n.a[0], v) : 0
const under = (n: N, f: (d: N) => boolean): N[] => n.k === 'div' ? (f(n.a[1]) ? [n.a[1]] : []) : n.k === 'mul' ? n.a.flatMap(t => under(t, f)) : []
export const word = (n: N) => str(n).replace(/-/g, '−').replace(/\*/g, ' · ').replace(/\^2/g, '²').replace(/\^3/g, '³')

/** 2x/3 is as simple as (2/3)x, so nobody has to rewrite it. */
const lowest = (n: N) => { if (n.k !== 'div' || n.a[1].k !== 'num' || n.a[1].d !== 1 || n.a[0].k !== 'mul' || n.a[0].a[0].k !== 'num') return false; let [a, b] = [Math.abs(n.a[0].a[0].n), Math.abs(n.a[1].n)]; while (b) [a, b] = [b, a % b]; return a === 1 }
/** Arithmetic that is ready to be done, wherever it is. Bracket work and splitting fractions are left alone here. */
function chore(line: Line, aim: Aim) {
  for (const op of TIDY) for (const t of targets(line, op, aim)) {
    if (op === 'divide' && t.on.length === 1) { const [s, ...p] = t.at.split('.'); let n: N = line[s as 'l' | 'r']!; for (const i of p) n = (n as { a: N[] }).a[+i]; if (lowest(n)) continue; if (n.k === 'div' && n.a[0].k === 'sum' && (n.a[1].k !== 'num' || (aim.v && has(n, aim.v)))) continue }
    if (op === 'power') { const [s, ...p] = t.at.split('.'); let n: N = line[s as 'l' | 'r']!; for (const i of p) n = (n as { a: N[] }).a[+i]; if (n.k === 'pow' && n.a[0].k === 'sum') continue }
    return { op, t }
  }
  return null
}
export type State = 'open' | 'done' | 'never' | 'always'
export function state(line: Line, aim: Aim): State {
  if (chore(line, aim)) return 'open'
  if (!line.r) return targets(line, 'distribute', aim).length || targets(line, 'power', aim).length || targets(line, 'divide', aim).length ? 'open' : 'done'
  const v = aim.v
  if (!v) return 'open'
  const L = has(line.l, v), R = has(line.r, v)
  if (!L && !R) { const env = Object.fromEntries(lettersIn(line).map((k, i) => [k, 1.37 + i * 0.71])); return holds(line, env) ? 'always' : letters(line.l).length + letters(line.r).length ? 'open' : 'never' }
  const alone = (a: N, b: N) => a.k === 'var' && a.v === v && !has(b, v)
  return alone(line.l, line.r) || alone(line.r, line.l) ? 'done' : 'open'
}

const CHORE: Record<string, [string, string]> = {
  multiply: ['Two things are waiting to be multiplied.', 'Use Multiply on it.'], root: ['There is a root you can work out.', 'Use Work out a root on it.'],
  power: ['There is a power you can work out.', 'Use Work out a power on it.'], divide: ['A fraction here can be made simpler.', 'Use Simplify a fraction on it.'],
  combine: ['Some terms on the same side match. Matching terms can become one.', 'Use Combine on them.'],
}
const spot = (i: number, op: SpotOp, at: string, nudge: string, say: string): Step => ({ i, move: { t: 'spot', op, at }, nudge, say })

export function next(row: Line[], aim: Aim): Step | null {
  for (let i = 0; i < row.length; i++) { const s = one(row[i], i, aim); if (s) return s; if (state(row[i], aim) === 'open') return null }
  return null
}
function one(line: Line, i: number, aim: Aim): Step | null {
  if (state(line, aim) !== 'open') return null
  const { l, r } = line, v = aim.v
  const both = (op: 'add' | 'sub' | 'mul' | 'div' | 'sq' | 'rt', nudge: string, say: string, a?: N): Step => ({ i, move: { t: 'both', op, a }, nudge, say })
  const cut = targets(line, 'split', aim)[0]
  if (cut) return spot(i, 'split', cut.at, 'Things multiply to make 0. What does that say about each of them?', 'Use Split. If a product is 0, one of its parts is 0.')
  const c = chore(line, aim)
  if (c) return spot(i, c.op, c.t.at, ...CHORE[c.op])
  const dist = () => { const t = targets(line, 'distribute', aim)[0]; return t ? spot(i, 'distribute', t.at, 'The brackets are keeping terms apart.', 'Use Distribute on the brackets.') : null }
  const open = () => { const t = targets(line, 'power', aim)[0]; return t ? spot(i, 'power', t.at, 'A squared bracket is hiding some terms.', 'Use Work out a power to open the squared bracket.') : null }
  if (!r) return dist() ?? open() ?? (() => { const t = targets(line, 'divide', aim)[0]; return t ? spot(i, 'divide', t.at, ...CHORE.divide) : null })()
  if (!v) return null
  const all = [...terms(l), ...terms(r)]
  // Bring the letter out from under a fraction, then clear number fractions around it.
  const low = all.flatMap(t => under(t, d => has(d, v)))[0]
  if (low) return both('mul', `${v} is stuck underneath. What would cancel the bottom of that fraction?`, `Multiply both sides by ${word(low)}.`, low)
  const vt = (n: N) => terms(n).filter(t => has(t, v)), L = vt(l), R = vt(r), from = (n: N) => n === l ? r : l
  const bottoms = [...L, ...R].map(t => t.k === 'div' && t.a[1].k === 'num' ? t.a[1].n : t.k === 'mul' && t.a[0].k === 'num' ? t.a[0].d : t.k === 'div' && t.a[1].k === 'mul' && t.a[1].a[0].k === 'num' ? t.a[1].a[0].n : 1)
  const all12 = bottoms.reduce((a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return a / x * b }, 1)
  const letterLow = [...L, ...R].flatMap(t => under(t, d => letters(d).length > 0))[0]

  if (L.length + R.length === 1) {
    // One place only: peel away everything around it, outermost first.
    const side = L.length ? l : r, T = (L[0] ?? R[0]), other = from(side), off = terms(side).find(t => t !== T)
    if (T.k === 'pow' && T.a[0].k === 'sum' && T.e !== 2) return null
    if (off) return isNegative(off) ? both('add', `Something is sitting beside the ${v} term. What would undo “${word(off)}”?`, `Add ${word(strip(off))} to both sides.`, strip(off)) : both('sub', `Something is sitting beside the ${v} term. What would undo “+ ${word(off)}”?`, `Subtract ${word(off)} from both sides.`, off)
    if (letterLow) return both('mul', 'Something is dividing it. What undoes dividing?', `Multiply both sides by ${word(letterLow)}.`, letterLow)
    if (all12 > 1) return both('mul', `The ${v} term is being divided. What undoes dividing?`, `Multiply both sides by ${all12}.`, num(all12))
    const inner = T.k === 'mul' ? T.a.filter(t => has(t, v)) : [T], outer = T.k === 'mul' ? T.a.filter(t => !has(t, v)) : []
    if (outer.length) {
      const o = outer[0], a = outer.length > 1 && outer[0].k === 'num' && outer[0].n === -1 ? num(-1) : o, bracket = inner[0].k === 'sum' && inner.length === 1
      if (bracket && a.k === 'num' && terms(other).some(t => { const c = t.k === 'num' ? t : t.k === 'mul' && t.a[0].k === 'num' ? t.a[0] : null; return (c?.k === 'num' ? c.n : 1) % a.n !== 0 })) return dist()
      return both('div', `${v} is being multiplied by ${word(a)}. What undoes multiplying?`, `Divide both sides by ${word(a)}.`, a)
    }
    if (inner.length > 1) return dist()
    if (T.k === 'pow' && T.e === 2) {
      const t = act(line, { t: 'both', op: 'rt' }, aim)
      if ('no' in t) return null
      return both('rt', 'One thing is squared, and nothing else is on its side. What undoes a square?', 'Take the square root of both sides.')
    }
    if (T.k === 'root') return both('sq', 'A root is standing alone. What undoes a square root?', 'Square both sides.')
    return null
  }
  const vts = [...L, ...R]
  // A root with other terms in the letter: get the root alone, then square.
  const rooted = vts.find(t => t.k === 'root' || (t.k === 'mul' && t.a.some(x => x.k === 'root' && has(x, v))))
  if (rooted) {
    const side = L.includes(rooted) ? l : r, off = terms(side).find(t => t !== rooted)
    if (off) return isNegative(off) ? both('add', 'Get the root by itself first.', `Add ${word(strip(off))} to both sides.`, strip(off)) : both('sub', 'Get the root by itself first.', `Subtract ${word(off)} from both sides.`, off)
    return vts.filter(t => t.k === 'root').length > 1 || vts.length <= 3 ? both('sq', 'A root is standing alone. What undoes a square root?', 'Square both sides.') : null
  }
  if (all12 > 1) return both('mul', `Fractions make this row fiddly. One multiplication can clear them all.`, `Multiply both sides by ${all12}.`, num(all12))
  if (letterLow) return both('mul', 'Something is dividing it. What undoes dividing?', `Multiply both sides by ${word(letterLow)}.`, letterLow)
  const high = Math.max(...vts.map(t => deg(t, v)))
  // Already factored and waiting for its 0?
  if (vts.some(t => t.k === 'mul' && t.a.some(x => x.k === 'sum'))) return dist()
  if (vts.some(t => t.k === 'pow' && t.a[0].k === 'sum')) return open()
  if (high === 1) {
    if (L.length && R.length) { const size = (t: N) => { const c = t.k === 'mul' ? t.a[0] : null; return c?.k === 'num' ? Math.abs(c.n / c.d) : 1 }, t = R.length === 1 && (size(R[0]) <= size(L[0]) || isNegative(R[0]) || L.length > 1) ? R[0] : L[0]
      return isNegative(t) ? both('add', `${v} is on both sides. Gather it on one.`, `Add ${word(strip(t))} to both sides.`, strip(t)) : both('sub', `${v} is on both sides. Gather it on one.`, `Subtract ${word(t)} from both sides.`, t) }
    const side = L.length ? l : r, off = terms(side).find(t => !has(t, v))
    if (off) return isNegative(off) ? both('add', `Move what has no ${v} to the other side.`, `Add ${word(strip(off))} to both sides.`, strip(off)) : both('sub', `Move what has no ${v} to the other side.`, `Subtract ${word(off)} from both sides.`, off)
    const f = targets(line, 'factor', aim).find(t => t.at === (side === l ? 'l' : 'r'))
    return f ? spot(i, 'factor', f.at, `Every term on that side has ${v} in it.`, `Use Factor to pull the ${v} out.`) : null
  }
  if (high !== 2 || line.rel !== '=') return null
  if (!zero(l) && !zero(r)) {
    const keep = (n: N) => Math.max(0, ...vt(n).map(t => deg(t, v))), move = keep(r) > keep(l) ? l : r, t = terms(move)[0]
    return isNegative(t) ? both('add', 'A square and a plain letter together: get 0 on one side.', `Add ${word(strip(t))} to both sides.`, strip(t)) : both('sub', 'A square and a plain letter together: get 0 on one side.', `Subtract ${word(t)} from both sides.`, t)
  }
  const f = targets(line, 'factor', aim).find(t => t.at === 'l' || t.at === 'r')
  if (f) return spot(i, 'factor', f.at, 'One side is 0. Can the other side be written as a product?', 'Use Factor on the side that is not 0.')
  const g = targets(line, 'formula', aim)[0]
  return g ? spot(i, 'formula', g.at, 'This one does not factor with whole numbers.', 'Use the Quadratic formula.') : null
}

export const settled = (row: Line[], aim: Aim) => row.every(l => state(l, aim) !== 'open')
/** Tiles from here to the end, or null if the tutor cannot see a way. */
export function distance(row: Line[], aim: Aim): number | null {
  try { return walk(row, aim) } catch (e) { if (e instanceof RangeError) return null; throw e }
}
function walk(row: Line[], aim: Aim): number | null {
  let at = row
  for (let n = 0; n <= 24; n++) {
    if (settled(at, aim)) return n
    const s = next(at, aim)
    if (!s) return null
    const res = act(at[s.i], s.move, aim)
    if ('no' in res) return null
    at = [...at.slice(0, s.i), ...res.out, ...at.slice(s.i + 1)]
  }
  return null
}

/** How worried the tutor is: 0 watching, 1 a nudge, 2 names the tile, 3 offers the way back. */
export function worry(dist: (number | null)[], idle: number): { level: 0 | 1 | 2 | 3; best: number; why: 'fine' | 'far' | 'lost' | 'circling' | 'still' } {
  const d = (x: number | null) => x ?? 99, now = d(dist.at(-1) ?? null)
  let best = 0; dist.forEach((x, i) => { if (d(x) < d(dist[best])) best = i })
  const away = now - d(dist[best]), since = dist.length - 1 - best
  if (now === 99 && best < dist.length - 1) return { level: 3, best, why: 'lost' }
  if (away >= 4 || (away > 0 && since >= 5)) return { level: 3, best, why: 'far' }
  if (away >= 2 || since >= 4) return { level: since >= 4 && away > 0 || since >= 5 ? 2 : 1, best, why: away >= 2 ? 'far' : 'circling' }
  if (idle >= 90) return { level: 2, best, why: 'still' }
  if (idle >= 40) return { level: 1, best, why: 'still' }
  return { level: 0, best, why: 'fine' }
}

/** Puts an answer back into the first row. Letters that are not being solved for get ordinary values. */
export function check(first: Line, line: Line, v: string): { ok: boolean; text: string } | null {
  if (!first.r || !line.r) return null
  const val = line.l.k === 'var' && line.l.v === v ? line.r : line.l, env: Record<string, number> = {}
  lettersIn(first).forEach((k, i) => { env[k] = 2.31 + i * 0.83 })
  if (line.rel !== '=') return null
  const x = evaluate(val, env); env[v] = x
  const swap = (n: N): N => n.k === 'var' && n.v === v ? val : 'a' in n ? { ...n, a: n.a.map(swap) } as N : n
  const nice = (n: N) => { const y = evaluate(n, {}); return Number.isFinite(y) ? String(+y.toFixed(4)).replace('-', '−') : word(swap(n)) }
  const ok = Number.isFinite(x) && holds(first, env)
  if (letters(val).length) return { ok, text: '' }
  return { ok, text: `${nice(swap(first.l))} ${ok ? '=' : 'is not'} ${nice(swap(first.r))}` }
}

/** The quadratic formula worked through for one row. Every step after the numbers go in is an ordinary move made by the engine. */
export interface Formula { v: N; a: number; b: number; c: number; inside: N[]; root: N; top: number; under: number; ends: N[][]; did: SpotOp[] }
/** Arithmetic in the order a person does it on paper: powers, products, sums, and the fraction last. */
const tidy = (n: N, did: SpotOp[] = []): N[] => {
  const all = [n]
  for (let k = 0; k < 12; k++) {
    const line: Line = { l: all.at(-1)!, rel: '=' }, op = (['power', 'multiply', 'root', 'combine', 'divide'] as SpotOp[]).find(o => targets(line, o, { v: null }).length)
    if (!op) break
    const r = act(line, { t: 'spot', op, at: targets(line, op, { v: null })[0].at }, { v: null })
    if ('no' in r) break
    all.push(r.out[0].l); did.push(op)
  }
  return all
}
export function formula(line: Line): Formula | null {
  const Z = (line.r && zero(line.r) && quad(line.l)) || (zero(line.l) && line.r && quad(line.r))
  if (!Z || Z.c.some(c => c[1] !== 1)) return null
  const [a, b, c] = Z.c.map(x => x[0]), did: SpotOp[] = [], inside = tidy(parse(`(${b})^2 - 4*(${a})*(${c})`).l, did), D = inside.at(-1)!
  if (D.k !== 'num' || D.n < 0) return null
  const root = tidy({ k: 'root', a: [D] }).at(-1)!, end = (s: string) => tidy(parse(`(${-b} ${s} ${str(root)})/(${2 * a})`).l)
  return { v: Z.v, a, b, c, did, inside, root, top: -b, under: 2 * a, ends: D.n ? [end('+'), end('-')] : [tidy(parse(`(${-b})/(${2 * a})`).l)] }
}
export { amounts, quad, show }
