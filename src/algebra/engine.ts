/*
 * AlgebraActionTiles: the engine. Exact fractions, a small tree for expressions, and every legal move on a row.
 * Nothing here simplifies behind the player's back: a move touches only what it says it touches.
 */
export type N =
  | { k: 'num'; n: number; d: number } | { k: 'var'; v: string }
  | { k: 'sum' | 'mul'; a: N[] } | { k: 'div'; a: [N, N] }
  | { k: 'pow'; a: [N]; e: number } | { k: 'root'; a: [N] }
export type Rel = '=' | '<' | '>' | '≤' | '≥'
/** One equation, inequality or (without a right side) expression. A row holds several when an answer splits in two. */
export interface Line { l: N; r?: N; rel: Rel }
export type BothOp = 'add' | 'sub' | 'mul' | 'div' | 'sq' | 'rt'
export type SpotOp = 'combine' | 'multiply' | 'divide' | 'power' | 'root' | 'distribute' | 'factor' | 'split' | 'formula'
export type Move = { t: 'both'; op: BothOp; a?: N } | { t: 'flip' } | { t: 'spot'; op: SpotOp; at: string }
/** `at` names the place; `on` lists every piece that lights up. */
export interface Target { at: string; on: string[]; out: Line[] }
export type Result = { mid?: Line; out: Line[] } | { no: string }
export interface Aim { v: string | null; positive?: boolean }

/* ---- fractions ---- */
type Q = [number, number]
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1 }
const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)
const q = (n: number, d = 1): Q => {
  if (d < 0) { n = -n; d = -d }
  const g = gcd(n, d); n /= g; d /= g
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || Math.abs(n) > 1e12 || d > 1e12) throw new RangeError('too big')
  return [n || 0, d]
}
const qm = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]), qa = (a: Q, b: Q) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1])
const isq = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n))

/* ---- building blocks ---- */
export const num = (n: number, d = 1): N => { const [a, b] = q(n, d); return { k: 'num', n: a, d: b } }
export const vr = (v: string): N => ({ k: 'var', v })
const ZERO = num(0), ONE = num(1)
const isNum = (n: N, v?: number): n is Extract<N, { k: 'num' }> => n.k === 'num' && (v === undefined || (n.n === v && n.d === 1))
const kids = (n: N): N[] => ('a' in n ? n.a : [])
const withKids = (n: N, a: N[]): N => ({ ...n, a } as N)
export const terms = (n: N): N[] => (n.k === 'sum' ? n.a : [n])

/** Tidies the shape only (no arithmetic beyond +0, ×1 and a sign in front of a number). */
function fix(n: N): N {
  if (n.k === 'sum') { const a = n.a.flatMap(t => t.k === 'sum' ? t.a : [t]).filter(t => !isNum(t, 0)); return a.length === 0 ? ZERO : a.length === 1 ? a[0] : { k: 'sum', a } }
  if (n.k === 'mul') {
    let a = n.a.flatMap(t => t.k === 'mul' ? t.a : [t])
    if (a.some(t => isNum(t, 0))) return ZERO
    a = a.filter(t => !isNum(t, 1))
    for (let i = 0; i + 1 < a.length; i++) { const s = a[i], t = a[i + 1]; if (isNum(s, -1) && t.k === 'num') a.splice(i, 2, num(-t.n, t.d)) }
    return a.length === 0 ? ONE : a.length === 1 ? a[0] : { k: 'mul', a }
  }
  if (n.k === 'div') return isNum(n.a[1], 1) ? n.a[0] : isNum(n.a[0], 0) ? ZERO : n
  if (n.k === 'pow') return n.e === 1 ? n.a[0] : n
  return n
}
const sum = (a: N[]) => fix({ k: 'sum', a })
const mul = (a: N[]) => fix({ k: 'mul', a })

