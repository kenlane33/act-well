import { CAPES, COATS_L, FISH_IDS, GAME_IDS, HALLS, HATS, QUESTIONS, STEPS, WARES, type HallId } from './catalog'
import { blank, today, type Memory, type Progress, type Saved } from './store'

// A save squeezed into letters and numbers that can be scanned, pasted or, at a pinch, typed.
// Crockford base 32: no I, L, O or U, so nothing looks like anything else.
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const VERSION = 1

class Bits {
  out: number[] = []; at = 0
  constructor(public src: number[] = []) {}
  put(v: number, n: number) { for (let i = n - 1; i >= 0; i--) this.out.push((v >> i) & 1) }
  get(n: number) { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + (this.src[this.at++] ?? 0); return v }
  /** Lists carry their own length, so codes from before new content was added still read correctly. */
  putList(vals: number[], n: number) { let len = vals.length; while (len && !vals[len - 1]) len--; this.put(len, 10); vals.slice(0, len).forEach(v => this.put(v, n)) }
  getList(n: number) { return Array.from({ length: this.get(10) }, () => this.get(n)) }
}
const sum = (b: number[]) => { let h = 7; for (let i = 0; i < b.length; i++) h = (h * 33 + b[i] + 1) % 1048573; return h }

export function encode(s: Saved) {
  const w = new Bits(), clamp = (n: number, m: number) => Math.max(0, Math.min(m, Math.round(n)))
  w.put(VERSION, 4)
  w.putList(HALLS.map(h => { const t = s.progress[h].trial; return t === null ? 0 : 1 + clamp(t * 10, 10) }), 4)
  w.putList(STEPS.map(k => { const [h, id] = k.split('/'); return s.progress[h as HallId].steps.includes(id) ? 1 : 0 }), 1)
  // 0 unseen, 1 missed, 2 shaky, 3 solid
  w.putList(QUESTIONS.map(q => { const m = s.memory[q]; return !m ? 0 : m.box === 0 ? 1 : m.box < 3 ? 2 : 3 }), 2)
  w.putList(FISH_IDS.map(f => s.fish.includes(f) ? 1 : 0), 1)
  w.putList(WARES.map(([id]) => s.owned.includes(id) ? 1 : 0), 1)
  w.put(COATS_L.indexOf(s.coat), 3); w.put(Math.max(0, CAPES.findIndex(c => c[0] === s.cape)), 4); w.put(HATS.findIndex(h => h[0] === s.hat), 3)
  w.put(clamp(s.earned, 65535), 16); w.put(clamp(s.gateBest * 10, 10), 4)
  w.put(clamp(s.nights, 4095), 12); w.put(clamp(s.streak, 4095), 12); w.put(clamp(s.lastNight + 9, 16383), 14)
  // Fields added later go at the end. A code from before them reads as zeros here.
  w.putList(GAME_IDS.map(g => clamp(s.games[g] ?? 0, 12)), 4)
  while ((w.out.length + 20) % 5) w.out.push(0)
  const body = [...w.out]
  w.put(sum(body), 20)
  let code = ''
  for (let i = 0; i < w.out.length; i += 5) code += ABC[parseInt(w.out.slice(i, i + 5).join(''), 2)]
  return code.match(/.{1,5}/g)!.join('-')
}

export function decode(text: string): Saved | null {
  const clean = text.toUpperCase().replace(/^.*#P-/s, '').replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  const bits: number[] = []
  for (const ch of clean) { const v = ABC.indexOf(ch); if (v < 0) return null; for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1) }
  if (bits.length < 100) return null
  const body = bits.slice(0, -20)
  if (parseInt(bits.slice(-20).join(''), 2) !== sum(body)) return null
  const r = new Bits(body), s = blank(), day = today()
  if (r.get(4) !== VERSION) return null
  r.getList(4).forEach((t, i) => { if (t && HALLS[i]) s.progress[HALLS[i]].trial = (t - 1) / 10 })
  r.getList(1).forEach((on, i) => { if (on && STEPS[i]) { const [h, id] = STEPS[i].split('/'); s.progress[h as HallId].steps.push(id) } })
  r.getList(2).forEach((m, i) => { if (m && QUESTIONS[i]) s.memory[QUESTIONS[i]] = [{ box: 0, due: day }, { box: 1, due: day + 1 }, { box: 3, due: day + 7 }][m - 1] })
  s.fish = r.getList(1).flatMap((on, i) => on && FISH_IDS[i] ? [FISH_IDS[i]] : [])
  s.owned = r.getList(1).flatMap((on, i) => on && WARES[i] ? [WARES[i][0]] : [])
  s.coat = COATS_L[r.get(3)] ?? 'seal'; s.cape = CAPES[r.get(4)]?.[0] ?? CAPES[0][0]; s.hat = HATS[r.get(3)]?.[0] ?? 'none'
  s.earned = r.get(16); s.gateBest = r.get(4) / 10; s.nights = r.get(12); s.streak = r.get(12); s.lastNight = r.get(14) - 9
  r.getList(4).forEach((n, i) => { if (n && GAME_IDS[i]) s.games[GAME_IDS[i]] = Math.min(12, n) })
  s.seenHelp = true
  return s
}

/** Joins two saves and keeps the best of both. Nothing in either is lost. */
export function join(a: Saved, b: Saved): Saved {
  const both = <T,>(x: T[], y: T[]) => [...new Set([...x, ...y])]
  const progress = Object.fromEntries(HALLS.map(h => {
    const p = a.progress[h], q = b.progress[h], best = Math.max(p.trial ?? -1, q.trial ?? -1)
    return [h, { steps: both(p.steps, q.steps), trial: best < 0 ? null : best } satisfies Progress]
  })) as Record<HallId, Progress>
  const memory: Record<string, Memory> = { ...b.memory }
  for (const [k, m] of Object.entries(a.memory)) { const o = memory[k]; if (!o || m.box >= o.box) memory[k] = m }
  const games = { ...a.games }
  for (const id of GAME_IDS) if (b.games[id] !== undefined) games[id] = Math.max(games[id] ?? 0, b.games[id])
  const late = b.lastNight > a.lastNight ? b : a
  return {
    ...a, progress, memory, games, fish: both(a.fish, b.fish), owned: both(a.owned, b.owned), earned: Math.max(a.earned, b.earned),
    coat: b.coat, cape: b.cape, hat: b.hat, gateBest: Math.max(a.gateBest, b.gateBest), nights: Math.max(a.nights, b.nights),
    streak: a.lastNight === b.lastNight ? Math.max(a.streak, b.streak) : late.streak, lastNight: late.lastNight, essay: a.essay || b.essay, seenHelp: true,
  }
}
export const tally = (s: Saved) => ({ steps: HALLS.reduce((n, h) => n + s.progress[h].steps.length, 0), duels: HALLS.filter(h => s.progress[h].trial !== null).length, fish: s.fish.length })
