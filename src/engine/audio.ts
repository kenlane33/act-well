import { useGame } from '../store'
import { read, TUNES, type TuneId, type Voice } from './score'
import { hz, strike, type Struck } from './voices'

/*
 * music voices ─ tune fade ─ duck ─ music volume ┐
 * sounds ─ effects volume ───────────────────────┼─ mute ─ limiter ─ speakers
 * a little of both ─ a stone hall of reverb ─────┘
 */
type Ctx = BaseAudioContext
const RATE = 24000, HELD = new Set<Voice>(['flute', 'strings', 'horn'])
interface Bus { dry: AudioNode; wet: AudioNode }
interface Rig { ctx: Ctx; out: GainNode; tunes: GainNode; duck: GainNode; music: GainNode; fx: GainNode; loud: Bus; song: Bus; hiss: AudioBuffer; bank: Map<string, AudioBuffer> }

function build(ctx: Ctx): Rig {
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const out = gain(), limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2
  const trim = gain(0.72); out.connect(limit).connect(trim).connect(ctx.destination)
  const music = gain(), fx = gain(), duck = gain(), tunes = gain(), hall = ctx.createConvolver(), back = gain(0.9)
  tunes.connect(duck).connect(music).connect(out); fx.connect(out)
  // A hall made of fading noise, duller as it dies away.
  const n = Math.floor(ctx.sampleRate * 2.3), ir = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.16 + 0.5 * Math.exp(-t * 3)); d[i] = lp * Math.min(1, t / 0.012) * Math.exp(-t * 2.9) } }
  hall.buffer = ir; hall.connect(back).connect(out)
  const songWet = gain(0.55), loudWet = gain(0.4), songIn = gain(), loudIn = gain()
  songWet.connect(hall); loudWet.connect(hall); music.connect(songWet); loudIn.connect(fx); songIn.connect(tunes)
  const wetIn = gain(), wetVol = gain(); wetIn.connect(wetVol).connect(loudWet)
  // The wet path of an effect follows the same volume as the effect itself.
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1
  const rig = { ctx, out, tunes, duck, music, fx, loud: { dry: loudIn, wet: wetIn }, song: { dry: songIn, wet: songIn }, hiss, bank: new Map<string, AudioBuffer>() }
  wets.set(rig, wetVol)
  return rig
}
const wets = new WeakMap<Rig, GainNode>()