/** A term as a number times powers of things. "Things" are letters, brackets and roots. */
interface Mono { c: Q; f: Map<string, { n: N; e: number }> }
const M1 = (): Mono => ({ c: [1, 1], f: new Map() })
function times(a: Mono, b: Mono, s = 1): Mono {
  if (s < 0 && b.c[0] === 0) throw new RangeError('divide by zero')
  const m: Mono = { c: qm(a.c, s > 0 ? b.c : q(b.c[1], b.c[0])), f: new Map(a.f) }
  for (const [k, x] of b.f) { const e = (m.f.get(k)?.e ?? 0) + s * x.e; if (e) m.f.set(k, { n: x.n, e }); else m.f.delete(k) }
  for (const [k, x] of m.f) if (x.n.k === 'root' && Math.abs(x.e) > 1) { // a root times itself is what was inside
    const h = Math.trunc(x.e / 2), left = x.e - 2 * h; m.f.delete(k); if (left) m.f.set(k, { n: x.n, e: left })
    return times(m, power(mono(x.n.a[0]), Math.abs(h)), Math.sign(h))
  }
  return m
}
const power = (m: Mono, e: number): Mono => { let r = M1(); for (let i = 0; i < Math.abs(e); i++) r = times(r, m, Math.sign(e)); return r }
function mono(n: N): Mono {
  switch (n.k) {
    case 'num': return { c: [n.n, n.d], f: new Map() }
    case 'mul': return n.a.reduce((m, t) => times(m, mono(t)), M1())
    case 'div': return times(mono(n.a[0]), mono(n.a[1]), -1)
    case 'pow': return power(mono(n.a[0]), n.e)
    default: return { c: [1, 1], f: new Map([[str(n), { n, e: 1 }]]) }
  }
}
const like = (m: Mono) => [...m.f].map(([k, x]) => k + '^' + x.e).sort().join('*')
function build({ c, f }: Mono): N {
  if (c[0] === 0) return ZERO
  const raise = (x: { n: N; e: number }): N => Math.abs(x.e) === 1 ? x.n : { k: 'pow', a: [x.n], e: Math.abs(x.e) }
  const up = [...f.values()].filter(x => x.e > 0), top = up.map(raise), low = [...f.values()].filter(x => x.e < 0).map(raise)
  if (!low.length && (c[1] === 1 || !top.length || (Math.abs(c[0]) !== 1 && up.every(x => x.n.k === 'var')))) return mul([num(...c), ...top])
  return { k: 'div', a: [mul([num(c[0]), ...top]), mul([num(c[1]), ...low])] }
}
const same = (a: N, b: N) => str(a) === str(b)
const tidyTerm = (n: N) => build(mono(n))

/* ---- looking inside ---- */
export const has = (n: N | undefined, v: string): boolean => !!n && (n.k === 'var' ? n.v === v : kids(n).some(t => has(t, v)))
export const letters = (n: N | undefined): string[] => !n ? [] : n.k === 'var' ? [n.v] : [...new Set(kids(n).flatMap(letters))]
export const lettersIn = (l: Line) => [...new Set([...letters(l.l), ...letters(l.r)])]
const any = (n: N | undefined, f: (n: N) => boolean): boolean => !!n && (f(n) || kids(n).some(t => any(t, f)))
export const isNegative = (n: N): boolean => n.k === 'num' ? n.n < 0 : n.k === 'mul' || n.k === 'div' ? isNegative(n.a[0]) : false
/** The same term without its minus sign. */
export const strip = (n: N): N => !isNegative(n) ? n : n.k === 'num' ? num(-n.n, n.d) : n.k === 'mul' || n.k === 'div' ? fix(withKids(n, [strip(n.a[0]), ...n.a.slice(1)])) : n
const negate = (n: N): N => n.k === 'sum' ? sum(n.a.map(negate)) : build(times(mono(n), mono(num(-1))))

