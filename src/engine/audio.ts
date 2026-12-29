import { useGame } from '../store'

// Every sound is synthesised, so there are no audio files to load or license.
let ctx: AudioContext | null = null
function ac() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch { return null }
}

function tone(f: number, at = 0, dur = 0.3, type: OscillatorType = 'triangle', vol = 0.12, to?: number) {
  const a = ac()
  if (!a) return
  const t = a.currentTime + at
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + dur + 0.05)
}

const run = (notes: number[], gap: number, dur: number, type?: OscillatorType, vol?: number) =>
  notes.forEach((n, i) => tone(n, i * gap, dur, type, vol))

const SFX = {
  tap: () => tone(520, 0, 0.09, 'triangle', 0.07),
  place: () => { tone(180, 0, 0.14, 'square', 0.04); tone(360, 0.03, 0.12, 'triangle', 0.08) },
  jump: () => tone(320, 0, 0.18, 'triangle', 0.08, 620),
  dash: () => tone(700, 0, 0.22, 'sawtooth', 0.03, 160),
  fish: () => run([880, 1175, 1568], 0.06, 0.25, 'sine', 0.09),
  good: () => run([523, 659, 784], 0.08, 0.35, 'triangle', 0.1),
  bad: () => { tone(220, 0, 0.3, 'sawtooth', 0.04, 130); tone(165, 0.08, 0.35, 'triangle', 0.08, 110) },
  splash: () => { tone(420, 0, 0.35, 'sine', 0.1, 90); tone(900, 0.05, 0.2, 'sine', 0.04, 300) },
  solve: () => run([392, 494, 587, 740, 784, 988], 0.09, 0.5, 'triangle', 0.11),
  relic: () => run([523, 659, 784, 1047, 988, 1047, 1319], 0.15, 0.8, 'triangle', 0.12),
  meow: () => { tone(620, 0, 0.16, 'sawtooth', 0.03, 940); tone(940, 0.15, 0.3, 'sawtooth', 0.03, 480) },
}
export function sfx(name: keyof typeof SFX) { if (useGame.getState().sound) SFX[name]() }

// A slow generative harp in D pentatonic.
let timer: ReturnType<typeof setInterval> | undefined
const SCALE = [146.8, 220, 293.7, 329.6, 370, 440, 493.9, 587.3, 659.3]
export function music(on: boolean) {
  clearInterval(timer)
  timer = undefined
  if (!on) return
  let i = 0, n = 4
  timer = setInterval(() => {
    if (document.hidden) return
    if (i % 8 === 0) tone([73.4, 98, 110, 82.4][(i / 8) % 4], 0, 3.4, 'sine', 0.05)
    if (Math.random() < 0.72) {
      n = Math.max(0, Math.min(SCALE.length - 1, n + Math.floor(Math.random() * 5) - 2))
      tone(SCALE[n], 0, 1.6, 'triangle', 0.022)
    }
    i++
  }, 460)
}
