import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CatFace } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { calm, touchy, useGame, type BenchJob } from '../store'
import { Mute } from '../world/Sound'
import { check, distance, formula, next, settled, state, word, worry, type Step } from './coach'
import { act, amounts, isNegative, lettersIn, num, parse, show, str, targets, type Aim, type BothOp, type Line, type Move, type N, type SpotOp } from './engine'
import { insert, pieces as cut, type Ask, type Piece as Bit } from './ask'
import { LEVELS, problem, type Work } from './problems'

/* AlgebraActionTiles. Open it from anywhere with openBench({ work: { eq: '4x - 3 = 8' } }). */
export const openBench = (bench: BenchJob = {}) => { sfx('place'); useGame.setState({ bench, panel: 'bench' }) }
export function TilesButton({ children = 'Work it out with tiles', ...job }: BenchJob & { children?: ReactNode }) {
  return <button className="btn quiet tiles-open" onClick={e => { e.currentTarget.blur(); openBench(job) }}><i aria-hidden="true">+3</i><i aria-hidden="true">÷4</i>{children}</button>
}

type Tile = { t: 'both'; op: BothOp; a?: N } | { t: 'spot'; op: SpotOp } | { t: 'flip' }
const SIGN: Record<BothOp, string> = { add: '+', sub: '−', mul: '×', div: '÷', sq: '( )²', rt: '√' }
const SPOTS: Record<SpotOp, { face: string; name: string; miss: string }> = {
  combine: { face: '4x+2x', name: 'Combine', miss: 'Those do not match. Only terms with the same letters and powers combine: 4x and 2x do, 4x and 3 do not.' },
  multiply: { face: '3·4x', name: 'Multiply', miss: 'Nothing there is waiting to be multiplied. If it is a bracket, use Distribute.' },
  divide: { face: '8x/4', name: 'Simplify a fraction', miss: 'That does not get simpler by dividing.' },
  distribute: { face: '2(x+3)', name: 'Distribute', miss: 'Distribute needs something multiplying a bracket.' },
  factor: { face: '→(…)(…)', name: 'Factor', miss: 'Those terms have no whole-number factors to pull out.' },
  power: { face: '5²', name: 'Work out a power', miss: 'There is no power there to work out.' },
  root: { face: '√49', name: 'Work out a root', miss: 'There is no root of a number there to work out.' },
  split: { face: 'A·B=0', name: 'Split', miss: 'Split needs a product on one side and 0 on the other.' },
  formula: { face: 'ax²+bx+c', name: 'Quadratic formula', miss: 'The formula needs ax² + bx + c on one side and 0 on the other, with a real answer.' },
}
const id = (t: Tile) => t.t === 'flip' ? 'flip' : t.t === 'spot' ? t.op : t.op + (t.a ? str(t.a) : '')

/* ---- writing the maths ---- */
const T = ({ t }: { t: string }) => <span className="tk" data-t={t}>{t}</span>
function Ex({ n, at, neg = false, lit }: { n: N; at: string; neg?: boolean; lit?: Lit }): ReactNode {
  const kid = (i: number, m = false) => <Ex key={i} n={(n as { a: N[] }).a[i]} at={`${at}.${i}`} neg={m} lit={lit} />
  const hot = lit?.on.has(at), wrap = (cls: string, x: ReactNode) => <span className={cls + (hot ? ' lit' : '')} data-p={at} {...(hot ? { tabIndex: 0, role: 'button', 'aria-label': word(n), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); lit!.use(at) } } } : {})}>{x}</span>
  switch (n.k) {
    case 'num': { const a = String(neg ? Math.abs(n.n) : n.n).replace('-', '−'); return wrap('ex', n.d === 1 ? <T t={a} /> : <span className="fr"><span><T t={a} /></span><span><T t={String(n.d)} /></span></span>) }
    case 'var': return wrap('ex va', <T t={n.v} />)
    case 'sum': return wrap('ex', n.a.map((t, i) => { const m = isNegative(t), p = `${at}.${i}`, h = lit?.on.has(p); return <span key={i} className={'term' + (h ? ' lit' : '')} data-p={p}>{(i > 0 || m) && <span className="op"><T t={m ? '−' : '+'} /></span>}<Ex n={t} at={p} neg={m} lit={lit} /></span> }))
    case 'mul': return wrap('ex', n.a.map((t, i) => {
      if (neg && i === 0 && t.k === 'num' && t.n === -1 && t.d === 1) return null
      const lead = i === 0 || (i === 1 && n.a[0].k === 'num' && n.a[0].n === -1 && n.a[0].d === 1), par = t.k === 'sum' || (!lead && isNegative(t))
      return <span key={i} className="fac">{!lead && (t.k === 'num' || t.k === 'div') && <span className="op"><T t="·" /></span>}{par ? <Par>{kid(i)}</Par> : kid(i, neg && i === 0)}</span>
    }))
    case 'div': return wrap('ex', <span className="fr"><span>{kid(0, neg)}</span><span>{kid(1)}</span></span>)
    case 'pow': { const b = n.a[0]; return wrap('ex', <>{b.k === 'var' || (b.k === 'num' && b.n >= 0 && b.d === 1) ? kid(0) : <Par>{kid(0)}</Par>}<sup><T t={String(n.e)} /></sup></>) }
    case 'root': return wrap('ex', <span className="rt"><T t="√" /><span>{kid(0)}</span></span>)
  }
}
const Par = ({ children }: { children: ReactNode }) => <><T t="(" />{children}<T t=")" /></>
interface Lit { on: Set<string>; use: (p: string) => void }

