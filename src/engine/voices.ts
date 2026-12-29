/** Struck and plucked instruments, worked out sample by sample. No recordings, so nothing to load or license. */
export type Struck = 'harp' | 'guitar' | 'piano' | 'bell' | 'box' | 'marimba' | 'drum' | 'taiko' | 'shaker' | 'wood' | 'stab'
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const noise = (seed: number) => { let s = seed | 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 2147483648 - 1 } }

/** A sum of fading sine waves: [multiple of the pitch, loudness, seconds to fade]. */
function chime(out: Float32Array, f: number, rate: number, parts: [number, number, number][]) {
  for (const [m, a, d] of parts) {
    if (f * m > rate * 0.45) continue
    const w = 2 * Math.PI * f * m / rate, k = 2 * Math.cos(w), fade = Math.exp(-1 / (d * rate))
    let y1 = Math.sin(-w), y2 = Math.sin(-2 * w), g = a
    for (let i = 0; i < out.length; i++) { const y = k * y1 - y2; y2 = y1; y1 = y; out[i] += y * g; g *= fade }
  }
}
/** Karplus-Strong: a burst of noise running round a loop that slowly dulls it, which is how a string behaves. */
function string(out: Float32Array, f: number, rate: number, bright: number, hold: number, seed: number) {
  const n = Math.max(2, Math.floor(rate / f - 0.5)), frac = rate / f - 0.5 - n, loop = new Float32Array(n + 1), r = noise(seed)
  let lp = 0, prev = 0, apIn = 0, apOut = 0
  for (let i = 0; i < n; i++) { lp += (r() - lp) * bright; loop[i] = lp }
  // Pluck a third of the way along, which softens every third overtone.
  const third = Math.floor(n / 3), src = loop.slice(); for (let i = 0; i < n; i++) loop[i] = src[i] - 0.7 * src[(i + third) % n]
  let mean = 0; for (let i = 0; i < n; i++) mean += loop[i] / n
  for (let i = 0; i < n; i++) loop[i] -= mean
  const c = (1 - frac) / (1 + frac), keep = 0.001 ** (1 / (f * hold))
  for (let i = 0, p = 0; i < out.length; i++) {
    const v = loop[p], avg = (v + prev) * 0.5 * keep; prev = v
    const ap = c * avg + apIn - c * apOut; apIn = avg; apOut = ap
    loop[p] = ap; out[i] += v; p = p + 1 === n ? 0 : p + 1
  }
}

const LENGTH: Record<Struck, number> = { harp: 2.6, guitar: 2.2, piano: 3.4, bell: 3, box: 2, marimba: 0.9, drum: 0.9, taiko: 1.3, shaker: 0.14, wood: 0.16, stab: 0.55 }
export function strike(v: Struck, midi: number, rate: number) {
  const f = hz(midi), out = new Float32Array(Math.floor(LENGTH[v] * rate)), r = noise(midi * 7919 + 13)
  if (v === 'harp') string(out, f, rate, 0.55, 2.8, midi + 1)
  else if (v === 'guitar') { string(out, f, rate, 0.3, 2, midi + 5); chime(out, f, rate, [[1, 0.12, 0.5]]) }
  else if (v === 'piano') {
    const d = Math.min(3.2, 420 / f) + 0.35
    const parts: [number, number, number][] = []; for (let n = 1; n < 9; n++) { const m = n * Math.sqrt(1 + 0.0004 * n * n); parts.push([m, 0.62 / n ** 1.7, d / (1 + n * 0.42)], [m * 1.0009, 0.3 / n ** 1.7, d * 0.8 / (1 + n * 0.3)]) }
    chime(out, f, rate, parts)
    let lp = 0; for (let i = 0; i < rate * 0.03; i++) { lp += (r() - lp) * 0.12; out[i] += lp * 0.5 * (1 - i / (rate * 0.03)) }
  } else if (v === 'bell') chime(out, f, rate, [[1, 0.6, 1.1], [2.0, 0.3, 0.8], [3.01, 0.2, 0.45], [4.17, 0.14, 0.28], [5.43, 0.09, 0.18], [6.79, 0.05, 0.1]])
  else if (v === 'box') chime(out, f, rate, [[1, 0.7, 0.55], [2.002, 0.16, 0.35], [4.01, 0.22, 0.16], [6.9, 0.09, 0.05]])
  else if (v === 'marimba') chime(out, f, rate, [[1, 0.9, 0.2], [3.93, 0.28, 0.05], [9.2, 0.12, 0.015]])
  else if (v === 'wood') { chime(out, f, rate, [[1, 0.6, 0.02], [2.7, 0.35, 0.012]]); for (let i = 0; i < rate * 0.004; i++) out[i] += r() * 0.25 }
  else if (v === 'stab') { // a short bow stroke: two rough strings and an octave below, through a filter that closes
    let y = 0, y2 = 0; const saw = (h: number, i: number) => { const p = (h * i / rate) % 1; return 2 * p - 1 }
    for (let i = 0; i < out.length; i++) { const t = i / rate, x = 0.4 * saw(f * 0.995, i) + 0.4 * saw(f * 1.005, i) + 0.25 * saw(f / 2, i), k = 1 - Math.exp(-2 * Math.PI * (600 + 2000 * Math.exp(-t / 0.08)) / rate); y += (x - y) * k; y2 += (y - y2) * k; out[i] = y2 * Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.03) / 0.085) }
  } else if (v === 'shaker') { let q = 0; for (let i = 0; i < out.length; i++) { const x = r(), h = x - q; q = x; const t = i / rate; out[i] = h * 0.4 * Math.min(1, t / 0.02) * Math.exp(-t * 34) } }
  else { // drums: a skin that drops in pitch, and the slap of the stick
    const big = v === 'taiko', len = big ? 0.34 : 0.2; let ph = 0, lp = 0
    for (let i = 0; i < out.length; i++) { const t = i / rate; ph += 2 * Math.PI * f * (1 + (big ? 1.1 : 0.7) * Math.exp(-t * 26)) / rate; lp += (r() - lp) * (big ? 0.09 : 0.2); out[i] = Math.sin(ph) * Math.exp(-t / len) + lp * 1.4 * Math.exp(-t * 38) }
  }
  // Even out the loudness, take the click off the start and let the end fall to silence.
  let top = 0; for (let i = 0; i < out.length; i++) top = Math.max(top, Math.abs(out[i]))
  const rise = rate * 0.002, tail = out.length * 0.25
  for (let i = 0; i < out.length; i++) out[i] *= (0.9 / (top || 1)) * Math.min(1, i / rise) * Math.min(1, (out.length - i) / tail)
  return out
}