/* ---- voices ---- */
// Struck notes are drawn every third semitone and bent the rest of the way.
const root = (m: number) => Math.round(m / 3) * 3
function struck(r: Rig, v: Struck, m: number) {
  const id = v + m; let b = r.bank.get(id)
  if (!b) { const s = strike(v, m, RATE); b = r.ctx.createBuffer(1, s.length, RATE); b.getChannelData(0).set(s); r.bank.set(id, b) }
  return b
}
const drums = new Set<Voice>(['drum', 'taiko', 'shaker', 'wood'])
function sound(r: Rig, v: Voice, m: number, t: number, len: number, g: number, to: AudioNode) {
  const a = r.ctx, amp = a.createGain(); amp.connect(to)
  if (!HELD.has(v)) {
    const s = a.createBufferSource(), base = drums.has(v) ? m : root(m)
    s.buffer = struck(r, v as Struck, base); s.playbackRate.value = 2 ** ((m - base) / 12); amp.gain.value = g
    s.connect(amp); s.start(t); return
  }
  const f = hz(m), end = t + len
  const tail = v === 'strings' ? 1.6 : 0.4, osc = (type: OscillatorType, mul: number, cents: number, vol: number, into: AudioNode) => { const o = a.createOscillator(), k = a.createGain(); o.type = type; o.frequency.value = f * mul; o.detune.value = cents; k.gain.value = vol; o.connect(k).connect(into); o.start(t); o.stop(end + tail); return o }
  const low = (hzs: number, q = 0.6) => { const b = a.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = hzs; b.Q.value = q; b.connect(amp); return b }
  const shape = (rise: number, fall: number) => { const hold = Math.max(t + rise, end - fall * 0.3); amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(g, t + rise); amp.gain.setValueAtTime(g, hold); amp.gain.setTargetAtTime(0, hold, fall / 3) }
  if (v === 'flute') {
    shape(0.07, 0.24)
    const wob = a.createOscillator(), deep = a.createGain(); wob.frequency.value = 5.1; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(11, t + Math.min(0.7, len)); wob.connect(deep); wob.start(t); wob.stop(end + tail)
    for (const [type, mul, vol] of [['sine', 1, 0.8], ['triangle', 1, 0.22], ['sine', 2, 0.13], ['sine', 3, 0.05]] as const) deep.connect(osc(type, mul, 0, vol, amp).detune)
    const air = a.createBufferSource(), band = a.createBiquadFilter(), k = a.createGain(); air.buffer = r.hiss; air.loop = true; band.type = 'bandpass'; band.frequency.value = f * 2; band.Q.value = 1.4; k.gain.setValueAtTime(0.28, t); k.gain.setTargetAtTime(0.06, t + 0.03, 0.05); air.connect(band).connect(k).connect(amp); air.start(t, Math.random()); air.stop(end + 0.4)
  } else if (v === 'strings') { shape(Math.min(1.1, len * 0.4), 1.5); const b = low(700 + f * 1.3); osc('sawtooth', 1, -7, 0.4, b); osc('sawtooth', 1, 6, 0.4, b) }
  else { shape(0.05, 0.3); const b = low(500, 0.8); b.frequency.setValueAtTime(f * 1.2, t); b.frequency.linearRampToValueAtTime(f * 3.6 + 300, t + 0.11); b.frequency.linearRampToValueAtTime(f * 2.5 + 200, t + 0.5); osc('sawtooth', 1, -4, 0.45, b); osc('sawtooth', 1, 4, 0.45, b); osc('triangle', 1, 0, 0.4, b) }
}
function pan(a: Ctx, at: number, ...to: AudioNode[]) { const p = a.createStereoPanner ? a.createStereoPanner() : null; if (p) { p.pan.value = at; to.forEach(n => p.connect(n)); return p } const g = a.createGain(); to.forEach(n => g.connect(n)); return g }

/* ---- music ---- */
interface Ev { at: number; len: number; keys: number[]; layer: number; phrase: number }
const plans = new Map<TuneId, { evs: Ev[]; beats: number; need: [Struck, number][] }>()
function plan(id: TuneId) {
  let p = plans.get(id); if (p) return p
  const T = TUNES[id], need = new Map<string, [Struck, number]>(), evs: Ev[] = []; let beats = 0
  T.layers.forEach((l, layer) => { const q = read(l.n); beats = q.beats
    for (const n of q.notes) { evs.push({ ...n, layer, phrase: Math.floor(n.at / (T.bar * 4)) }); if (!HELD.has(l.v)) for (const k of n.keys) { const b = drums.has(l.v) ? k : root(k); need.set(l.v + b, [l.v as Struck, b]) } } })
  plans.set(id, p = { evs: evs.sort((a, b) => a.at - b.at), beats, need: [...need.values()] })
  return p
}
/** Plays a tune from `t0` in slices. Call the returned function with how far ahead to fill. */
function player(r: Rig, id: TuneId) {
  const T = TUNES[id], P = plan(id), beat = 60 / T.bpm, vol = r.ctx.createGain(), lanes = T.layers.map(l => pan(r.ctx, l.pan ?? 0, vol))
  const trim = r.ctx.createGain(); trim.gain.value = T.vol ?? 1; vol.connect(trim).connect(r.song.dry)
  let i = 0, t0 = -1, quiet = new Set<string>()
  const deal = (first: boolean) => { quiet = new Set(); T.layers.forEach((l, k) => { if (l.odds) for (let q = 0; q <= P.beats / (T.bar * 4); q++) if (!(first && q === 0) && Math.random() > l.odds) quiet.add(k + ':' + q) }) }
  deal(true)
  return { vol, id, fill(until: number, now: number) {
    if (t0 < 0) t0 = now + 0.08
    for (let guard = 0; guard < 9999; guard++) {
      if (i >= P.evs.length) { i = 0; t0 += P.beats * beat + (id === 'field' ? 3 + Math.random() * 6 : 0); deal(false) }
      const e = P.evs[i], t = t0 + e.at * beat
      if (t > until) return
      i++
      if (t < now - 0.05 || quiet.has(e.layer + ':' + e.phrase)) continue
      const l = T.layers[e.layer], g = l.g * (0.86 + Math.random() * 0.14) / Math.sqrt(HELD.has(l.v) ? e.keys.length : 1)
      e.keys.forEach((k, j) => sound(r, l.v, k, Math.max(now, t + (T.loose ?? 0) * (Math.random() * 2 - 1) + j * 0.012), e.len * beat, g, lanes[e.layer]))
    }
  } }
}