/** Plain text, for keys, tests and screen readers. */
export function str(n: N): string {
  switch (n.k) {
    case 'num': return n.d === 1 ? String(n.n) : `${n.n}/${n.d}`
    case 'var': return n.v
    case 'sum': return n.a.map((t, i) => i === 0 ? str(t) : isNegative(t) ? ' - ' + str(strip(t)) : ' + ' + str(t)).join('')
    case 'mul': return n.a.map((t, i) => {
      if (i === 0 && isNum(t, -1)) return '-'
      const s = t.k === 'sum' ? `(${str(t)})` : t.k === 'num' && t.d !== 1 && n.a.length > 1 ? `(${str(t)})` : t.k === 'num' && i > 0 && t.n < 0 ? `(${str(t)})` : str(t)
      return i > 0 && !isNum(n.a[i - 1], -1) && (t.k === 'num' || t.k === 'div') ? '*' + s : s
    }).join('')
    case 'div': { const w = (t: N) => t.k === 'sum' ? `(${str(t)})` : str(t); const b = n.a[1]; return `${w(n.a[0])}/${b.k === 'mul' || b.k === 'div' ? `(${str(b)})` : w(b)}` }
    case 'pow': { const b = n.a[0]; return (b.k === 'var' || (b.k === 'num' && b.n >= 0 && b.d === 1) ? str(b) : `(${str(b)})`) + '^' + n.e }
    case 'root': return `√(${str(n.a[0])})`
  }
}
export const show = (l: Line) => l.r ? `${str(l.l)} ${l.rel} ${str(l.r)}` : str(l.l)
export const evaluate = (n: N, env: Record<string, number>): number => {
  switch (n.k) {
    case 'num': return n.n / n.d
    case 'var': return env[n.v] ?? NaN
    case 'sum': return n.a.reduce((s, t) => s + evaluate(t, env), 0)
    case 'mul': return n.a.reduce((s, t) => s * evaluate(t, env), 1)
    case 'div': return evaluate(n.a[0], env) / evaluate(n.a[1], env)
    case 'pow': return evaluate(n.a[0], env) ** n.e
    case 'root': return Math.sqrt(evaluate(n.a[0], env))
  }
}
export function holds(l: Line, env: Record<string, number>) {
  if (!l.r) return true
  const a = evaluate(l.l, env), b = evaluate(l.r, env), e = 1e-7 * (1 + Math.abs(a) + Math.abs(b))
  return l.rel === '=' ? Math.abs(a - b) < e : l.rel === '<' ? a < b - e : l.rel === '>' ? a > b + e : l.rel === '≤' ? a <= b + e : a >= b - e
}

/* ---- reading what someone typed ---- */
export function parse(text: string): Line {
  const apart = /(\d)\s+(?=\d)/.exec(text)
  if (apart) throw new SyntaxError('Two numbers are side by side. Put a sign such as + or = between them.')
  const s = text.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/sqrt/gi, '√').replace(/<=/g, '≤').replace(/>=/g, '≥')
  let i = 0
  const oops = (t: string): never => { throw new SyntaxError(t) }
  const atom = (): N => {
    const c = s[i]
    if (c === '(') { i++; const n = expr(); if (s[i++] !== ')') oops('A bracket is not closed.'); return n }
    if (c === '√') { i++; return { k: 'root', a: [atom()] } }
    const m = /^(\d+)(?:\.(\d+))?/.exec(s.slice(i))
    if (m) { i += m[0].length; const f = m[2] ?? ''; if (m[1].length + f.length > 9) oops('That number is too long for the bench.'); return num(+(m[1] + f), 10 ** f.length) }
    if (c && /[a-zA-Zπθ]/.test(c)) { i++; return vr(c) }
    return oops(c ? `The bench cannot read “${c}” there.` : 'Something is missing at the end.')
  }
  const factor = (): N => {
    if (s[i] === '-') { i++; return minus(factor()) }
    let n = atom()
    if (s[i] === '^') { i++; const m = /^\d/.exec(s.slice(i)); if (!m || +m[0] < 1 || +m[0] > 4) oops('Powers on the bench go from 1 to 4.'); i++; n = fix({ k: 'pow', a: [n], e: +m![0] }) }
    return n
  }
  const minus = (n: N): N => n.k === 'num' ? num(-n.n, n.d) : mul([num(-1), n])
  const term = (): N => {
    let n = factor()
    for (;;) {
      if (s[i] === '*') { i++; n = mul([n, factor()]) }
      else if (s[i] === '/') { i++; const b = factor(); if (isNum(b, 0)) oops('Nothing can be divided by 0.'); n = n.k === 'num' && b.k === 'num' && n.d === 1 && b.d === 1 && b.n > 1 && gcd(n.n, b.n) === 1 ? num(n.n, b.n) : fix({ k: 'div', a: [n, b] }) }
      else if (s[i] && /[\da-zA-Zπθ(√]/.test(s[i])) n = mul([n, factor()])
      else return n
    }
  }
  const expr = (): N => {
    const a: N[] = []
    if (s[i] === '+') i++
    if (s[i] === '-') { i++; a.push(minus(term())) } else a.push(term())
    while (s[i] === '+' || s[i] === '-') { const m = s[i++] === '-'; const t = term(); a.push(m ? minus(t) : t) }
    return a.length === 1 ? a[0] : { k: 'sum', a: a.flatMap(t => t.k === 'sum' ? t.a : [t]) }
  }
  if (!s) oops('Type an equation first, such as 4x − 3 = 8.')
  const l = expr(), rel = s[i] as Rel
  if (i === s.length) return { l, rel: '=' }
  if (!'=<>≤≥'.includes(rel)) oops((rel as string) === ')' ? 'There is an extra bracket.' : `The bench cannot read “${rel}” there.`)
  i++; const r = expr()
  if (i < s.length) oops('Use one equals sign at a time.')
  return { l, r, rel }
}

