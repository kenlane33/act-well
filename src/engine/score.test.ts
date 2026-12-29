import { expect, test } from 'bun:test'
import { read, TUNES } from './score'
import { hz, strike } from './voices'

test('every bar adds up and every layer loops together', () => {
  for (const [id, t] of Object.entries(TUNES)) {
    const beats = t.layers.map(l => read(l.n).beats)
    for (const [i, l] of t.layers.entries()) {
      read(l.n).bars.forEach((b, j) => { if (b % t.bar) throw new Error(`${id} layer ${i} ${l.v} bar ${j + 1} has ${b} beats`) })
      if (beats[i] !== beats[0]) throw new Error(`${id} layer ${i} ${l.v} lasts ${beats[i]}, not ${beats[0]}`)
    }
  }
})
test('strings and bells sound the note they are asked for', () => {
  const rate = 44100
  for (const v of ['harp', 'guitar', 'piano', 'bell', 'box', 'marimba'] as const) for (const m of [45, 57, 69, 81]) {
    const s = strike(v, m, rate), from = 1200, n = 16384, at = (f: number) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / rate; a += (s[from + i] ?? 0) * w * Math.cos(p); b += (s[from + i] ?? 0) * w * Math.sin(p) } return Math.hypot(a, b) }
    let best = 0, cents = 0
    for (let c = -80; c <= 80; c += 4) { const p = at(hz(m) * 2 ** (c / 1200)); if (p > best) { best = p; cents = c } }
    if (Math.abs(cents) > 12) throw new Error(`${v} ${m} is ${cents} cents off`)
    expect(Math.max(...s.slice(0, 20000).map(Math.abs))).toBeLessThanOrEqual(0.91)
  }
})