/* ---- effects ---- */
let shift = 0, streak = 0, lastGood = 0, stride = 0
interface Kit { r: Rig; t: number; note: (v: Voice, m: number, at?: number, g?: number, len?: number, p?: number) => void; line: (v: Voice, s: string, beat: number, g: number, at?: number, up?: number, p?: number) => void; puff: (o: { at?: number; dur: number; f: number; to?: number; q?: number; g: number; type?: BiquadFilterType; rise?: number; p?: number }) => void; slide: (o: { at?: number; dur: number; f: number; to: number; g: number; type?: OscillatorType; p?: number }) => void }
function kit(r: Rig, t: number): Kit {
  const a = r.ctx, side = (p = 0) => pan(a, p, r.loud.dry, r.loud.wet)
  const note: Kit['note'] = (v, m, at = 0, g = 0.3, len = 0.4, p = 0) => sound(r, v, m, t + at, len, g, side(p))
  return { r, t, note,
    line: (v, s, beat, g, at = 0, up = 0, p = 0) => { const to = side(p); for (const n of read(s).notes) for (const k of n.keys) sound(r, v, k + up, t + at + n.at * beat, n.len * beat, g, to) },
    puff: ({ at = 0, dur, f, to, q = 0.9, g, type = 'bandpass', rise = 0.01, p }) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(), T = t + at; s.buffer = r.hiss; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + dur); k.gain.setValueAtTime(0, T); k.gain.linearRampToValueAtTime(g, T + rise); k.gain.setTargetAtTime(0, T + rise, Math.max(0.01, (dur - rise) / 3.5)); s.connect(b).connect(k).connect(side(p)); s.start(T, Math.random() * 1.5); s.stop(T + dur + 0.15) },
    slide: ({ at = 0, dur, f, to, g, type = 'sine', p }) => { const o = a.createOscillator(), k = a.createGain(), T = t + at; o.type = type; o.frequency.setValueAtTime(f, T); o.frequency.exponentialRampToValueAtTime(to, T + dur); k.gain.setValueAtTime(0, T); k.gain.linearRampToValueAtTime(g, T + 0.008); k.gain.setTargetAtTime(0, T + dur * 0.4, dur * 0.2); o.connect(k).connect(side(p)); o.start(T); o.stop(T + dur + 0.3) } }
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
/** A cat is a buzzy throat behind two moving resonances. */
function mew({ r, t }: Kit, f: number, dur: number, g: number, at = 0) {
  const a = r.ctx, T = t + at, o = a.createOscillator(), out = a.createGain(), vib = a.createOscillator(), vd = a.createGain(); o.type = 'sawtooth'
  o.frequency.setValueAtTime(f * 0.82, T); o.frequency.linearRampToValueAtTime(f * 1.18, T + dur * 0.3); o.frequency.linearRampToValueAtTime(f, T + dur * 0.6); o.frequency.linearRampToValueAtTime(f * 0.7, T + dur)
  vib.frequency.value = 6.5; vd.gain.value = f * 0.012; vib.connect(vd).connect(o.frequency)
  for (const [f0, f1, f2, q, v] of [[420, 1050, 480, 5, 1], [2300, 1750, 950, 8, 0.55], [3300, 3100, 2700, 9, 0.22]]) { const b = a.createBiquadFilter(), k = a.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, T); b.frequency.linearRampToValueAtTime(f1, T + dur * 0.38); b.frequency.linearRampToValueAtTime(f2, T + dur); k.gain.value = v; o.connect(b).connect(k).connect(out) }
  out.gain.setValueAtTime(0, T); out.gain.linearRampToValueAtTime(g, T + dur * 0.22); out.gain.setValueAtTime(g, T + dur * 0.55); out.gain.linearRampToValueAtTime(0, T + dur)
  out.connect(r.loud.dry); out.connect(r.loud.wet); o.start(T); vib.start(T); o.stop(T + dur + 0.05); vib.stop(T + dur + 0.05)
}
const PENTA = [0, 2, 4, 7, 9, 12]
const FX = {
  tap: k => { k.note('wood', 88, 0, 0.2); k.note('box', 93, 0, 0.08) },
  open: k => { k.note('wood', 84, 0, 0.12); k.note('harp', 76, 0, 0.13); k.note('harp', 83, 0.05, 0.12); k.puff({ dur: 0.22, f: 900, to: 2600, g: 0.03 }) },
  close: k => { k.note('wood', 79, 0, 0.12); k.note('harp', 83, 0, 0.1); k.note('harp', 76, 0.05, 0.11) },
  place: k => { k.note('marimba', 57, 0, 0.34); k.note('wood', 72, 0, 0.2); k.note('box', 88, 0.05, 0.08); k.puff({ dur: 0.1, f: 340, g: 0.16, type: 'lowpass' }) },
  jump: k => { k.puff({ dur: 0.2, f: 500, to: 1500, g: 0.15 }); k.slide({ dur: 0.14, f: 300, to: 560, g: 0.08 }) },
  double: k => { k.puff({ dur: 0.28, f: 700, to: 2600, g: 0.1 }); k.note('box', 86, 0, 0.09); k.note('box', 93, 0.05, 0.09) },
  land: k => { k.puff({ dur: 0.12, f: 260, g: 0.5, type: 'lowpass' }); k.puff({ dur: 0.14, f: 2200, g: 0.06 }) },
  step: k => { stride = (stride + 1) % 2; k.puff({ dur: 0.075, f: rnd(1900, 2900) - stride * 400, q: 0.7, g: 0.08, p: stride ? 0.12 : -0.12 }); k.puff({ dur: 0.05, f: 210, g: 0.18, type: 'lowpass' }) },
  sand: k => { stride = (stride + 1) % 2; k.puff({ dur: 0.12, f: rnd(3400, 4600), q: 0.5, g: 0.07, rise: 0.03, p: stride ? 0.12 : -0.12 }) },
  stone: k => { stride = (stride + 1) % 2; k.note('wood', 70 + stride * 3, 0, 0.12); k.puff({ dur: 0.04, f: 1300, g: 0.05 }) },
  dash: k => { k.puff({ dur: 0.42, f: 2800, to: 380, g: 0.22, q: 0.7 }); k.slide({ dur: 0.3, f: 240, to: 80, g: 0.12, type: 'triangle' }) },
  glide: k => k.puff({ dur: 0.7, f: 420, to: 900, g: 0.16, rise: 0.22, q: 0.8 }),
  fish: k => { k.line('bell', 'B5:.5 E6:.5 G#6:.5 B6', 0.13, 0.16); k.line('harp', 'E5:.5 B5:.5 E6', 0.13, 0.16); k.puff({ dur: 0.18, f: 900, to: 3000, g: 0.04, at: 0.02 }) },
  /** Right answers in a row climb a scale. */
  good: k => { const now = Date.now(); streak = now - lastGood < 25000 ? Math.min(5, streak + 1) : 0; lastGood = now; const up = shift + PENTA[streak]; k.line('harp', 'A4:.5 C#5:.5 E5:.5 A5', 0.13, 0.3, 0, up); k.note('bell', 81 + up, 0.2, 0.18); k.note('bell', 88 + up, 0.27, 0.08) },
  /** Soft and low. A miss should sting less than the answer teaches. */
  bad: k => { streak = 0; lastGood = 0; k.note('marimba', 53, 0, 0.2); k.note('marimba', 47, 0.15, 0.2); k.note('drum', 40, 0.15, 0.1); k.line('strings', 'F3+B3', 0.28, 0.04) },
  splash: k => { k.puff({ dur: 0.55, f: 700, to: 2400, g: 0.3, q: 0.5 }); k.puff({ dur: 0.8, f: 3600, to: 1500, g: 0.09, at: 0.08, q: 0.4 }); [0.16, 0.27, 0.41].forEach((at, i) => k.slide({ at, dur: 0.09, f: 380 + i * 170, to: 820 + i * 260, g: 0.09, p: i * 0.3 - 0.3 })) },
  /** A chamber opens: notes that zigzag upward, hang for a moment, then bloom. Written for this game. */
  solve: k => { hush(k.r, k.t, 2.2, 0.16)
    k.line('piano', 'E5:.5 B4:.5 F#5:.5 C#5:.5 A5:.5 E5:.5 B5:.5 G#5:1.5 C#6:.5 E6:4', 0.19, 0.3, 0, shift); k.line('box', 'E6:.5 B5:.5 F#6:.5 C#6:.5 A6:.5 E6:.5 B6:.5 G#6:1.5 C#7:.5 E7:4', 0.19, 0.11, 0.012, shift, 0.25)
    k.line('harp', 'A3+E4+B4+C#5', 0.19, 0.17, 1.045, shift, -0.2); k.line('strings', 'A3+E4+B4+C#5:9', 0.19, 0.045, 0.75, shift); k.line('bell', 'E6:.4 G#6:.4 B6:.4 E7', 0.19, 0.06, 1.14, shift, 0.35); k.puff({ at: 1, dur: 1.3, f: 5200, to: 8200, g: 0.018, rise: 0.25 }) },
  /** A guardian falls and the relic is yours: drum roll, horns, and the whole band home. */
  relic: k => { hush(k.r, k.t, 5.6, 0.03); const b = 0.4
    for (let i = 0; i < 9; i++) k.note('taiko', 43, i * 0.062, 0.1 + i * 0.03)
    k.line('horn', 'D4:.33 G4:.33 A4:.34 B4:1 A4:.5 D5:.5 | C5:1 E5:.5 D5:.5 F#5:1 | G5:4', b, 0.2, 0.56); k.line('horn', '_ G4:1 F#4:.5 A4:.5 | G4:1 C5:.5 B4:.5 D5:1 | B4+D5:4', b, 0.1, 0.56, 0, -0.3)
    k.line('strings', '_ G3+D4:2 | E3+C4:1.5 D3+A3:1.5 | G3+D4+B4:5', b, 0.07, 0.56); k.line('harp', '_:6 G3:.17 B3:.17 D4:.17 G4:.17 B4:.17 D5:.17 G5:.17 B5:.17 D6:.17 G6', b, 0.2, 0.56, 0, 0.3)
    k.line('bell', '_:6 G5+D6:1 B6:.5 G6:.5 D7', b, 0.12, 0.56, 0, -0.2); for (const at of [1, 3, 4, 5, 6]) k.note('taiko', at === 6 ? 38 : 43, 0.56 + at * b, 0.4); k.puff({ at: 2.4, dur: 0.6, f: 4000, to: 7000, g: 0.07, rise: 0.55 }); k.puff({ at: 2.96, dur: 1.8, f: 7000, g: 0.11, q: 0.3 }) },
  /** A pounce that lands on a guardian. */
  hit: k => { k.note('taiko', 45, 0, 0.5); k.puff({ dur: 0.2, f: 1800, to: 500, g: 0.24 }); k.note('bell', 74, 0.02, 0.1); k.slide({ dur: 0.22, f: 420, to: 110, g: 0.12, type: 'triangle' }) },
  lunge: k => { k.puff({ dur: 0.34, f: 300, to: 1500, g: 0.22, rise: 0.2 }); k.slide({ dur: 0.4, f: 130, to: 62, g: 0.2, type: 'sawtooth' }); k.note('taiko', 40, 0.22, 0.45) },
  fall: k => { [0, 0.12, 0.22, 0.3, 0.36].forEach((at, i) => { k.note('taiko', 47 - i * 2, at, 0.3); k.puff({ at, dur: 0.3, f: 1600 - i * 200, to: 300, g: 0.14 }) }); k.slide({ dur: 0.8, f: 520, to: 60, g: 0.12, type: 'triangle' }) },
  /** Something nearby wants to be noticed. */
  near: k => { k.line('flute', 'E5:.5 B5:1', 0.2, 0.05); k.note('bell', 88, 0.1, 0.04) },
  secret: k => { k.line('box', 'G5:.5 C#6:.5 A5:.5 E6:.5 D#6:2', 0.16, 0.18); k.line('strings', 'A3+E4', 1, 0.03) },
  chime: k => { k.line('harp', 'E5:.5 A5:.5 C#6', 0.14, 0.2) },
  meow: k => mew(k, rnd(560, 690), rnd(0.42, 0.58), 0.34),
  mew: k => mew(k, rnd(820, 980), 0.26, 0.2),
} satisfies Record<string, (k: Kit) => void>
export type Sfx = keyof typeof FX
function hush(r: Rig | null, t: number, dur: number, to: number) { if (!r) return; const g = r.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.05); g.setTargetAtTime(1, t + dur, 0.6) }