/* ---- moves in one place ---- */
type Side = 'l' | 'r'
const walk = (n: N, at: string, f: (n: N, at: string) => void) => { f(n, at); kids(n).forEach((t, i) => walk(t, `${at}.${i}`, f)) }
function put(n: N, path: number[], x: N): N { if (!path.length) return x; const a = [...kids(n)]; a[path[0]] = put(a[path[0]], path.slice(1), x); return fix(withKids(n, a)) }
const place = (l: Line, at: string, x: N): Line => { const [s, ...p] = at.split('.'); return { ...l, [s]: put(l[s as Side]!, p.map(Number), x) } }

/** Adds up terms that match, keeping the order they first appear in. */
function gather(ts: N[]): N {
  const m = new Map<string, Mono>()
  for (const t of ts) { const x = mono(t), k = like(x), was = m.get(k); m.set(k, was ? { ...was, c: qa(was.c, x.c) } : x) }
  return sum([...m.values()].map(build))
}
const expand = (a: N, b: N) => gather(terms(a).flatMap(s => terms(b).map(t => build(times(mono(s), mono(t))))))

/** [a, b, c] of ax² + bx + c in one letter, if that is all it is. */
export function quad(n: N): { v: N; c: [Q, Q, Q] } | null {
  const c: [Q, Q, Q] = [[0, 1], [0, 1], [0, 1]]; let v: N | null = null
  for (const t of terms(n)) {
    const m = mono(t), f = [...m.f.values()]
    if (f.length > 1 || (f[0] && (f[0].n.k !== 'var' || f[0].e < 1 || f[0].e > 2))) return null
    if (f[0]) { if (v && !same(v, f[0].n)) return null; v = f[0].n }
    const i = 2 - (f[0]?.e ?? 0); c[i] = qa(c[i], m.c)
  }
  return v && c[0][0] ? { v, c } : null
}
function factored(n: N): N | null {
  if (n.k !== 'sum') return null
  const ms = n.a.map(mono)
  if (new Set(ms.map(like)).size < ms.length) return null // add up like terms first
  const g: Mono = M1()
  if (ms.every(m => m.c[1] === 1)) g.c = [ms.reduce((k, m) => gcd(k, m.c[0]), ms[0].c[0]), 1]
  for (const [k, x] of ms[0].f) { const e = Math.min(...ms.map(m => m.f.get(k)?.e ?? 0)); if (e > 0) g.f.set(k, { n: x.n, e }) }
  if (g.c[0] !== 1 || g.f.size) return mul([build(g), sum(ms.map(m => build(times(m, g, -1))))])
  const Z = quad(n)
  if (!Z || Z.c.some(x => x[1] !== 1)) return null
  let [a, b, c] = Z.c.map(x => x[0]); const s = a < 0 ? -1 : 1; a *= s; b *= s; c *= s
  const D = b * b - 4 * a * c
  if (!isq(D) || (b === 0 && c >= 0)) return null
  const r = Math.sqrt(D), make = (root: number) => { const h = gcd(root, 2 * a), p = 2 * a / h, w = -root / h; return sum([build(times(mono(num(p)), mono(Z.v))), num(w)]) }
  const one = make(-b - r), two = make(-b + r)
  return mul([num(s), ...(same(one, two) ? [{ k: 'pow', a: [one], e: 2 } as N] : [one, two])])
}
/** √12 → 2√3, √49 → 7, √(9/4) → 3/2. */
function unroot(n: N): N | null {
  if (n.k !== 'root') return null
  const x = n.a[0]
  if (x.k !== 'num' || x.n < 0) return null
  if (isq(x.n) && isq(x.d)) return num(Math.sqrt(x.n), Math.sqrt(x.d))
  if (x.d !== 1) return null
  for (let k = Math.floor(Math.sqrt(x.n)); k > 1; k--) if (x.n % (k * k) === 0) return mul([num(k), { k: 'root', a: [num(x.n / (k * k))] }])
  return null
}

