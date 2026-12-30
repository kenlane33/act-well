import type { ReactNode } from 'react'
import { parse } from './engine'

/** A question brought along to the bench. */
export interface Ask { stem: string; choices: string[] }
/** One bit of a question. With `v` it can be dropped into an equation whole; without, it is only words. */
export interface Piece { t: string; v?: string }

/** The words of a question, with any table written out row by row. */
export function plain(n: ReactNode): string {
  if (n == null || typeof n === 'boolean') return ''
  if (Array.isArray(n)) return n.map(plain).join('')
  if (typeof n !== 'object') return String(n)
  const { type, props } = n as { type?: unknown; props?: { children?: ReactNode } }, inner = plain(props?.children)
  return type === 'sup' ? `^(${inner})` : type === 'table' ? ' ' + inner.trim().replace(/[,;]$/, '') : type === 'tr' ? inner.trim().replace(/,$/, ';') + ' ' : type === 'th' ? inner + ': ' : type === 'td' ? inner + ', ' : inner
}

const WORDS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const JOIN = /^[+−\-=<>≤≥·×÷]$/, LETTER = /^[b-zB-HJ-Zπθ]$/
const reads = (v: string) => { try { parse(v); return true } catch { return false } }
/** What a bit of a question means in an equation, or null if it is only words. */
function value(t: string): string | null {
  if (/^[a-z]\([^)]*\)$/i.test(t)) return null // f(−2) is not f times −2
  const w = WORDS.indexOf(t.toLowerCase()); if (w >= 0) return String(w + 2)
  let m = /^(\d+):(\d+)$/.exec(t); if (m) return `${m[1]}/${m[2]}`
  m = /^(\d+(?:\.\d+)?)%$/.exec(t); if (m) return `${m[1]}/100`
  if (t.length === 1 && /[a-zπθ]/i.test(t)) return LETTER.test(t) ? t : null
  const v = t.replace(/^[a-z]\([a-z]\) = /, '').replace(/[$°]/g, '').replace(/(\d),(?=\d{3})/g, '$1')
  return /\d|[²√=]/.test(v) && !(v.includes('=') ? /[a-zA-Z]{3}/ : /[a-zA-Z]{2}/).test(v) && reads(v) ? v : null
}
/** Splits a question so that each number, letter, expression or equation is a single piece. */
export function pieces(text: string): Piece[] {
  const bits = text.replace(/-(?=[a-z]{2})/g, ' \u0000').split(/\s+/).filter(Boolean).map(raw => {
    const m = /^(["“]?)(.*?)([.,;:?!"”]*)$/.exec(raw)!; let [, pre, mid, post] = m
    const full = mid, end = post, start = pre
    // A bracket that only opens or only closes belongs to a point such as (−2, 7), not to the number.
    const count = (c: string) => mid.split(c).length - 1
    if (mid[0] === '(' && count('(') > count(')') && post.includes(',')) { pre += '('; mid = mid.slice(1) }
    if (mid.endsWith(')') && count(')') > count('(')) { post = ')' + post; mid = mid.slice(0, -1) }
    return { pre, mid, post, full, end, start }
  })
  const out: Piece[] = [], say = (t: string) => { const l = out.at(-1); if (l && l.v === undefined) l.t += t; else if (t) out.push({ t }) }
  for (let i = 0; i < bits.length;) {
    // The longest run joined by signs that the bench can read, such as 4x − 6y = 18.
    let best = 0, got: string | null = null, whole = false
    // The A in tan A = 5/12 is an angle, so it stays with its word.
    if (/^(sin|cos|tan|log.?)$/.test(bits[i - 1]?.full ?? '')) { say(' ' + bits[i].start + bits[i].full + bits[i].end); i++; continue }
    for (let j = i; j < bits.length; j++) { // first with brackets as written, such as C = 8(c + 25)
      const v = value(bits.slice(i, j + 1).map(b => b.full).join(' '))
      if (v !== null && bits.slice(i, j + 1).some(b => b.full.includes('(')) && (j === i || /[+−=<>≤≥·]/.test(bits.slice(i, j + 1).map(b => b.full).join('')))) { best = j + 1; got = v; whole = true }
      if (bits[j].end || /[a-zA-Z]{2}/.test(bits[j].full) || bits[j + 1]?.start) break
    }
    if (!whole) for (let j = i; j < bits.length; j += 2) {
      const t = bits.slice(i, j + 1).map(b => b.mid).join(' '), v = value(t)
      if (v !== null) { best = j + 1; got = v }
      if (bits[j].post || !bits[j + 1] || bits[j + 1].pre || bits[j + 1].post || !JOIN.test(bits[j + 1].mid) || bits[j + 2]?.pre || /^(sin|cos|tan)\(/.test(bits[j + 3]?.mid ?? '')) break
    }
    if (i && !bits[i].mid.startsWith('\u0000')) say(' ')
    if (got === null) { say((bits[i].pre + bits[i].mid + bits[i].post).replace('\u0000', '-')); i++; continue }
    say(whole ? bits[i].start : bits[i].pre); out.push({ t: bits.slice(i, best).map(b => whole ? b.full : b.mid).join(' '), v: got }); say(whole ? bits[best - 1].end : bits[best - 1].post); i = best
  }
  return out.filter(p => p.t)
}

/** Puts a piece into the box at the caret, as one unit that keeps its own value. An equation takes the whole box. */
export function insert(text: string, at: number, v: string): { text: string; at: number } {
  if (/[=<>≤≥]/.test(v)) return { text: v, at: v.length }
  const pre = text.slice(0, at).trimEnd(), post = text.slice(at).trimStart(), fresh = !pre || /[=<>≤≥(]$/.test(pre)
  const loose = /^[−-]|[+−-]/.test(v) && (!fresh || /^[·*×/÷^²³]/.test(post)), whole = loose || (v.includes('/') && (/[/÷·×*\w)]$/.test(pre) || /^[\w(^²³/]/.test(post))) ? `(${v})` : v
  const head = pre + (pre && !/[(√]$/.test(pre) ? ' ' : '') + whole
  return { text: head + (post ? (/^[)²³^]/.test(post) ? '' : ' ') + post : ''), at: head.length }
}