/* ---- the live engine ---- */
let live: (Rig & { ctx: AudioContext }) | null = null, playing: ReturnType<typeof player> | null = null, clock: ReturnType<typeof setInterval> | undefined, warm: { id: TuneId; at: number } | null = null
const want: { base: TuneId | null; over: TuneId | null } = { base: null, over: null }
const level = (n: number) => (n / 10) ** 2 * 1.6
const quietNow = () => { const s = useGame.getState(); return s.muted || document.hidden }
const KEYS: Partial<Record<TuneId, number>> = { field: 0, english: -2, math: 3, science: -2, writing: -4, duel: -4, fair: -2, fire: -2, moon: 2 }

/** Starts the engine, or wakes it. Browsers allow this only while handling a click, a tap or a key. */
function wake() {
  try {
    if (!live) { const ctx = new AudioContext({ latencyHint: 'interactive' }); live = build(ctx) as Rig & { ctx: AudioContext }; apply() }
    if (live!.ctx.state !== 'running' && !quietNow()) void live!.ctx.resume()
  } catch { /* no sound on this device */ }
}
function apply() {
  if (!live) return
  const s = useGame.getState(), t = live.ctx.currentTime, set = (g: GainNode, v: number) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, 0.03) }
  set(live.out, s.muted ? 0 : 1); set(live.music, level(s.musicVol)); set(live.fx, level(s.soundVol)); set(wets.get(live)!, level(s.soundVol))
  if (quietNow()) setTimeout(() => { if (quietNow() && live?.ctx.state === 'running') void live.ctx.suspend() }, 160)
  else if (live.ctx.state !== 'running') void live.ctx.resume()
  clearInterval(clock); clock = setInterval(tick, 90)
}
function tick() {
  if (!live || live.ctx.state !== 'running') return
  const now = live.ctx.currentTime, id = useGame.getState().musicVol > 0 ? want.over ?? want.base : null
  if (playing && playing.id !== id) { const old = playing.vol; old.gain.setTargetAtTime(0, now, 0.45); setTimeout(() => old.disconnect(), 3500); playing = null }
  if (id && !playing) {
    // Draw the instruments a few at a time, so that a change of tune never drops a frame.
    if (warm?.id !== id) warm = { id, at: 0 }
    const need = plan(id).need, stop = performance.now() + 5
    while (warm.at < need.length && performance.now() < stop) struck(live, ...need[warm.at++])
    if (warm.at < need.length) return
    shift = KEYS[id] ?? 0; playing = player(live, id)
  }
  playing?.fill(now + 0.45, now)
  spare()
}
/** Draws the notes of the two long jingles ahead of time, one per tick. */
let later: [Struck, number][] = [], laterFor = NaN
function spare() {
  if (laterFor !== shift) { laterFor = shift; later = []; const add = (v: Voice, m: number) => { if (!HELD.has(v)) later.push([v as Struck, drums.has(v) ? m : root(m)]) }
    const dry = { r: null as unknown as Rig, t: 0, note: add, line: (v: Voice, s: string, _b: number, _g: number, _a = 0, up = 0) => read(s).notes.forEach(n => n.keys.forEach(k => add(v, k + up))), puff() {}, slide() {} } as Kit
    FX.solve(dry); FX.relic(dry) }
  const next = later.pop(); if (next) struck(live!, ...next)
}