export function targets(line: Line, op: SpotOp, aim: Aim): Target[] {
  const out: Target[] = []
  try { find(line, op, aim, out) } catch (e) { if (!(e instanceof RangeError)) throw e } // a number too big to work with
  return out
}
function find(line: Line, op: SpotOp, aim: Aim, out: Target[]) {
  const add = (at: string, x: N, on = [at]) => { out.push({ at: on.join('&'), on, out: [place(line, at, x)] }) }
  if (op === 'split') {
    for (const [s, o] of [['l', 'r'], ['r', 'l']] as const) {
      const n = line[s], z = line[o]
      if (!n || !z || line.rel !== '=' || !isNum(z, 0) || (n.k !== 'mul' && n.k !== 'pow')) continue
      const f = (n.k === 'mul' ? n.a : [n]).map(t => t.k === 'pow' ? t.a[0] : t).filter(t => letters(t).length && (!aim.v || has(t, aim.v)))
      if (f.length) out.push({ at: s, on: [s], out: f.map(t => ({ l: t, r: ZERO, rel: '=' })) })
    }
    return
  }
  if (op === 'formula') {
    for (const [s, o] of [['l', 'r'], ['r', 'l']] as const) {
      const n = line[s], z = line[o], Z = n && quad(n)
      if (!Z || !z || !isNum(z, 0) || line.rel !== '=' || Z.c.some(c => c[1] !== 1)) continue
      const [a, b, c] = Z.c.map(x => x[0]), D = b * b - 4 * a * c
      if (D < 0) continue
      const R = unroot({ k: 'root', a: [num(D)] }) ?? ({ k: 'root', a: [num(D)] } as N)
      out.push({ at: s, on: [s], out: (D ? [1, -1] : [1]).map(g => ({ l: Z.v, r: gather([num(-b, 2 * a), build(times(mono(R), mono(num(g, 2 * a))))]), rel: '=' })) })
    }
    return
  }
  for (const s of ['l', 'r'] as const) if (line[s]) walk(line[s]!, s, (n, at) => {
    if (op === 'combine' && n.k === 'sum') {
      const ms = n.a.map(mono), ks = ms.map(like)
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (ks[i] === ks[j])
        add(at, sum(n.a.flatMap((t, k) => k === i ? [build({ ...ms[i], c: qa(ms[i].c, ms[j].c) })] : k === j ? [] : [t])), [`${at}.${i}`, `${at}.${j}`])
    }
    if (op === 'multiply' && n.k === 'mul') { // brackets wait for Distribute
      const plain = n.a.filter(t => t.k !== 'sum' && !(t.k === 'pow' && t.a[0].k === 'sum')), rest = n.a.filter(t => !plain.includes(t))
      if (plain.length > 1) { const x = mul([build(mono(mul(plain))), ...rest]); if (!same(x, n)) add(at, x) }
    }
    if (op === 'divide' && n.k === 'div') {
      const [a, b] = n.a, x = a.k === 'sum' && b.k !== 'sum' ? sum(a.a.map(t => build(times(mono(t), mono(b), -1)))) : tidyTerm(n)
      if (!same(x, n)) add(at, x)
    }
    if (op === 'power' && n.k === 'pow') {
      const b = n.a[0]
      if (b.k === 'sum') { if (n.e === 2) add(at, expand(b, b)) } else { const x = tidyTerm(n); if (!same(x, n)) add(at, x) }
    }
    if (op === 'root') { const x = unroot(n); if (x) add(at, x) }
    if (op === 'distribute' && n.k === 'mul') {
      const i = n.a.findIndex(t => t.k === 'sum')
      if (i < 0) return
      const j = n.a.findIndex((t, k) => k > i && t.k === 'sum'), others = n.a.filter((_, k) => k !== i && k !== j)
      if (j > 0) add(at, mul([...others, expand(n.a[i], n.a[j])]))
      else { const m = mono(mul(others)); add(at, sum(terms(n.a[i]).map(t => build(times(m, mono(t)))))) }
    }
    if (op === 'factor') { const x = factored(n); if (x) add(at, x) }
  })
}