/** What a tile does to a row, drawn small underneath the parts it touches, the way it is written on paper. */
interface Mark { i: number; tile: Tile; on?: string[] }
const kind = (t: N) => t.k === 'num' ? '' : t.k === 'mul' && t.a[0].k === 'num' ? str({ k: 'mul', a: t.a.slice(1) }) : t.k === 'div' && t.a[1].k === 'num' ? kindOf(t.a[0]) : str(t)
const kindOf = (t: N): string => t.k === 'mul' && t.a[0].k === 'num' ? str({ k: 'mul', a: t.a.slice(1) }) : str(t)
const words = (t: Tile): [string, string] => t.t === 'flip' ? ['Swap the two sides', 'swap'] : t.t === 'spot' ? [SPOTS[t.op].name, SPOTS[t.op].name.replace('Simplify a fraction', 'Simplify').replace(/Work out a |Quadratic /, '')]
  : t.op === 'sq' ? ['Square both sides', 'square'] : t.op === 'rt' ? ['Square root of both sides', 'root']
    : [{ add: `Add ${word(t.a!)} to both sides`, sub: `Subtract ${word(t.a!)} from both sides`, mul: `Multiply both sides by ${word(t.a!)}`, div: `Divide both sides by ${word(t.a!)}` }[t.op], `${SIGN[t.op]} ${word(t.a!)}`]
function Under({ side, s, mark }: { side: N; s: 'l' | 'r'; mark: Mark }) {
  const list = side.k === 'sum' ? side.a : [side], n = list.length, { tile } = mark, all = { gridColumn: `1 / span ${n}` }
  if (tile.t === 'flip') return null
  if (tile.t === 'spot') {
    const cols = (mark.on ?? []).filter(p => p[0] === s).flatMap(p => p === s || side.k !== 'sum' ? list.map((_, k) => k) : [+p.split('.')[1]])
    return cols.length ? <span className="brace" style={{ gridColumn: `${Math.min(...cols) + 1} / ${Math.max(...cols) + 2}` }} /> : null
  }
  if (tile.op === 'div') return <span className="by" style={all}><Ex n={tile.a!} at="u" /></span>
  if (tile.op === 'mul') return <span className="mark" style={all}>×&nbsp;{tile.a!.k === 'sum' ? <>(<Ex n={tile.a!} at="u" />)</> : <Ex n={tile.a!} at="u" />}</span>
  if (tile.op === 'sq' || tile.op === 'rt') return <span className="mark" style={all}>{tile.op === 'sq' ? '( … )²' : '√( … )'}</span>
  const at = list.findIndex(t => tile.a!.k !== 'sum' && kind(t) === kind(tile.a!))
  return <span className="mark" style={{ gridColumn: (at < 0 ? n - 1 : at) + 1, justifySelf: 'end', marginLeft: '-2em' }}>{SIGN[tile.op]}&nbsp;{tile.a!.k === 'sum' || isNegative(tile.a!) ? <>(<Ex n={tile.a!} at="u" />)</> : <Ex n={tile.a!} at="u" />}</span>
}
function Eq({ line, i, lit, mark }: { line: Line; i: number; lit?: Lit; mark?: Mark }) {
  const side = (s: 'l' | 'r') => {
    const n = line[s]!, whole = n.k !== 'sum' && isNegative(n), hot = n.k === 'sum' && lit?.on.has(s)
    return <span className="side" data-s={s} data-p={s}>
      {hot && <span className="lit back" data-p={s} style={{ gridColumn: `1 / span ${n.k === 'sum' ? n.a.length : 1}` }} tabIndex={0} role="button" aria-label={word(n)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); lit!.use(s) } }} />}
      {n.k === 'sum' ? n.a.map((t, k) => { const m = isNegative(t), p = `${s}.${k}`; return <span key={k} className={'term' + (lit?.on.has(p) ? ' lit' : '')} data-p={p} style={{ gridColumn: k + 1 }}>{(k > 0 || m) && <span className="op"><T t={m ? '−' : '+'} /></span>}<Ex n={t} at={p} neg={m} lit={lit} /></span> })
        : <span className="term">{whole && <span className="op"><T t="−" /></span>}<Ex n={n} at={s} neg={whole} lit={lit} /></span>}
      {mark && <Under side={n} s={s} mark={mark} />}
    </span>
  }
  return <span className="eq" data-i={i}>{side('l')}{line.r && <><span className="rel"><T t={line.rel} /></span>{side('r')}</>}</span>
}
export const Maths = ({ eq }: { eq: string }) => { const l = useMemo(() => parse(eq), [eq]); return <span className="maths" role="img" aria-label={word2(show(l))}><Eq line={l} i={0} /></span> }
const word2 = (s: string) => s.replace(/-/g, '−').replace(/\*/g, ' · ').replace(/\^2/g, '²')