/** The tune for where the player is. `over` is for a moment inside it, such as a duel. */
export function tune(id: TuneId | null, slot: 'base' | 'over' = 'base') { want[slot] = id }

/** Called with every sound, heard or not, so that the picture can answer it. */
export const heard = new Set<(name: Sfx) => void>()
const LONG = new Set<Sfx>(['solve', 'relic']), last = new Map<Sfx, number>()
export function sfx(name: Sfx) {
  heard.forEach(f => f(name))
  const s = useGame.getState(); if (s.muted || !s.soundVol) return
  wake(); if (!live || document.hidden) return
  const now = performance.now(); if (now - (last.get(name) ?? -1e4) < (LONG.has(name) ? 900 : 28)) return
  last.set(name, now)
  // While the engine is still waking, keep only what the player just asked for.
  if (live.ctx.state !== 'running' && (name === 'step' || name === 'sand' || name === 'near')) return
  FX[name](kit(live, live.ctx.currentTime + 0.004))
}

/* ---- the sound of the island ---- */
interface Beds { wind: GainNode; sea: GainNode; fire: GainNode }
let beds: Beds | null = null, bird = 0
function lay(r: Rig): Beds {
  const a = r.ctx, loop = (f: number, type: BiquadFilterType, q: number, sway: number, rate: number, buf = r.hiss) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), d = a.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; lfo.frequency.value = rate; d.gain.value = sway; lfo.connect(d).connect(b.frequency); g.gain.value = 0; s.connect(b).connect(g).connect(r.fx); s.start(); lfo.start(); return g }
  const n = Math.floor(a.sampleRate * 3.7), crack = a.createBuffer(1, n, a.sampleRate), d = crack.getChannelData(0)
  for (let i = 0; i < 46; i++) { const at = Math.floor(Math.random() * n), v = Math.random() ** 2; for (let j = 0; j < 500; j++) d[(at + j) % n] += (Math.random() * 2 - 1) * v * Math.exp(-j / 70) }
  for (let i = 0, lp = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.03; d[i] += lp * 0.5 }
  return { wind: loop(420, 'bandpass', 0.7, 210, 0.09), sea: loop(520, 'lowpass', 0.4, 300, 0.13), fire: loop(1900, 'lowpass', 0.3, 0, 0.1, crack) }
}
/** How near the player is to each thing, from 0 to 1. Null leaves the island. */
export function island(near: { wind: number; sea: number; fire: number } | null) {
  if (!live || live.ctx.state !== 'running') return
  if (!beds) { if (!near) return; beds = lay(live) }
  const t = live.ctx.currentTime, n = near ?? { wind: 0, sea: 0, fire: 0 }
  beds.wind.gain.setTargetAtTime(n.wind * 0.05, t, 0.6); beds.sea.gain.setTargetAtTime(n.sea * 0.13, t, 0.5); beds.fire.gain.setTargetAtTime(n.fire * 0.4, t, 0.3)
  if (near && t > bird && useGame.getState().soundVol) { if (bird) chirp(kit(live, t + 0.05)); bird = t + rnd(5, 14) }
}
function chirp(k: Kit) { const f = rnd(2300, 3600), p = rnd(-0.8, 0.8), n = 2 + Math.floor(Math.random() * 4), up = Math.random() > 0.5; for (let i = 0; i < n; i++) k.slide({ at: i * rnd(0.11, 0.15), dur: 0.08, f: f * (up ? 1 : 1.25), to: f * (up ? 1.3 : 0.95), g: 0.016, p }) }

if (typeof document !== 'undefined') {
  if (import.meta.env?.DEV) Object.assign(window, { sound: { rig: () => live, now: () => playing?.id } }) // for poking at in the console
  useGame.subscribe((s, o) => { if (s.muted !== o.muted || s.soundVol !== o.soundVol || s.musicVol !== o.musicVol) { if (o.muted && !s.muted) wake(); apply() } })
  document.addEventListener('visibilitychange', apply)
  // iPhones stop the engine for a call or a timer, so every touch also checks that it is still awake.
  for (const e of ['pointerup', 'touchend', 'keydown', 'click'] as const) addEventListener(e, wake, { capture: true, passive: true })
}

/** Renders a tune or an effect without a speaker, for checking levels and for listening to on its own. */
export async function render(what: { tune: TuneId } | { fx: Sfx }, secs: number, vol = 7) {
  const ctx = new OfflineAudioContext(2, 44100 * secs, 44100), r = build(ctx)
  for (const g of [r.music, r.fx, wets.get(r)!]) g.gain.value = level(vol)
  if ('tune' in what) player(r, what.tune).fill(secs, 0.001); else FX[what.fx](kit(r, 0.05))
  return ctx.startRendering()
}
export const EFFECTS = Object.keys(FX) as Sfx[]