/* ---- moves on both sides ---- */
const turn: Record<Rel, Rel> = { '=': '=', '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
const raw = (n: N, op: 'mul' | 'div', a: N): N => op === 'mul' ? { k: 'mul', a: [a, n] } : { k: 'div', a: [n, a] }
function rootOf(n: N): N | null {
  if (n.k === 'sum') return null
  const m = mono(n)
  if (m.c[0] < 0 || !isq(m.c[0]) || !isq(m.c[1]) || [...m.f.values()].some(x => x.e % 2)) return null
  return build({ c: [Math.sqrt(m.c[0]), Math.sqrt(m.c[1])], f: new Map([...m.f].map(([k, x]) => [k, { n: x.n, e: x.e / 2 }])) })
}

export function act(line: Line, move: Move, aim: Aim): Result {
  try { return go(line, move, aim) } catch (e) { if (e instanceof RangeError) return { no: e.message === 'too big' ? 'Those numbers grow too big for the bench. Try a smaller move.' : 'Nothing can be divided by 0.' }; throw e }
}
function go(line: Line, move: Move, aim: Aim): Result {
  const { l, r, rel } = line
  if (move.t === 'spot') { const t = targets(line, move.op, aim).find(t => t.at === move.at); return t ? { out: t.out } : { no: 'That tile does not fit there.' } }
  if (!r) return { no: 'There is only one side here. Both-sides tiles need an equals sign.' }
  if (move.t === 'flip') return { out: [{ l: r, r: l, rel: turn[rel] }] }
  const { op, a } = move
  if (op === 'add' || op === 'sub') {
    if (!a || isNum(a, 0)) return { no: 'Adding 0 changes nothing.' }
    const ps = terms(a).map(t => op === 'add' ? tidyTerm(t) : negate(tidyTerm(t)))
    const side = (n: N) => ps.reduce((n, p) => {
      const ts = terms(n), k = like(mono(p)), i = ts.findIndex(t => like(mono(t)) === k)
      return i < 0 ? sum([...ts, p]) : sum(ts.map((t, j) => j === i ? build({ ...mono(p), c: qa(mono(t).c, mono(p).c) }) : t))
    }, n)
    const wide = (n: N): N => isNum(n, 0) ? sum(ps) : { k: 'sum', a: [...terms(n), ...ps] }
    return { mid: { l: wide(l), r: wide(r), rel }, out: [{ l: side(l), r: side(r), rel }] }
  }
  if (op === 'mul' || op === 'div') {
    if (!a || isNum(a, 1)) return { no: `${op === 'mul' ? 'Multiplying' : 'Dividing'} by 1 changes nothing.` }
    if (isNum(a, 0)) return { no: op === 'mul' ? 'Multiplying by 0 turns everything into 0 = 0, and the answer is lost.' : 'Nothing can be divided by 0.' }
    const m = mono(a)
    if (rel !== '=' && letters(a).length) return { no: 'You cannot tell whether that letter is negative, so you would not know which way the sign should point.' }
    if (op === 'div' && aim.v && has(a, aim.v)) return { no: `${aim.v} might be 0, and dividing by 0 is not allowed. You could lose an answer. Try to factor instead.` }
    const side = (n: N) => sum(terms(n).map(t => build(times(mono(t), m, op === 'mul' ? 1 : -1))))
    return { mid: { l: raw(l, op, a), r: raw(r, op, a), rel }, out: [{ l: side(l), r: side(r), rel: m.c[0] < 0 ? turn[rel] : rel }] }
  }
  if (rel !== '=') return { no: 'Squares and roots can break an inequality. Use the other tiles here.' }
  if (op === 'sq') {
    const side = (n: N): N => n.k === 'sum' ? { k: 'pow', a: [n], e: 2 } : build(power(mono(n), 2)), p2 = (n: N): N => ({ k: 'pow', a: [n], e: 2 })
    return { mid: { l: p2(l), r: p2(r), rel }, out: [{ l: side(l), r: side(r), rel }] }
  }
  // Square root: A² = B becomes A = √B or A = −√B.
  const holder = aim.v && has(r, aim.v) && !has(l, aim.v) ? 'r' : 'l', A = holder === 'l' ? l : r, B = holder === 'l' ? r : l, x = rootOf(A)
  if (!letters(A).length) return { no: 'There is no letter to free here. Drop the one-place root tile on a root instead.' }
  if (!x) return { no: A.k === 'sum' ? 'That side is not one thing squared yet. Clear away what is added to the square first.' : any(A, n => n.k === 'pow') ? 'The square still has something multiplying it. Divide that away first.' : 'Neither side is something squared, so a root will not help yet.' }
  if (B.k === 'num' && B.n < 0) return { no: 'Nothing real squares to a negative number, so this has no real solution.' }
  const y0: N = rootOf(B) ?? { k: 'root', a: [B] }, y = unroot(y0) ?? y0, set = (v: N): Line => holder === 'l' ? { l: x, r: v, rel } : { l: v, r: x, rel }
  const rt = (n: N): N => ({ k: 'root', a: [n] })
  return { mid: { l: rt(l), r: rt(r), rel }, out: isNum(B, 0) || aim.positive ? [set(y)] : [set(y), set(negate(y))] }
}

/* ---- what the tray offers ---- */
/** Amounts taken from the row itself. Some help and some do not: choosing is the lesson. */
export function amounts(line: Line, op: BothOp, aim: Aim): N[] {
  const out = new Map<string, N>(), add = (n: N) => { if (!isNum(n, 0) && !(op !== 'add' && op !== 'sub' && isNum(n, 1))) out.set(str(n), n) }
  const sides = [line.l, line.r].filter((n): n is N => !!n), ts = sides.flatMap(terms)
  try {
    if (op === 'add' || op === 'sub') ts.forEach(t => add(strip(tidyTerm(t))))
    if (op === 'mul') {
      const ds = ts.map(t => mono(t).c[1]), all = ds.reduce(lcm, 1)
      add(num(all)); ds.forEach(d => add(num(d)))
      for (const t of ts) for (const x of mono(t).f.values()) if (x.e < 0) add(build({ c: [1, 1], f: new Map([[str(x.n), { n: x.n, e: -x.e }]]) }))
      const low = ts.flatMap(t => [...mono(t).f.values()].filter(x => x.e < 0))
      if (low.length) { const m = M1(); m.c = [all, 1]; for (const x of low) m.f.set(str(x.n), { n: x.n, e: Math.max(m.f.get(str(x.n))?.e ?? 0, -x.e) }); add(build(m)) }
      if (ts.some(isNegative)) add(num(-1))
    }
    if (op === 'mul' || op === 'div') {
      for (const t of ts) { const m = mono(t); if (m.f.size && m.c[0] < 0) add(num(m.c[0])); if (Math.abs(m.c[0]) > 1 && (m.f.size || out.size < 4)) add(num(Math.abs(m.c[0]))) }
      if (op === 'div') for (const t of ts) { const f = [...mono(t).f.values()]; for (const x of f) if (x.e > 0 && (!aim.v || !has(x.n, aim.v)) && (!aim.v || f.some(y => has(y.n, aim.v!)))) add(x.n); if (aim.v && f.length > 1 && has(t, aim.v)) { const m = mono(t); add(build({ c: m.c, f: new Map([...m.f].filter(([, x]) => !has(x.n, aim.v!) && x.e > 0)) })) } }
      if (out.size < 3) ts.forEach(t => { const m = mono(t); if (Math.abs(m.c[0]) > 1) add(num(Math.abs(m.c[0]))) })
      if (out.size === 0) add(num(2))
    }
  } catch { /* a number too big to offer */ }
  return [...out.values()].slice(0, 8)
}