/* ---- motion: pieces fly from the old row to the new one ---- */
interface Piece { t: string; r: DOMRect; s: string; i: string; k: number }
const own = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('.tk')].filter(e => !e.closest('.by, .mark'))
const pieces = (el: HTMLElement | null): Piece[] => (el ? own(el) : []).map((e, k) => ({ t: e.dataset.t!, r: e.getBoundingClientRect(), s: e.closest<HTMLElement>('.side')?.dataset.s ?? '', i: e.closest<HTMLElement>('.eq')?.dataset.i ?? '0', k }))
const mid = (a: Piece[]): [number, number] | null => a.length ? [a.reduce((s, p) => s + p.r.x + p.r.width / 2, 0) / a.length, a.reduce((s, p) => s + p.r.y + p.r.height / 2, 0) / a.length] : null
function fly(was: Piece[], row: HTMLElement, layer: HTMLElement, from: [number, number] | null) {
  const now = pieces(row), els = own(row), free = new Set(was), born: Piece[] = [], ease = 'cubic-bezier(.3,1.25,.5,1)'
  now.forEach((p, k) => {
    let best: Piece | null = null, cost = 1e9
    for (const o of free) if (o.t === p.t) { const c = Math.abs(o.k / was.length - k / now.length) * 10 + (o.s !== p.s ? 4 : 0); if (c < cost) { cost = c; best = o } }
    if (!best) { born.push(p); return }
    free.delete(best)
    els[k].animate([{ transform: `translate(${best.r.x - p.r.x}px, ${best.r.y - p.r.y}px) scale(${Math.min(2, best.r.height / p.r.height)})` }, { transform: 'none' }], { duration: 480, easing: ease })
  })
  const gone = [...free], at = (s: string, a: Piece[]) => mid(a.filter(p => p.s === s))
  for (const p of born) {
    const o = at(p.s, gone) ?? from, x = o ? o[0] - p.r.x - p.r.width / 2 : 0, y = o ? o[1] - p.r.y - p.r.height / 2 : 0
    els[p.k].animate([{ transform: `translate(${x}px, ${y}px) scale(.3)`, opacity: 0 }, { opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: ease })
  }
  for (const p of gone) {
    const g = document.createElement('span'), to = at(p.s, born) ?? mid(born) ?? [p.r.x + p.r.width / 2, p.r.y - 20]
    g.textContent = p.t; g.className = 'gone'; g.style.cssText = `left:${p.r.x}px;top:${p.r.y}px;font-size:${getComputedStyle(row).fontSize}`; layer.append(g)
    g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${to[0] - p.r.x - p.r.width / 2}px, ${to[1] - p.r.y - p.r.height / 2}px) scale(.35)`, opacity: 0 }], { duration: 430, easing: 'ease-in', fill: 'forwards' }).finished.finally(() => g.remove())
  }
}

/* ---- squared paper: all the equals signs in one column, and nothing wider than the sheet ---- */
function lineUp(sheet: HTMLElement, now: HTMLElement) {
  const past = [...sheet.querySelectorAll<HTMLElement>('.past .eqs')], W = now.clientWidth, narrow = W < 520, NUM = narrow ? 24 : 34
  const size = (el: HTMLElement) => { const f = parseFloat(getComputedStyle(el).fontSize), w = (s: string) => Math.max(0, ...[...el.querySelectorAll<HTMLElement>(`.side[data-s=${s}]`)].map(x => x.offsetWidth / f)); return { l: w('l'), r: w('r'), k: el.children.length } }
  const N = size(now), P = past.map(size), sizes = [...new Set([N.k, ...P.map(p => p.k)])]
  let f = Math.min(56, Math.max(30, W / 13)), p = Math.min(30, Math.max(20, W / 21)), big = f
  const plan = (k: number, f: number, p: number) => {
    const cell = W / k, mine = P.filter(x => x.k === k), rel = big * 1.15, note = !narrow ? 190 : k > 1 ? 0 : 66, or = k > 1 ? 34 : 8, need = N.k === k
    const lo = Math.max(need ? N.l * f + or : 0, ...mine.map(x => x.l * p + (k > 1 ? Math.max(or, NUM) : NUM))), hi = Math.min(cell - rel - (need ? N.r * f + 8 : 0), ...mine.map(x => cell - rel - x.r * p - note))
    return { ok: lo <= hi, x: Math.max(lo, Math.min(hi, cell * (narrow ? 0.44 : 0.42))), rel }
  }
  for (const k of sizes) while (!plan(k, f, p).ok && (p > 15 || f > 18)) { if (p > 15 && p >= f * 0.5) p--; else if (f > 18) { f -= 2; big = f } else p-- }
  sheet.classList.toggle('narrow', narrow); now.style.fontSize = f + 'px'
  for (const el of past) el.style.fontSize = p + 'px'
  for (const el of [...past, now]) { const at = plan(el.children.length, f, p); el.style.setProperty('--l', at.x + 'px'); el.style.setProperty('--rel', at.rel + 'px'); el.style.setProperty('--cell', W / el.children.length + 'px'); el.closest('.step')?.classList.toggle('tight', !at.ok || (narrow && el.children.length > 1)) }
}

/* ---- the quadratic formula, filled in and worked out ---- */
function FormulaCard({ line, onClose }: { line: Line; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), f = useMemo(() => formula(line), [line])
  useEffect(() => { ref.current?.showModal() }, [])
  if (!f) return null
  const X = ({ n }: { n: N }) => <span className="ex">{isNegative(n) && n.k !== 'sum' && '−'}<Ex n={n} at="f" neg={isNegative(n) && n.k !== 'sum'} /></span>
  const V = ({ k, bare }: { k: 'a' | 'b' | 'c'; bare?: boolean }) => <b className={'k' + k}>{bare ? word(num(f[k])) : `(${word(num(f[k]))})`}</b>, L = ({ k }: { k: 'a' | 'b' | 'c' }) => <b className={'va k' + k}>{k}</b>
  const Whole = ({ top, root, low }: { top: ReactNode; root: ReactNode; low: ReactNode }) => <span className="maths"><X n={f.v} /><span className="is">=</span><span className="fr big"><span>{top}<span className="is">±</span>{root}</span><span>{low}</span></span></span>
  const Rt = ({ children }: { children: ReactNode }) => <span className="rt">√<span>{children}</span></span>
  const D = f.inside.at(-1)!, top = <X n={num(f.top)} />, low = <X n={num(f.under)} />, long = Math.max(...f.ends.map(e => e.length))
  const Row = ({ note, children }: { note: ReactNode; children: ReactNode }) => <li><div>{children}</div><p>{note}</p></li>
  return (
    <dialog ref={ref} className="formula-card" aria-label="How the quadratic formula worked" onClose={onClose} onKeyDown={e => e.stopPropagation()} onClick={e => { if (e.target === ref.current) ref.current.close() }}>
      <header><h2>The formula, filled in</h2><button className="btn small" onClick={() => ref.current?.close()}>Close</button></header>
      <ol>
        <Row note={<>Read off <L k="a" />, <L k="b" /> and <L k="c" />, signs included: <V k="a" bare /> with {word(f.v)}², <V k="b" bare /> with {word(f.v)}, <V k="c" bare /> alone.</>}><span className="maths"><Eq line={line} i={0} /></span></Row>
        <Row note="This works for every quadratic that equals 0."><Whole top={<>−<L k="b" /></>} root={<Rt><L k="b" /><sup>2</sup>&nbsp;−&nbsp;4<L k="a" /><L k="c" /></Rt>} low={<>2<L k="a" /></>} /></Row>
        <Row note="Put the numbers in. Brackets keep the signs safe."><Whole top={<>−<V k="b" /></>} root={<Rt><V k="b" /><sup>2</sup>&nbsp;−&nbsp;4<V k="a" /><V k="c" /></Rt>} low={<>2<V k="a" /></>} /></Row>
        {f.inside.slice(1).map((n, k) => <Row key={k} note={k === f.inside.length - 2 ? <>The number under the root is {word(n)}. {D.k === 'num' && D.n === 0 ? 'It is 0, so there is one answer.' : 'It is positive, so there are two answers.'}</> : f.did[k] === 'power' ? 'Work under the root first. A square is never negative.' : 'Multiply 4, a and c. Watch the sign.'}><Whole top={top} root={<Rt><X n={n} /></Rt>} low={low} /></Row>)}
        {f.root.k !== 'root' && f.ends.length > 1 && <Row note={f.root.k === 'num' ? 'The root is a whole number, so this one would have factored too.' : 'Pull the square number out of the root.'}><Whole top={top} root={<X n={f.root} />} low={low} /></Row>}
        {Array.from({ length: long }, (_, k) => <Row key={'e' + k} note={k === long - 1 ? <b>{f.ends.length > 1 ? 'Both are answers.' : 'That is the answer.'}</b> : k === 0 ? f.ends.length > 1 ? 'Split ±: once with +, once with −.' : 'Nothing is left of the root.' : 'Tidy up.'}>
          <span className="maths ends">{f.ends.map((e, i) => <span key={i}>{i > 0 && <i>or</i>}<X n={f.v} /><span className="is">=</span><X n={e[Math.min(k, e.length - 1)]} /></span>)}</span></Row>)}
      </ol>
    </dialog>
  )
}

/* ---- the bench ---- */
interface Row { line: Line[]; via?: Mark; d: number | null }
type Note = { t: ReactNode; k: 'hint' | 'bad' | 'good' } | null

export function Bench() {
  const job = useGame(s => s.bench), [work, setWork] = useState<Work | null>(job.work ?? null), [level, setLevel] = useState<string | null>(null), [n, setN] = useState(0), [seed, setSeed] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const close = useCallback(() => { sfx('tap'); useGame.getState().open(null) }, [])
  useEffect(() => { const back = document.activeElement as HTMLElement | null; box.current?.focus(); return () => back?.focus?.() }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && box.current?.querySelector('.shelf')) close()
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, [tabindex="0"]')], a = document.activeElement
      if (e.shiftKey && (a === f[0] || a === box.current)) { e.preventDefault(); f.at(-1)?.focus() } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0]?.focus() }
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])
  const deal = (l: string) => { setLevel(l); setWork(problem(l)); setN(k => k + 1) }
  const write = (t: string) => { sfx('tap'); setSeed(t); setLevel(null); setWork(null) }
  return (
    <div className="bench" role="dialog" aria-modal="true" aria-label="Algebra bench" tabIndex={-1} ref={box}>
      {work ? <Table key={n} work={work} ask={job.ask} onClose={close} back={job.back} onSolve={helped => { if (work === job.work) job.onSolve?.(); if (level && !helped) useGame.setState(s => ({ earned: s.earned + 1 })) }}
        again={work === job.work ? null : level ? () => deal(level) : () => write('')} shelf={job.work && !job.ask ? null : () => write('')} write={write} paid={!!level} />
        : <Shelf ask={job.ask} seed={seed} onClose={close} onPick={deal} onType={w => { setLevel(null); setWork(w); setN(k => k + 1) }} />}
    </div>
  )
}

/** The question, small, with every number and expression ready to be picked up whole. */
function AskCard({ ask, onPiece }: { ask: Ask; onPiece: (v: string) => void }) {
  const [stem, ...choices] = useMemo(() => [ask.stem, ...ask.choices].map(cut), [ask])
  const put = (ps: Bit[]) => ps.map((p, i) => {
    const stop = (t = '') => /^[.,;:?!)”]+/.exec(t)?.[0] ?? '', prev = ps[i - 1]?.v !== undefined
    return p.v === undefined ? <span key={i}>{prev ? p.t.slice(stop(p.t).length) : p.t}</span>
      : <span key={i} className="bit"><button type="button" aria-label={`Use ${p.t}`} onClick={() => { sfx('place'); onPiece(p.v!) }}>{p.t}</button>{ps[i + 1]?.v === undefined && stop(ps[i + 1]?.t)}</span>
  })
  return <div className="ask"><p>{put(stem)}</p><ol>{choices.map((c, i) => <li key={i}><b>{'ABCD'[i]}</b> {put(c)}</li>)}</ol></div>
}

function Shelf({ ask, seed, onPick, onType, onClose }: { ask?: Ask; seed: string; onPick: (l: string) => void; onType: (w: Work) => void; onClose: () => void }) {
  const [text, setText] = useState(seed), [v, setV] = useState<string | null>(null)
  const read = useMemo(() => { if (!text.trim()) return null; try { const l = parse(text); return { l, vs: lettersIn(l) } } catch (e) { return { no: (e as Error).message } } }, [text])
  const vs = read && 'vs' in read ? read.vs! : [], solve = v && vs.includes(v) ? v : vs.includes('x') ? 'x' : vs.includes('y') ? 'y' : vs[0]
  const box = useRef<HTMLInputElement>(null), caret = useRef(seed.length), past = useRef<{ text: string; at: number; now: string }[]>([])
  const move = (t: string, at: number) => { past.current.push({ text, at: caret.current, now: t }); caret.current = at; setText(t); if (!touchy()) { box.current?.focus(); requestAnimationFrame(() => box.current?.setSelectionRange(at, at)) } }
  const add = (v: string) => { const r = insert(text, caret.current, v); move(r.text, r.at) }
  const key = (k: string) => { const at = caret.current, pad = /[+−×÷=]/.test(k) ? ` ${k} ` : k; sfx('tap'); move((text.slice(0, at).trimEnd() + pad + text.slice(at).trimStart()).replace(/^ /, ''), text.slice(0, at).trimEnd().length + pad.length - (at ? 0 : pad[0] === ' ' ? 1 : 0)) }
  /** A piece that went in whole comes out whole. */
  const back = () => { const p = past.current.at(-1); if (p && p.now === text) { past.current.pop(); caret.current = p.at; setText(p.text); return true } past.current = []; return false }
  const rub = () => { sfx('tap'); if (back() || !caret.current) return; const at = caret.current; caret.current = at - 1; setText(text.slice(0, at - 1) + text.slice(at)) }
  const wide = read && 'l' in read && read.l!.r && !vs.length
  return (
    <div className="shelf">
      <header><h1>Algebra bench</h1><button className="btn small" onClick={onClose}>Close</button></header>
      {ask ? <AskCard ask={ask} onPiece={add} /> : <p className="hook">Drop tiles on an equation and watch each row become the next.</p>}
      <form className="own" onSubmit={e => { e.preventDefault(); if (read && 'l' in read && !wide) onType({ eq: text, for: solve }) }}>
        <label htmlFor="own">{ask ? 'Build an equation: tap parts of the question, or type' : 'Bring your own, from any question'}</label>
        <div><input id="own" ref={box} value={text} onChange={e => { caret.current = e.target.selectionStart ?? e.target.value.length; setText(e.target.value) }} onSelect={e => { caret.current = e.currentTarget.selectionStart ?? 0 }} onKeyDown={e => { if (e.key === 'Backspace' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd && back()) e.preventDefault() }} placeholder="4x - 3 = 8" autoComplete="off" autoCapitalize="none" spellCheck={false} /><button className="btn" disabled={!read || 'no' in read || !!wide}>Set it out</button></div>
        <div className="keys" role="group" aria-label="Signs">{['x', '+', '−', '×', '÷', '=', '(', ')', '²', '√'].map(k => <button type="button" key={k} onClick={() => key(k)}>{k}</button>)}<button type="button" aria-label="Take back" onClick={rub}>⌫</button></div>
        {vs.length > 1 && read && 'l' in read && read.l!.r && <div className="chips" role="group" aria-label="Solve for"><span className="chips-label">Solve for</span>{vs.map(x => <button type="button" key={x} className={'chip' + (x === solve ? ' on' : '')} aria-pressed={x === solve} onClick={() => setV(x)}>{x}</button>)}</div>}
        <p className="fmt" role="status">{read && 'no' in read ? read.no : wide ? 'There is no letter to solve for.' : 'Use x^2 for a square, sqrt( ) for a root and / for a fraction. Without an equals sign, you simplify.'}</p>
      </form>
      {!ask && <>
      <h2>Or practice</h2>
      <p className="fmt">Every row is new. Solving one without “Show me” earns a moonfish.</p>
      <div className="games">{LEVELS.map(l => <button key={l.id} className="room" onClick={() => { sfx('place'); onPick(l.id) }}><b>{l.name}</b><span className="book">{l.line}</span></button>)}</div>
      </>}
    </div>
  )
}

const POWERS: SpotOp[] = ['factor', 'split', 'power', 'root', 'formula']
function Table({ work, ask, write, onClose, onSolve, again, shelf, back = 'Done', paid }: { work: Work; ask?: Ask; write: (t: string) => void; onClose: () => void; onSolve: (helped: boolean) => void; again: (() => void) | null; shelf: (() => void) | null; back?: string; paid: boolean }) {
  const first = useMemo(() => parse(work.eq), [work.eq])
  const aim = useMemo<Aim>(() => ({ v: first.r ? work.for ?? (lettersIn(first).includes('x') ? 'x' : lettersIn(first)[0] ?? null) : null, positive: work.positive }), [first, work])
  const row = (line: Line[], via?: Mark): Row => ({ line, via, d: distance(line, aim) })
  const [rows, setRows] = useState<Row[]>(() => [row([first])]), [half, setHalf] = useState<{ line: Line[]; via: Mark } | null>(null)
  const [op, setOp] = useState<'add' | 'sub' | 'mul' | 'div'>('add'), [own, setOwn] = useState(''), [armed, setArmed] = useState<Tile | null>(null)
  const [drag, setDrag] = useState<{ tile: Tile; x: number; y: number } | null>(null), [over, setOver] = useState<number | null>(null)
  const [note, setNote] = useState<Note>(null), [asked, setAsked] = useState(0), [idle, setIdle] = useState(0), [hush, setHush] = useState(0), [helped, setHelped] = useState(false), [tiles, setTiles] = useState(0), [shake, setShake] = useState(0), [info, setInfo] = useState<Line | null>(null)
  const cur = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), snap = useRef<{ was: Piece[]; from: [number, number] | null } | null>(null), start = useRef<{ x: number; y: number; id: number } | null>(null), dragged = useRef(false), solved = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const last = rows.at(-1)!, line = half?.line ?? last.line, over2 = settled(last.line, aim) && !half, busy = !!half
  const held = drag?.tile ?? armed
  const mind = useMemo(() => worry(rows.map(r => r.d), idle), [rows, idle]), step = useMemo<Step | null>(() => { try { return over2 ? null : next(last.line, aim) } catch { return null } }, [last, over2, aim])
  const live = last.line.map((l, i) => ({ l, i, open: state(l, aim) === 'open' }))
  const extra = useMemo(() => /[√^]/.test(show(first)) || rows.some(r => r.line.some(l => /[√^]/.test(show(l)))), [first, rows])
  const inSpots = useMemo<SpotOp[]>(() => [...(['combine', 'multiply', 'divide', 'distribute'] as SpotOp[]), ...(extra || aim.v && lettersIn(first).length > 1 ? POWERS.filter(o => extra || o === 'factor') : [])], [extra, aim, first])

  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setIdle(s => s + 1) }, 1000); return () => { clearInterval(t); clearTimeout(timer.current) } }, [])
  // Line up every equals sign, fit the row to the paper, keep it in view, then let the pieces fly.
  useLayoutEffect(() => {
    const fit = () => lineUp(sheet.current!, cur.current!)
    fit(); sheet.current!.scrollTop = sheet.current!.scrollHeight
    if (snap.current && !calm()) fly(snap.current.was, cur.current!, layer.current!, snap.current.from)
    snap.current = null
    addEventListener('resize', fit); return () => removeEventListener('resize', fit)
  }, [line, rows])
  useEffect(() => { if (over2 && !solved.current) { solved.current = true; const t = setTimeout(() => sfx('solve'), 350); onSolve(helped); return () => clearTimeout(t) } }, [over2])

  const no = (t: ReactNode) => { sfx('bad'); setNote({ t, k: 'bad' }); setShake(s => s + 1); setArmed(null) }
  const play = (i: number, move: Move, from: [number, number] | null) => {
    if (busy || over2) return
    const res = act(last.line[i], move, aim), via: Mark = { i, tile: move as Tile, on: move.t === 'spot' ? targets(last.line[i], move.op, aim).find(t => t.at === move.at)?.on : undefined }
    if ('no' in res) return no(res.no)
    const put = (x: Line[]) => [...last.line.slice(0, i), ...x, ...last.line.slice(i + 1)], seen = [...new Map(put(res.out).map(l => [show(l), l])).values()]
    const done = () => { snap.current = { was: pieces(cur.current), from }; setHalf(null); setRows(r => [...r, row(seen, via)]); sfx(move.t === 'spot' ? 'chime' : 'tap') }
    setArmed(null); setNote(null); setAsked(0); setIdle(0); setOwn(''); setTiles(k => k + 1); sfx('place')
    if (res.mid && !calm()) { snap.current = { was: pieces(cur.current), from }; setHalf({ line: put([res.mid]), via }); timer.current = setTimeout(done, 950) } else done()
  }
  /** Lands a tile on equation i, at the piece with path p if it was dropped on one. */
  const land = (tile: Tile, i: number, p: string | null, from: [number, number] | null) => {
    if (!live[i]) return
    if (tile.t !== 'spot') return play(i, tile as Move, from)
    const ts = targets(last.line[i], tile.op, aim), near = (list: typeof ts) => [...list].sort((a, b) => gap(a.on) - gap(b.on))[0], gap = (on: string[]) => on.length < 2 ? 0 : +on[1].split('.').at(-1)! - +on[0].split('.').at(-1)!
    let hit
    for (let q = p; q && !hit; q = q.includes('.') ? q.slice(0, q.lastIndexOf('.')) : null) hit = near(ts.filter(t => t.on.includes(q!))) ?? near(ts.filter(t => t.on.some(o => o.startsWith(q + '.'))))
    hit ??= ts.length === 1 && (!p || !p.includes('.')) ? ts[0] : undefined
    if (hit) play(i, { t: 'spot', op: tile.op, at: hit.at }, from); else no(ts.length ? SPOTS[tile.op].miss + ' Try one of the glowing pieces.' : SPOTS[tile.op].miss)
  }
  const under = (x: number, y: number) => { const e = document.elementFromPoint(x, y), eq = e?.closest<HTMLElement>('.now .eq'); if (eq) return { i: +eq.dataset.i!, p: e!.closest<HTMLElement>('[data-p]')?.dataset.p ?? null }; return e?.closest('.now') ? { i: live.length === 1 ? 0 : live.find(l => l.open)?.i ?? 0, p: null } : null }
  const grip = (tile: Tile) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { if (busy || e.button) return; start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; dragged.current = false; e.currentTarget.setPointerCapture(e.pointerId) },
    onPointerMove: (e: React.PointerEvent) => { const s = start.current; if (!s || s.id !== e.pointerId) return; if (!dragged.current && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return; if (!dragged.current) { dragged.current = true; sfx('tap'); setArmed(null); setIdle(0) } setDrag({ tile, x: e.clientX, y: e.clientY }); setOver(under(e.clientX, e.clientY)?.i ?? null) },
    onPointerUp: (e: React.PointerEvent) => { if (!start.current) return; start.current = null; if (!dragged.current) return; const u = under(e.clientX, e.clientY); setDrag(null); setOver(null); if (u) land(tile, u.i, u.p, [e.clientX, e.clientY]) },
    onPointerCancel: () => { start.current = null; setDrag(null); setOver(null) },
    onClick: () => { if (dragged.current) { dragged.current = false; return } if (busy) return; sfx('tap'); setIdle(0); setNote(null); setArmed(a => a && id(a) === id(tile) ? null : tile) },
  })
  const goTo = (k: number) => { if (busy) return; sfx('tap'); clearTimeout(timer.current); snap.current = { was: pieces(cur.current), from: null }; solved.current = solved.current && over2 ? true : solved.current; setRows(r => r.slice(0, k + 1)); setArmed(null); setNote(null); setAsked(0); setIdle(0); setHush(0) }
  const undo = () => { if (rows.length > 1) goTo(rows.length - 2) }
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (held) { setArmed(null); setDrag(null); start.current = null } else onClose() } if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); undo() } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  })

  const lit = (i: number): Lit | undefined => held?.t === 'spot' && !busy ? { on: new Set(targets(last.line[i], held.op, aim).flatMap(t => t.on)), use: p => land(held, i, p, null) } : undefined
  /** Where Apply puts the tile that is picked. For a one-place tile, that is the tutor's own choice or else the closest pair. */
  const pick = useMemo<{ i: number; at?: string; on?: string[]; many?: boolean } | null>(() => {
    if (!armed || busy || over2) return null
    const open = last.line.map((l, i) => ({ l, i })).filter(q => last.line.length === 1 || state(q.l, aim) === 'open')
    if (armed.t !== 'spot') return open[0] ? { i: open[0].i } : null
    const all = open.flatMap(({ l, i }) => targets(l, armed.op, aim).map(t => ({ i, at: t.at, on: t.on }))), far = (on: string[]) => on.length < 2 ? 0 : +on[1].split('.').at(-1)! - +on[0].split('.').at(-1)!
    const best = all.find(t => step?.move.t === 'spot' && step.move.op === armed.op && step.move.at === t.at) ?? [...all].sort((a, b) => far(a.on) - far(b.on))[0]
    return best ? { ...best, many: all.length > 1 } : null
  }, [armed, busy, over2, last, aim, step])
  const apply = (i: number, e: React.MouseEvent) => { e.stopPropagation(); if (armed) play(i, armed.t === 'spot' ? { t: 'spot', op: armed.op, at: pick!.at! } : armed as Move, e.detail ? [e.clientX, e.clientY] : null) }
  /** The operation row, shown under the current row while a tile is held. */
  const ghost = (i: number): Mark | undefined => pick?.i === i && armed && !busy ? { i, tile: armed, on: pick.on } : held?.t === 'both' && !busy && (over === i || (over === null && armed && live[i].open)) ? { i, tile: held } : undefined
  const amts = useMemo(() => { const m = new Map<string, N>(); for (const l of live) if (l.open || live.length === 1) for (const a of amounts(l.l, op, aim)) m.set(str(a), a); return [...m.values()].slice(0, 9) }, [last, op])
  const mine = useMemo(() => { if (!own.trim()) return null; try { const l = parse(own); return l.r ? { no: 'Just an amount, without an equals sign.' } : { a: l.l } } catch (e) { return { no: (e as Error).message } } }, [own])

  /* the tutor */
  const lvl = asked ? asked : rows.length <= hush ? 0 : mind.level, glow = step && (asked >= 2 || (!asked && lvl === 2)) ? step : null, home = !asked && lvl === 3
  const glowId = glow ? id(glow.move as Tile) : null
  useEffect(() => { if (glow?.move.t === 'both' && ['add', 'sub', 'mul', 'div'].includes(glow.move.op)) setOp(glow.move.op as typeof op) }, [glow])
  const spoken = useRef(0); useEffect(() => { if (lvl > spoken.current && !asked) sfx('mew'); spoken.current = lvl }, [lvl, asked])
  const goal = !first.r ? 'Make it as short as it can be' : `Get ${aim.v ?? 'it'} alone`
  let talk: ReactNode
  if (over2) talk = null
  else if (note) talk = note.t
  else if (armed) talk = !pick ? armed.t === 'spot' ? SPOTS[armed.op].miss : 'There is nothing left to use this on.' : pick.many ? 'Apply uses the marked place. Or tap another glowing piece.' : live.filter(l => l.open).length > 1 && armed.t !== 'spot' ? 'Apply it here, or beside the equation you want.' : <><b>{words(armed)[0]}</b>, ready to go.</>
  else if (home) talk = mind.why === 'lost' ? <>Every row here is still true, but I cannot see a short way out of this one. Row {mind.best + 1} was {rows[mind.best].d} {rows[mind.best].d === 1 ? 'tile' : 'tiles'} from the end.</> : <>You have been exploring, and nothing is broken: every row is still true. But this one is {last.d} tiles from the end, and row {mind.best + 1} was only {rows[mind.best].d}.</>
  else if (lvl >= 2 && step) talk = <>{step.nudge} <b>{step.say}</b></>
  else if (lvl === 1 && step) talk = <>{!asked && mind.why !== 'still' && 'This is drifting a little. '}{step.nudge}</>
  else if (lvl && !step) talk = 'I cannot see a short way from this row. Go back one and try another tile.'
  else if (rows.length === 1) talk = touchy() ? 'Drag a tile onto the equation. Or tap a tile, then tap where it goes.' : 'Drag a tile onto the equation. Or click a tile, then click where it goes.'
  else talk = 'What next? Any order that is true will do.'

  const tileBtn = (tile: Tile, face: ReactNode, name: string, extraCls = '') => <button key={id(tile)} className={`aat ${tile.t}${armed && id(armed) === id(tile) ? ' on' : ''}${glowId === id(tile) ? ' glow' : ''}${drag && id(drag.tile) === id(tile) ? ' away' : ''} ${extraCls}`} aria-pressed={!!armed && id(armed) === id(tile)} aria-label={name} {...grip(tile)}>{face}</button>
  const ends = over2 ? last.line.map(l => ({ l, s: state(l, aim), c: aim.v ? check(first, l, aim.v) : null })) : []
  const good = ends.filter(e => e.s === 'done' && e.c?.ok !== false), par = rows[0].d ?? tiles
  return (
    <>
      <div className="paper" ref={sheet}>
        <header><h1>{goal}</h1><Mute /></header>
        {ask && <AskCard ask={ask} onPiece={v => { if (/[=<>≤≥]/.test(v) || !first.r || over2) write(v); else { setNote(null); setIdle(0); setOwn(v) } }} />}
        <ol className="past">{rows.slice(0, half ? undefined : -1).map((r, k) => { const via = rows[k + 1]?.via ?? half?.via; return (
          <li key={k}><button onClick={() => goTo(k)} aria-label={`Row ${k + 1}: ${r.line.map(l => word2(show(l))).join(' or ')}. ${via ? words(via.tile)[0] : ''}. Go back to here`} className={'step ' + (via?.tile.t ?? '') + (home && k === mind.best ? ' home' : '')}>
            <small>{k + 1}</small><span className="maths eqs">{r.line.map((l, i) => <span className="cell" key={i}>{i > 0 && <i className="or">or</i>}<Eq line={l} i={i} mark={via?.i === i ? via : undefined} /></span>)}</span>
            {via && <em><span>{words(via.tile)[0]}</span><span>{words(via.tile)[1]}</span></em>}</button>
            {via?.tile.t === 'spot' && via.tile.op === 'formula' && <button className="info" aria-label="See the numbers in the formula, worked out" onClick={() => { sfx('open'); setInfo(r.line[via.i]) }}>i</button>}</li>) })}</ol>
        {info && <FormulaCard line={info} onClose={() => { sfx('close'); setInfo(null) }} />}
        <div key={'s' + shake} className={'now eqs' + (shake ? ' shake' : '') + (held ? ' ready ' + held.t : '')} ref={cur} role="group" aria-label={`Current row: ${line.map(l => word2(show(l))).join(' or ')}`}
          onClick={e => { if (!armed) return; const u = under(e.clientX, e.clientY); if (u) land(armed, u.i, u.p, [e.clientX, e.clientY]) }}>
          {line.map((l, i) => <span key={i} className={'cell one' + (over === i ? ' over' : '') + (over2 && ends[i]?.c?.ok === false ? ' false' : '') + (over2 || (live[i] && !live[i].open && !half) ? ' fin' : '')}>{i > 0 && <i className="or">or</i>}<Eq line={l} i={i} lit={half ? undefined : lit(i)} mark={half ? undefined : ghost(i)} />{pick && armed && (armed.t === 'spot' ? pick.i === i : last.line.length === 1 || live[i]?.open) && <button className="apply" aria-label={`Apply: ${words(armed)[0]}${line.length > 1 ? ', to ' + word2(show(l)) : ''}`} onClick={e => apply(i, e)}>Apply</button>}</span>)}
        </div>
        {over2 && <div className="fin-card">
          {ends.map((e, i) => <p key={i}>{e.s === 'never' ? <><b>No solution.</b> This is never true, whatever {aim.v} is.</> : e.s === 'always' ? <><b>Every number works.</b> Both sides are always equal.</> : e.c?.ok === false ? <><b>{word2(show(e.l))} is a false answer.</b> Put it back in the first row and you get {e.c.text}. Squaring can add answers like this, so always check.</> : e.c?.text ? <>Check {word2(show(e.l))}: put it back and you get <b>{e.c.text}</b>.</> : null}</p>)}
          {!good.length && ends.some(e => e.c?.ok === false) && <p><b>No answer fits,</b> so there is no solution.</p>}
          <p>{tiles} {tiles === 1 ? 'tile' : 'tiles'} used. {tiles <= par ? 'That is as short as I know how.' : `I know a way in ${par}.`}{paid && !helped && ' One moonfish for you.'}</p>
          <div className="row"><button className="btn" onClick={again ?? onClose}>{again ? (paid ? 'Another one' : 'New equation') : back}</button>{again && <button className="btn quiet" onClick={onClose}>{ask ? back : 'Close'}</button>}</div>
        </div>}
      </div>
      <aside className="tools">
        <div className="tools-top">
          <button className="btn small" disabled={rows.length < 2 || busy} onClick={undo}>Undo</button>
          {shelf && <button className="btn small" onClick={shelf}>{ask ? 'Write my own' : 'Practice shelf'}</button>}
          <button className="btn small" onClick={onClose}>Close</button>
        </div>
        {!over2 && <>
          <div className={'coach ' + (note?.k ?? (lvl ? 'hint' : ''))} role="status" aria-live="polite"><CatFace coat="blue" size={48} /><div><p>{talk}</p>
            <div className="row">{pick && armed && <button className={'apply ' + armed.t} onClick={e => apply(pick.i, e)}>Apply</button>}{home && <><button className="chip hot" onClick={() => goTo(mind.best)}>Back to row {mind.best + 1}</button><button className="chip" onClick={() => { sfx('tap'); setHush(rows.length + 2) }}>Keep exploring</button></>}
              {!home && step && asked < 2 && <button className="chip" onClick={() => { sfx('tap'); setNote(null); setAsked(Math.min(2, Math.max(asked, lvl) + 1)) }}>{Math.max(asked, lvl) ? 'Which tile?' : 'Give me a nudge'}</button>}
              {!home && step && asked >= 2 && <button className="chip" disabled={busy} onClick={() => { setHelped(true); play(step.i, step.move, null) }}>Show me</button>}</div></div></div>
          <div className="tray">
            {first.r && <section><h2>Both sides</h2>
              <div className="ops" role="group" aria-label="Operation for both sides">{(['add', 'sub', 'mul', 'div'] as const).map(o => <button key={o} className={o === op ? 'on' : ''} aria-pressed={o === op} aria-label={{ add: 'Add', sub: 'Subtract', mul: 'Multiply', div: 'Divide' }[o]} onClick={() => { sfx('tap'); setOp(o); setArmed(null); setIdle(0) }}>{SIGN[o]}</button>)}</div>
              <div className="set">{amts.map(a => tileBtn({ t: 'both', op, a }, <Amount op={op} a={a} />, `${{ add: 'Add', sub: 'Subtract', mul: 'Multiply by', div: 'Divide by' }[op]} ${word(a)} on both sides`))}
                {mine && 'a' in mine && tileBtn({ t: 'both', op, a: mine.a! }, <Amount op={op} a={mine.a!} />, `${SIGN[op]} ${word(mine.a!)} on both sides`, 'mine')}
                <input className="own-amt" value={own} onChange={e => { setOwn(e.target.value); setIdle(0) }} placeholder="other" aria-label="Another amount, such as 7 or 2x" autoComplete="off" autoCapitalize="none" spellCheck={false} />
                {!extra && tileBtn({ t: 'flip' }, <><b>⇄</b><small>swap sides</small></>, 'Swap the two sides', 'wide')}</div>
              {mine && 'no' in mine && <p className="fmt">{mine.no}</p>}
              <div className="set">{extra && <>{tileBtn({ t: 'both', op: 'rt' }, <><b>√</b><small>of both sides</small></>, 'Square root of both sides', 'wide')}{tileBtn({ t: 'both', op: 'sq' }, <><b>( )²</b><small>square both</small></>, 'Square both sides', 'wide')}{tileBtn({ t: 'flip' }, <><b>⇄</b><small>swap sides</small></>, 'Swap the two sides', 'wide')}</>}</div></section>}
            <section><h2>In one place</h2><div className="set">{inSpots.map(o => tileBtn({ t: 'spot', op: o }, <><b>{SPOTS[o].face}</b><small>{SPOTS[o].name}</small></>, SPOTS[o].name, 'wide'))}</div></section>
          </div>
        </>}
      </aside>
      <div className="fx" ref={layer} aria-hidden="true" />
      {drag && <div className={'aat held ' + drag.tile.t} style={{ left: drag.x, top: drag.y }} aria-hidden="true">{drag.tile.t === 'both' && drag.tile.a ? <Amount op={drag.tile.op} a={drag.tile.a} /> : <b>{drag.tile.t === 'flip' ? '⇄' : drag.tile.t === 'spot' ? SPOTS[drag.tile.op].face : SIGN[drag.tile.op]}</b>}</div>}
    </>
  )
}
const Amount = ({ op, a }: { op: BothOp; a: N }) => <b className="maths">{SIGN[op]}<Ex n={a} at="a" /></b>
