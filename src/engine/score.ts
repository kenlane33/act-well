import type { Struck } from './voices'

/**
 * Every tune in the game, written out by hand. A note is a name and a length in beats: `F#5:.5`.
 * `+` stacks notes, `_` is a rest, `|` ends a bar. A length of 1 can be left out.
 */
export type Voice = Struck | 'flute' | 'strings' | 'horn'
export interface Layer { v: Voice; g: number; pan?: number; n: string; /** How likely each four-bar phrase is to be played, so that no two rounds are quite the same. */ odds?: number }
export interface Tune { bpm: number; bar: number; layers: Layer[]; /** Evens the tunes out against one another. */ vol?: number; /** How far the timing may drift, in seconds. */ loose?: number }
export type TuneId = 'field' | 'english' | 'math' | 'reading' | 'science' | 'writing' | 'duel' | 'fair' | 'fire' | 'moon'

export interface Note { at: number; len: number; keys: number[] }
const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export function key(name: string) { const m = /^([A-G])([#b]?)(\d)$/.exec(name); if (!m) throw new Error('Bad note ' + name); return STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) }
/** Returns the notes and the length of every bar. */
export function read(src: string) {
  const notes: Note[] = [], bars: number[] = []; let at = 0
  for (const bar of src.trim().replace(/\|\s*$/, '').split('|')) {
    let sum = 0
    for (const word of bar.trim().split(/\s+/)) { const [n, l] = word.split(':'), len = l === undefined ? 1 : +l; if (n !== '_') notes.push({ at: at + sum, len, keys: n.split('+').map(key) }); sum += len }
    bars.push(sum); at += sum
  }
  return { notes, bars, beats: at }
}
const x = (n: number, s: string) => Array.from({ length: n }, () => s).join(' | ')

export const TUNES: Record<TuneId, Tune> = {
  // The island. Mostly air: a few piano notes, then room for the wind.
  field: { vol: 0.9, bpm: 74, bar: 4, loose: 0.02, layers: [
    { v: 'piano', g: 0.34, pan: -0.1, n: `_ A4:.5 D5:.5 E5:2 | _:2 F#5:.5 E5:.5 A4 | _:4 | _ B4:.5 D5:.5 A5:2 |
      _:1.5 G#5:.5 F#5 E5 | D5:3 _ | _:4 | _:2 E5:.25 F#5:.25 A5:.5 E6 |
      _ F#5:.5 A5:.5 B5:2 | _ A5:.5 F#5:.5 E5:2 | _:2 D5:.5 E5:.5 B4 | A4:3 _ |
      _ G4:.5 B4:.5 D5 F#5 | E5:2 C#5 A4 | D5:4 | _:4 |
      _:4 | _:3 A5:.5 E5:.5 | F#5:2 _:2 | _:4 | _ B4:.5 E5:.5 G#5:2 | F#5:2 E5:2 | D5:4 | _:4` },
    { v: 'piano', g: 0.2, pan: -0.25, n: `D3+A3:4 | _:4 | _:2 E3+B3:2 | _:4 | E3+B3:4 | _:4 | D3+A3:4 | _:4 |
      G2+D3:4 | _:4 | E3+B3:4 | D3+A3:4 | G2+D3:4 | A2+E3:4 | D3+A3:4 | _:4 |
      _:4 | _:4 | D3+A3:4 | _:4 | E3+B3:4 | G2+D3:4 | D3+A3:4 | _:4` },
    { v: 'strings', g: 0.1, pan: 0.15, odds: 0.75, n: `D3+A3+E4:8 | E3+B3+F#4:8 | E3+B3+G#4:8 | D3+A3+F#4:8 | G3+D4+B4:8 | E3+B3+E4:4 | D3+A3+E4:4 | G3+D4+F#4:4 | A3+E4+C#4:4 | D3+A3+F#4:8 | D3+A3+E4:8 | D3+A3+F#4:8 | E3+B3+G#4:4 | G3+D4+B4:4 | D3+A3+E4:8` },
    { v: 'flute', g: 0.1, pan: 0.3, odds: 0.5, n: `_:4 | _:4 | _ E5 F#5 A5 | B5:3 A5:.5 F#5:.5 | E5:4 | _:4 | _:4 | _:4 | _:4 | _:4 | _:4 | _:2 A4 D5 | B4:4 | _:4 | _:2 A5:.5 F#5:.5 E5 | D5:4 | A4 D5 E5 A5 | G#5:3 F#5 | E5:4 | _:4 | _:4 | _:4 | _:2 E5 A5 | F#5:4` },
    { v: 'harp', g: 0.16, pan: 0.4, odds: 0.55, n: `_:4 | _:4 | D4:.5 A4:.5 E5:.5 F#5:.5 A5:2 | _:4 | _:4 | _:2 D4:.5 F#4:.5 A4:.5 E5:.5 | F#5:4 | _:4 | G3:.5 D4:.5 B4:.5 F#5:.5 _:2 | _:4 | _:4 | _:4 | _:4 | _:4 | D4:.5 A4:.5 E5:.5 F#5:.5 A5:.5 E6:1.5 | _:4 | _:4 | _:4 | _:4 | D5:.5 E5:.5 A5:.5 B5:.5 E6:2 | _:4 | G3:.5 D4:.5 B4:.5 F#5:.5 A5:2 | _:4 | _:4` },
  ] },
  // English: a harp waltz in the grass.
  english: { vol: 1.4, bpm: 96, bar: 3, loose: 0.012, layers: [
    { v: 'harp', g: 0.26, pan: -0.2, n: `G3 D4 B4 | G3 D4 A4 | E3 B3 G4 | E3 B3 F#4 | C3 G3 E4 | C3 G3 D4 | D3 A3 F#4 | D3 A3 C5 | G3 D4 B4 | F#3 D4 A4 | E3 B3 G4 | B2 F#3 D4 | C3 G3 E4 | A2 E3 C4 | D3 A3 F#4 | G3 D4 B4` },
    { v: 'flute', g: 0.12, pan: 0.2, odds: 0.75, n: `_:3 | _ B4 D5 | G5:2 F#5:.5 E5:.5 | D5:3 | _ C5 E5 | G5 E5 D5 | A4:3 | _:3 | _ D5 G5 | A5:2 F#5 | G5 E5 B4 | D5:3 | E5 G5 E5 | C5:2 E5 | D5 A4 F#4 | G4:3` },
    { v: 'strings', g: 0.07, pan: 0.1, odds: 0.8, n: `G3+D4+B4:6 | E3+B3+G4:6 | C3+G3+E4:6 | D3+A3+F#4:6 | G3+D4:3 | F#3+D4:3 | E3+B3+G4:3 | B3+F#4:3 | C3+G3+E4:3 | A3+E4:3 | D3+A3+F#4:3 | G3+D4+B4:3` },
    { v: 'box', g: 0.1, pan: 0.45, odds: 0.4, n: `${x(3, '_:3')} | D6:.5 B5:.5 G5 _ | ${x(3, '_:3')} | F#5:.5 A5:.5 C6 _ | ${x(3, '_:3')} | F#5:.5 B5:.5 D6 _ | ${x(3, '_:3')} | G5:.5 B5:.5 D6 _` },
  ] },
  // Math: clockwork marimba that slips against itself.
  math: { bpm: 104, bar: 4, layers: [
    { v: 'marimba', g: 0.24, pan: -0.25, n: `${x(4, 'A3:.5 E4:.5 G4:.5 E4:.5 B4:.5 E4:.5 G4:.5 E4:.5')} | ${x(2, 'F#3:.5 D4:.5 A4:.5 D4:.5 E4:.5 D4:.5 A4:.5 D4:.5')} | ${x(2, 'G3:.5 D4:.5 B4:.5 D4:.5 F#4:.5 D4:.5 B4:.5 D4:.5')}` },
    { v: 'bell', g: 0.12, pan: 0.3, odds: 0.75, n: `_:2 E5:1.5 G5:.5 | A5:3 _ | _:4 | B5 A5 E5:2 | _:2 F#5:1.5 A5:.5 | D6:3 _ | B5 G5 D5:2 | _:4` },
    { v: 'strings', g: 0.06, n: `A2+E3+C4:8 | A2+E3+B3:8 | D3+A3+F#4:8 | G2+D3+B3:8` },
    { v: 'shaker', g: 0.07, pan: 0.2, odds: 0.7, n: x(8, '_:.5 C5:.5 _:.5 C5:.5 _:.5 C5:.5 C5:.5 C5:.5') },
    { v: 'drum', g: 0.16, odds: 0.7, n: x(4, 'A2 _:1.5 A2:.5 _ | A2 _:3') },
  ] },
  // Reading: a music box in a quiet library.
  reading: { bpm: 84, bar: 3, loose: 0.015, layers: [
    { v: 'box', g: 0.2, pan: 0.15, n: `F#5 C#6 A5 | G#5:2 E5 | F#5 A5 C#6 | B5:3 | D6 C#6 A5 | E5:2 F#5 | G#5 B5 G#5 | F#5:3 | _:3 | A5 B5 C#6 | E6:2 C#6 | B5:3 | A5 F#5 D5 | E5:2 G#5 | F#5:3 | _:3` },
    { v: 'piano', g: 0.17, pan: -0.2, n: `F#3+C#4:3 | E3+B3:3 | D3+A3:3 | E3+G#3:3 | D3+F#4:3 | A2+E3:3 | C#3+G#3:3 | F#3+C#4:3 | F#3+A3:3 | D3+A3:3 | A2+E4:3 | E3+B3:3 | D3+A3:3 | C#3+G#3:3 | F#3+C#4:3 | _:3` },
    { v: 'strings', g: 0.06, odds: 0.7, n: `F#3+C#4+A4:6 | D3+A3+F#4:6 | D3+A3:6 | F#3+C#4+G#4:6 | F#3+A3+C#4:6 | A3+E4:6 | D3+A3+F#4:6 | F#3+C#4+A4:6` },
    { v: 'flute', g: 0.07, pan: -0.35, odds: 0.4, n: `${x(8, '_:3')} | C#5:3 | D5:3 | E5:2 A5 | G#5:3 | F#5:3 | E5:2 C#5 | F#5:3 | _:3` },
  ] },
  // Science: signals from somewhere under the sea.
  science: { vol: 1.9, bpm: 88, bar: 4, layers: [
    { v: 'bell', g: 0.15, pan: 0.25, n: `C5:.75 G5:.75 F#5:.5 _:2 | _:4 | D5:.75 A5:.75 G5:.5 E5:2 | _:4 | B4:.75 F#5:.75 E5:.5 _:2 | _:2 G5:.5 B5:.5 D6 | C6:2 G5:2 | _:4` },
    { v: 'marimba', g: 0.14, pan: -0.3, n: `${x(2, 'C3 _:.5 G3:.5 _ D4')} | ${x(2, 'D3 _:.5 A3:.5 _ E4')} | ${x(2, 'E3 _:.5 B3:.5 _ F#4')} | ${x(2, 'C3 _:.5 G3:.5 _ E4')}` },
    { v: 'strings', g: 0.09, n: `C3+G3+E4+B4:8 | D3+A3+F#4:8 | E3+B3+G4:8 | C3+G3+D4:8` },
    { v: 'harp', g: 0.12, pan: 0.1, odds: 0.5, n: `_:4 | C5:.25 D5:.25 E5:.25 G5:.25 B5:.25 D6:.25 E6:2.5 | _:4 | _:4 | _:4 | _:4 | _:4 | G5:.25 E5:.25 D5:.25 B4:.25 G4:.25 E4:.25 C4:2.5` },
  ] },
  // Writing: a guitar by the forge.
  writing: { vol: 1.6, bpm: 90, bar: 4, loose: 0.01, layers: [
    { v: 'guitar', g: 0.24, pan: -0.15, n: `D3:.5 A3:.5 D4:.5 F4:.5 E4:.5 D4:.5 A3 | D3:.5 A3:.5 D4:.5 F4:.5 G4:.5 F4:.5 D4 | Bb2:.5 F3:.5 Bb3:.5 D4:.5 F4:.5 D4:.5 Bb3 | C3:.5 G3:.5 C4:.5 E4:.5 G4:.5 E4:.5 C4 |
      D3:.5 A3:.5 D4:.5 F4:.5 A4:.5 F4:.5 D4 | G2:.5 D3:.5 G3:.5 Bb3:.5 D4:.5 Bb3:.5 G3 | A2:.5 E3:.5 A3:.5 C#4:.5 E4:.5 C#4:.5 A3 | D3:.5 A3:.5 D4:.5 A3:.5 F4:2` },
    { v: 'horn', g: 0.09, pan: 0.25, odds: 0.65, n: `_:4 | _:2 A4 C5 | D5:3 C5:.5 Bb4:.5 | G4:4 | _:2 A4 D5 | Bb4:2 G4:2 | E4 G4 A4:2 | D4:4` },
    { v: 'taiko', g: 0.16, n: x(4, 'D2 _:2 D2:.5 D2:.5 | D2 _:3') },
    { v: 'strings', g: 0.06, n: `D3+A3+F4:8 | Bb2+F3+D4:4 | C3+G3+E4:4 | D3+A3+F4:4 | G2+D3+Bb3:4 | A2+E3+C#4:4 | D3+A3+F4:4` },
  ] },
  // Guardians: drums, racing strings, and a horn call that climbs.
  duel: { vol: 1.05, bpm: 138, bar: 4, layers: [
    { v: 'stab', g: 0.13, pan: -0.2, n: `${x(2, 'D3:.5 D3:.5 F3:.5 D3:.5 A3:.5 D3:.5 G3:.5 F3:.5')} | ${x(2, 'Bb2:.5 Bb2:.5 D3:.5 Bb2:.5 F3:.5 Bb2:.5 E3:.5 D3:.5')} | ${x(2, 'G2:.5 G2:.5 Bb2:.5 G2:.5 D3:.5 G2:.5 C3:.5 Bb2:.5')} | ${x(2, 'A2:.5 A2:.5 C#3:.5 A2:.5 E3:.5 A2:.5 G3:.5 E3:.5')} |
      ${x(2, 'D3:.5 D3:.5 F3:.5 D3:.5 A3:.5 D3:.5 G3:.5 F3:.5')} | ${x(2, 'C3:.5 C3:.5 E3:.5 C3:.5 G3:.5 C3:.5 F3:.5 E3:.5')} | Bb2:.5 Bb2:.5 D3:.5 F3:.5 Bb3:.5 F3:.5 D3:.5 Bb2:.5 | G2:.5 G2:.5 Bb2:.5 D3:.5 G3:.5 D3:.5 Bb2:.5 G2:.5 | A2:.5 C#3:.5 E3:.5 G3:.5 A3:.5 G3:.5 E3:.5 C#3:.5 | A2:.5 C#3:.5 E3:.5 A3:.5 C#4:.5 E4:.5 G4:.5 A4:.5` },
    { v: 'horn', g: 0.15, pan: 0.15, n: `D4:1.5 A4:.5 D5:2 | C5:.5 Bb4:.5 A4:3 | F4:1.5 Bb4:.5 D5:2 | E5:.5 D5:.5 C5:3 | Bb4:1.5 G4:.5 D5:2 | Eb5:.5 D5:.5 Bb4:3 | A4 C#5 E5 G5 | F5 E5 C#5:2 | _:4 | _:2 D5:.5 E5:.5 F5 | E5:1.5 C5:.5 G4:2 | _:2 E5:.5 F5:.5 G5 | F5:2 D5:2 | Bb4 D5 G5:2 | E5:4 | A5:3 _` },
    { v: 'taiko', g: 0.34, n: `${x(7, 'D2 _:.5 D2:.5 D2 _')} | D2:.5 D2:.5 D2:.5 D2:.5 D2:.5 D2:.5 D2:.5 D2:.5 | ${x(7, 'D2 _:.5 D2:.5 _ D2')} | D2 D2 D2:.5 D2:.5 D2:.5 D2:.5` },
    { v: 'drum', g: 0.16, pan: 0.3, n: x(16, '_:.5 A3:.25 A3:.25 _:.5 A3:.5 _:.5 A3:.5 _:.5 A3:.5') },
    { v: 'shaker', g: 0.08, pan: -0.3, n: x(16, 'C5:.5 C5:.5 C5:.5 C5:.5 C5:.5 C5:.5 C5:.5 C5:.5') },
    { v: 'bell', g: 0.07, pan: 0.35, odds: 0.6, n: `${x(3, '_:4')} | _:2 G5:.25 E5:.25 C5:.25 E5:.25 G5 | ${x(3, '_:4')} | A5:.5 E5:.5 C#5:.5 E5:.5 A5:2 | D6:.5 A5:.5 F5:.5 D5:.5 _:2 | _:4 | C6:.5 G5:.5 E5:.5 C5:.5 _:2 | _:4 | ${x(4, '_:4')}` },
  ] },
  // The lantern festival: a jig in twelve quick steps.
  fair: { bpm: 176, bar: 6, layers: [
    { v: 'flute', g: 0.14, pan: 0.15, n: `G5 F5 D5 G5:2 A5 | B5 A5 G5 D5:3 | C5 E5 G5 C6:2 B5 | A5 G5 E5 F5:3 | G5 F5 D5 G5:2 A5 | B5 C6 B5 A5:2 G5 | F5 A5 F5 C5 D5 F5 | G5:3 _:3 |
      D6:2 B5 G5:2 B5 | C6 B5 A5 G5:3 | F5:2 A5 C6:2 A5 | B5 G5 D5 _:3 | E5 G5 C6 B5 A5 G5 | A5 B5 G5 D5:3 | F5 G5 A5 C6 A5 F5 | G5:4 _:2`, odds: 0.85 },
    { v: 'guitar', g: 0.17, pan: -0.25, n: `${x(2, 'G3 D4+G4:2 D3 D4+B4:2')} | C3 E4+G4:2 G3 E4+C4:2 | F3 C4+A4:2 C3 C4+F4:2 | ${x(2, 'G3 D4+G4:2 D3 D4+B4:2')} | F3 C4+A4:2 C3 C4+F4:2 | ${x(3, 'G3 D4+G4:2 D3 D4+B4:2')} | ${x(2, 'F3 C4+A4:2 G3 D4+B4:2')} | C3 E4+G4:2 G3 E4+C4:2 | G3 D4+G4:2 D3 D4+B4:2 | F3 C4+A4:2 C3 C4+F4:2 | G3 D4+G4:2 G3:3` },
    { v: 'marimba', g: 0.13, pan: 0.35, odds: 0.75, n: `${x(2, 'B4 D5 G4 B4 D5 G4')} | C5 E5 G4 C5 E5 G4 | A4 C5 F4 A4 C5 F4 | ${x(2, 'B4 D5 G4 B4 D5 G4')} | A4 C5 F4 A4 C5 F4 | B4 D5 G4 G5:3 | ${x(2, 'B4 D5 G4 B4 D5 G4')} | A4 C5 F4 A4 C5 F4 | B4 D5 G4 B4 D5 G4 | C5 E5 G4 C5 E5 G4 | B4 D5 G4 B4 D5 G4 | A4 C5 F4 A4 C5 F4 | B4 D5 G4 G5:3` },
    { v: 'drum', g: 0.2, n: x(16, 'G2:2 D3 G2 D3 D3') },
    { v: 'shaker', g: 0.09, pan: 0.2, n: x(16, 'C5 _ C5 C5 _ C5') },
  ] },
  // The campfire: something to hum while the questions come back.
  fire: { vol: 1.9, bpm: 72, bar: 4, loose: 0.02, layers: [
    { v: 'guitar', g: 0.26, pan: -0.1, n: `G3:.5 D4:.5 G4:.5 B4:.5 A4 G4 | E3:.5 B3:.5 G4:.5 B4:.5 D5 B4 | C3:.5 G3:.5 E4:.5 G4:.5 B4 G4 | D3:.5 A3:.5 F#4:.5 A4:.5 C5 A4 | G3:.5 D4:.5 G4:.5 B4:.5 D5 G5 | B2:.5 F#3:.5 D4:.5 F#4:.5 A4 F#4 | C3:.5 G3:.5 E4:.5 G4:.5 D4:.5 A4:.5 F#4 | G3:.5 D4:.5 B4:.5 D4:.5 G4:2` },
    { v: 'flute', g: 0.08, pan: 0.3, odds: 0.5, n: `_:4 | _:2 G4 A4 | B4:3 A4 | F#4:4 | _:2 B4 D5 | F#5:2 D5:2 | E5 C5 A4:2 | G4:4` },
    { v: 'strings', g: 0.06, n: `G3+D4+B4:4 | E3+B3+G4:4 | C3+G3+E4:4 | D3+A3+F#4:4 | G3+D4+B4:4 | B2+F#3+D4:4 | C3+G3+E4:4 | G3+D4+B4:4` },
  ] },
  // The Moon Gate: bells over a slow drum.
  moon: { vol: 1.2, bpm: 112, bar: 4, layers: [
    { v: 'bell', g: 0.15, pan: 0.2, n: `B4:.5 F#5:.5 A5:.5 F#5:.5 E5 F#5 | _:4 | B4:.5 F#5:.5 B5:.5 A5:.5 F#5:2 | _:4 | G4:.5 D5:.5 F#5:.5 D5:.5 A5 F#5 | _:4 | E5:.5 F#5:.5 A5:.5 C#6:.5 B5:2 | _:4` },
    { v: 'stab', g: 0.09, pan: -0.2, n: `${x(4, 'B2:.5 B2:.5 F#3:.5 B2:.5 D3:.5 B2:.5 F#3:.5 B2:.5')} | ${x(2, 'G2:.5 G2:.5 D3:.5 G2:.5 B2:.5 G2:.5 D3:.5 G2:.5')} | ${x(2, 'E2:.5 E2:.5 B2:.5 E2:.5 G2:.5 E2:.5 B2:.5 E2:.5')}` },
    { v: 'strings', g: 0.09, n: `B2+F#3+D4:8 | B2+F#3+A3:8 | G2+D3+B3:8 | E3+B3+F#4:8` },
    { v: 'taiko', g: 0.24, n: x(4, 'B1 _:2 B1:.5 B1:.5 | B1 _ B1 _') },
    { v: 'horn', g: 0.09, pan: 0.1, odds: 0.55, n: `_:4 | F#4:2 A4:2 | B4:4 | _:4 | _:2 D5:2 | B4:2 A4:2 | F#4:4 | _:4` },
  ] },
}
