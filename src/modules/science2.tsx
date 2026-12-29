import { useState, type ReactNode } from 'react'
import { Hero } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Flame } from '../engine/nature'
import { Bob, M, Move, Sign, type V3 } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: read one graph to be able to read the next ---------- */
function Plot({ title, x, y, xs, ys, f, to, dots = [], label }: { title: string; x: string; y: string; xs: number[]; ys: number[]; f: (n: number) => number; to: [number, number]; dots?: [number, number][]; label: string }) {
  const W = 380, H = 216, l = 46, b = 44, X = (v: number) => l + (v - xs[0]) / (xs.at(-1)! - xs[0]) * (W - l - 14), Y = (v: number) => H - b - v / ys.at(-1)! * (H - b - 12)
  const line = Array.from({ length: 50 }, (_, i) => { const v = to[0] + (to[1] - to[0]) * i / 49; return `${X(v).toFixed(1)},${Y(f(v)).toFixed(1)}` }).join(' ')
  return (
    <figure className="plot"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {xs.map(v => <g key={v}><line x1={X(v)} x2={X(v)} y1={12} y2={H - b} /><text x={X(v)} y={H - b + 17} textAnchor="middle">{v}</text></g>)}
      {ys.map(v => <g key={v}><line x1={l} x2={W - 14} y1={Y(v)} y2={Y(v)} /><text x={l - 7} y={Y(v) + 5} textAnchor="end">{v}</text></g>)}
      <polyline points={line} />{dots.map(([p, q], i) => <circle key={i} cx={X(p)} cy={Y(q)} r="6" />)}
      <text x={(l + W) / 2} y={H - 6} textAnchor="middle">{x}</text><text transform={`translate(13 ${(H - b) / 2 + 6}) rotate(-90)`} textAnchor="middle">{y}</text></svg><figcaption>{title}</figcaption></figure>
  )
}
const press = (d: number) => 1 + d / 10, size = (p: number) => 12 / p
const DIVES = [
  { want: 6, p: 2, d: 10, why: 'Size 6 needs pressure 2, and pressure 2 is found at 10 meters. Pressure is the link between the two graphs.' },
  { want: 3, p: 4, d: 30, why: 'Size 3 needs pressure 4, which is 30 meters down. Half the size took twice the pressure.' },
  { want: 2, p: 6, d: 50, why: 'Figure 1 stops at 40 meters, but the line climbs by 1 every 10 meters. Carry it on to 50.' },
]
function Dive({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [p, setP] = useState(1), [d, setD] = useState(0), [deep, setDeep] = useState(0), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const D = DIVES[i], done = won > i, y = 5 - deep * 0.075, r = 0.16 * Math.cbrt(size(press(deep))) * 1.25
  const go = () => {
    setDeep(d); sfx('splash')
    if (d === D.d) { setTimeout(() => sfx('good'), 600); setWon(i + 1); setNote({ t: D.why, k: 'good' }); if (i === 2 && !solved) setTimeout(solve, 900) }
    else { sfx('bad'); setNote({ t: p !== D.p ? `At ${d} meters the bubbles are ${+size(press(d)).toFixed(1)} mL. Start with Figure 2: which pressure gives ${D.want} mL?` : `Your pressure is right. Now find the depth where Figure 1 reaches ${D.p}.`, k: 'bad' }) }
  }
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 12]} look={[0, 2.9, 0]} wide={9.5} burst={won} burstAt={[0, y, 0.6]}>
        <M g="cyl" a={[3.4, 3.4, 5.4, 36]} c="#2f8fd0" op={0.34} p={[0, 2.7, 0]} /><M g="cyl" a={[3.42, 3.42, 0.08, 36]} c="#bff2ff" glow={1.1} op={0.75} p={[0, 5.42, 0]} /><M g="torus" a={[3.45, 0.12, 8, 48]} c={theme.rim} p={[0, 0.1, 0]} r={[Math.PI / 2, 0, 0]} o={0.03} />
        {[0, 10, 20, 30, 40, 50].map(m => <group key={m} position={[2.5, 5 - m * 0.075, 1.6]}><M a={[0.5, 0.05, 0.05]} c="#fff6e4" glow={1.2} p={[-0.6, 0, 0]} /><Sign text={m + ' m'} w={1} h={0.45} max={0.4} /></group>)}
        <Move p={[-0.3, y, 0]} k={2}><M g="cyl" a={[0.05, 0.05, 7, 6]} c="#5a4a68" p={[0, 4.4, 0]} /><M g="ball" a={[1, 22, 16]} c="#ffe9a0" op={0.24} o={0.03} /><M g="torus" a={[1.02, 0.1, 8, 36]} c="#e0a030" r={[Math.PI / 2, 0, 0]} o={0.02} /><M g="cyl" a={[0.4, 0.5, 0.25, 14]} c="#e0a030" p={[0, 0.98, 0]} o={0.03} /><group position={[0, -0.72, 0]} scale={0.62}><Hero /></group></Move>
        {[0, 1, 2, 3, 4].map(k => <Move key={k} p={[-1.9 + (k % 2) * 0.35, y - 0.6 + k * 0.42, 1.2]} s={r / 0.16} k={2}><Bob h={0.1} w={2 + k * 0.3}><M g="ball" a={[0.16, 14, 10]} c="#e6fbff" glow={1.2} op={0.85} /></Bob></Move>)}
      </Scene>
      <p className="claim"><small>Dive {i + 1} of 3</small>Lower the bell until each bubble measures {D.want} mL.</p>
      <Plot title="Figure 1. Pressure at each depth" x="Depth (meters)" y="Pressure" xs={[0, 10, 20, 30, 40]} ys={[0, 1, 2, 3, 4, 5, 6]} f={press} to={[0, 40]} dots={done && D.d <= 40 ? [[D.d, D.p]] : []} label="Pressure is 1 at the surface and rises by 1 every 10 meters, reaching 5 at 40 meters." />
      <Plot title="Figure 2. Bubble size at each pressure" x="Pressure" y="Size (mL)" xs={[1, 2, 3, 4, 5, 6]} ys={[0, 2, 4, 6, 8, 10, 12]} f={size} to={[1, 6]} dots={done ? [[D.p, D.want]] : []} label="Bubble size falls as pressure rises: 12 mL at 1, 6 at 2, 4 at 3, 3 at 4, 2.4 at 5 and 2 at 6." />
      <Dial id="press" label="Pressure you need" value={p} min={1} max={6} disabled={done} onChange={setP} /><Dial id="depth" label="Depth to dive" value={d} min={0} max={60} step={5} show={d + ' m'} disabled={done} onChange={setD} />
      {!done && <button className="btn" onClick={go}>Lower the bell</button>}
      <Say note={note} /><Help k="dive" at={i} off={done} /><Tally have={won} of={3} what="dives done" />
      {done && i < 2 && <button className="btn" onClick={() => { setI(i + 1); setNote(null) }}>Next dive</button>}
    </>
  )
}

/* ---------- Chamber 2: poke a machine until it gives itself away ---------- */
const KINDS = ['Rises as you turn', 'Falls as you turn', 'No relationship', 'Rises, then falls']
const MACHINES: { n: string; f: number[]; a: number; why: string }[] = [
  { n: 'The Lamp Engine', f: [1, 1.6, 2.1, 2.8, 3.3, 4, 4.6, 5.1, 5.8, 6.3, 7], a: 0, why: 'More crank, more light, all the way along. That is a direct relationship.' },
  { n: 'The Frost Kettle', f: [7, 5.4, 4.3, 3.6, 3, 2.6, 2.3, 2, 1.8, 1.6, 1.5], a: 1, why: 'It drops fast and then slowly, but it never stops dropping. That is an inverse relationship.' },
  { n: 'The Tide Horn', f: [2, 2.9, 3.8, 4.8, 5.9, 6.6, 6, 4.7, 3.5, 2.4, 1.5], a: 3, why: 'It climbs to a peak near 5 and comes back down. A few low readings alone would have fooled you.' },
  { n: 'The Stubborn Bell', f: [4.1, 3.7, 4.3, 3.9, 4.2, 3.6, 4, 4.3, 3.8, 4.2, 3.9], a: 2, why: 'Small wobbles around 4, with no direction. Not every pair of things is connected.' },
]
function Wheel({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [x, setX] = useState(1), [got, setGot] = useState<number[]>([]), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const K = MACHINES[i], done = won > i, last = got.at(-1), left = 5 - got.length
  const read = () => { if (got.includes(x)) { setNote({ t: 'You already have that reading. Try a setting far from the others.', k: 'hint' }); return } setGot([...got, x]); setNote(null); sfx('place') }
  const say = (k: number) => {
    const span = Math.max(...got) - Math.min(...got)
    if (k === K.a) {
      if (span < 6) { sfx('bad'); setNote({ t: 'Perhaps, but your readings all come from one part of the crank. Test the far end before you decide.', k: 'bad' }); return }
      sfx('good'); setWon(i + 1); setNote({ t: K.why, k: 'good' }); if (i === MACHINES.length - 1 && !solved) solve()
    } else { sfx('bad'); setNote({ t: K.a === 3 && k === 0 ? 'It does at first. What happens beyond the middle?' : K.a === 3 && k === 1 ? 'It does at the end. What happens before the middle?' : K.a === 2 ? 'Those wobbles go both ways. Is there any overall direction?' : 'Follow your readings from left to right. Do they do that?', k: 'bad' }) }
  }
  const px = (v: number) => -1.2 + v * 0.5
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12.5]} look={[0.2, 2.6, 0]} wide={13.4} burst={won} burstAt={[-3.4, 4.4, 0.4]}>
        <M g="rbox" a={[2.4, 1.6, 1.8, 3, 0.15]} c={['#c8783d', '#5f86b8', '#3f9a86', '#8a6a9a'][i]} p={[-3.6, 0.8, 0]} o={0.05} /><M g="cyl" a={[0.62, 0.62, 3.6, 20]} c="#e6fbff" op={0.28} p={[-3.6, 3.4, 0]} /><M g="torus" a={[0.62, 0.07, 8, 24]} c="#caa04a" p={[-3.6, 5.2, 0]} r={[Math.PI / 2, 0, 0]} />
        <Move p={[-3.6, 1.6, 0]} s={[1, last === undefined ? 0.02 : K.f[last] / 7, 1]} k={3}><M g="cyl" a={[0.5, 0.5, 3.4, 20]} c={theme.accent} glow={1.4} p={[0, 1.7, 0]} /></Move>
        <group position={[-3.6, 0.9, 1]}><Move r={[0, 0, -x * 0.6]} k={8}><M g="torus" a={[0.5, 0.09, 8, 28]} c="#ffd257" o={0.02} />{[0, 1, 2].map(k => <M key={k} a={[1, 0.07, 0.07]} c="#ffd257" r={[0, 0, k * 1.05]} />)}<M g="ball" a={[0.13, 10, 8]} c="#c8553d" p={[0, 0.5, 0.15]} o={0.02} /></Move></group>
        <M g="rbox" a={[6.2, 4.6, 0.2, 2, 0.08]} c="#fdf1dc" p={[1.4, 2.9, -0.8]} o={0.05} />{Array.from({ length: 7 }, (_, k) => <M key={k} a={[5.4, 0.025, 0.02]} c="#d9c3b8" p={[1.4, 1.1 + k * 0.58, -0.68]} />)}
        <M a={[5.5, 0.06, 0.03]} c="#3b2530" p={[1.4, 1.1, -0.66]} /><M a={[0.06, 3.7, 0.03]} c="#3b2530" p={[-1.35, 2.9, -0.66]} />
        {(done ? K.f.map((_, k) => k) : got).map(v => <Move key={i + '-' + v} from={[-3.6, 4, 0]} p={[px(v), 1.1 + K.f[v] * 0.5, -0.6]} k={5}><M g="ball" a={[got.includes(v) ? 0.15 : 0.08, 14, 10]} c={got.includes(v) ? '#d6476a' : '#b39c8c'} /></Move>)}
        <Sign text="crank" w={1.2} h={0.42} max={0.38} c="#3b2530" edge={false} position={[2.6, 0.86, -0.66]} />{[0, 5, 10].map(v => <Sign key={v} text={String(v)} w={0.6} h={0.4} max={0.36} c="#3b2530" edge={false} position={[px(v), 0.86, -0.66]} />)}
        <group position={[-5, 0, 1.8]} rotation={[0, 1.6, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Machine {i + 1} of 4</small>{K.n}</p>
      <p>You may take five readings. Spend them well, then say how the output depends on the crank.</p>
      <Dial id="crank" label="Crank" value={x} min={0} max={10} disabled={done || left === 0} onChange={setX} />
      {!done && <button className="btn" disabled={left === 0} onClick={read}>Take a reading <small>{left} left</small></button>}
      {got.length > 0 && <table><tbody><tr><th>Crank</th>{[...got].sort((a, b) => a - b).map(v => <td key={v}>{v}</td>)}</tr><tr><th>Output</th>{[...got].sort((a, b) => a - b).map(v => <td key={v}>{K.f[v]}</td>)}</tr></tbody></table>}
      {got.length >= 3 && !done && <div className="stack">{KINDS.map((t, k) => <button key={t} className="opt" onClick={() => say(k)}>{t}</button>)}</div>}
      <Say note={note} /><Help k="wheel" at={i} off={done} />{left === 0 && !done && <button className="btn quiet" onClick={() => { setGot([]); setNote(null) }}>Clear the readings and start again</button>}<Tally have={won} of={4} what="machines understood" />
      {done && i < MACHINES.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setGot([]); setX(1); setNote(null) }}>Next machine</button>}
    </>
  )
}

/* ---------- Chamber 3: prove what makes the potion glow ---------- */
const HERBS = [{ n: 'Moss', c: '#6fc443' }, { n: 'Salt', c: '#f4f1ea' }, { n: 'Petal', c: '#ff7fb0' }, { n: 'Quartz', c: '#8fc4ff' }]
const ONES = [[0], [1], [2], [3]], TWOS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
const CAULDRONS = [{ all: ONES, order: [2, 0, 3, 1], tests: 2, q: 'One ingredient makes the potion glow. You have only two tests.' }, { all: TWOS, order: [2, 3, 0, 5], tests: 4, q: 'This recipe glows only when two ingredients are in it together. You have four tests.' }]
const glows = (need: number[], mix: number[]) => need.every(n => mix.includes(n))
function Brew({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [turn, setTurn] = useState(0), [mix, setMix] = useState<number[]>([]), [log, setLog] = useState<{ mix: number[]; lit: boolean }[]>([]), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const C = CAULDRONS[i], secret = C.all[C.order[turn % C.order.length]], done = won > i, left = C.tests - log.length, open = C.all.filter(h => log.every(l => glows(h, l.mix) === l.lit)), now = log.at(-1), lit = done || !!now?.lit
  const name = (h: number[]) => h.map(n => HERBS[n].n).join(' and ')
  const flip = (n: number) => { setMix(m => m.includes(n) ? m.filter(v => v !== n) : [...m, n]); sfx('tap') }
  const brew = () => { const l = glows(secret, mix); setLog([...log, { mix: [...mix].sort(), lit: l }]); sfx(l ? 'good' : 'splash'); setNote({ t: l ? 'It glows. Whatever is responsible is in this mix.' : i ? 'Dark. At least one of the pair was left out.' : 'Dark. Everything in this mix is cleared of suspicion.', k: l ? 'good' : 'hint' }) }
  const name2 = (h: number[]) => {
    if (h.join() === secret.join() && open.length === 1) { sfx('good'); setWon(i + 1); setNote({ t: i ? 'Proved. Leaving out one ingredient at a time shows which ones the glow cannot do without.' : 'Proved with two tests. Testing half the shelf at once cuts the suspects in half each time.', k: 'good' }); if (i === 1 && !solved) solve(); return }
    sfx('bad')
    if (open.length > 1) setNote({ t: `Your tests would look just the same if it were ${name(open.find(o => o.join() !== h.join())!)}. A guess is not a proof.${left ? ' You have tests left.' : ' Take a fresh cauldron and plan the tests first.'}`, k: 'bad' })
    else setNote({ t: 'Your own tests rule that out. Read the notebook again.', k: 'bad' })
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4.6, 11]} look={[0, 2, 0]} wide={10} burst={won + (now?.lit ? log.length : 0)} burstAt={[0, 2.8, 0]}>
        <M g="ball" a={[1.7, 28, 18, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7]} c="#3a3446" p={[0, 1.5, 0]} two o={0.05} /><M g="torus" a={[1.4, 0.16, 10, 40]} c="#4a4358" p={[0, 2.5, 0]} r={[Math.PI / 2, 0, 0]} o={0.04} /><M g="cyl" a={[1.36, 1.36, 0.08, 32]} c={lit ? theme.accent : '#47605c'} glow={lit ? 1.9 : undefined} p={[0, 2.42, 0]} />
        {[0, 1, 2, 3].map(k => <Bob key={k} position={[-0.7 + k * 0.45, 2.6, (k % 2) * 0.6 - 0.2]} h={0.12} w={3 + k}><M g="ball" a={[0.13 + (k % 2) * 0.05, 12, 10]} c={lit ? '#fff3c4' : '#6a8a84'} glow={lit ? 1.6 : undefined} /></Bob>)}{lit && <M g="cone" a={[1.9, 4, 24, 1, 1] as number[]} c={theme.accent} add op={0.2} two p={[0, 4.4, 0]} r={[Math.PI, 0, 0]} />}
        {[0, 1, 2].map(k => <Flame key={k} s={0.6} position={[-0.6 + k * 0.6, 0, 0.95]} />)}
        <M g="rbox" a={[8, 0.3, 1.2, 2, 0.08]} c="#8a5638" p={[0, 0.5, -2.6]} o={0.04} /><M g="rbox" a={[8, 0.9, 1, 2, 0.08]} c="#6b4630" p={[0, 0, -2.6]} />
        {HERBS.map((h, k) => { const on = mix.includes(k), home: V3 = [-3.3 + k * 2.2, 1.1, -2.6], over: V3 = [-1.2 + k * 0.8, 4, 0.2]; return <Move key={h.n} p={on ? over : home} k={5}><M g="cyl" a={[0.36, 0.36, 0.75, 16]} c="#e6fbff" op={0.4} o={0.025} /><M g="cyl" a={[0.29, 0.29, 0.5, 14]} c={h.c} glow={1.05} p={[0, -0.08, 0]} /><M g="cyl" a={[0.2, 0.24, 0.18, 12]} c="#a9744a" p={[0, 0.45, 0]} /><Sign text={h.n} w={1.5} h={0.5} max={0.44} position={[0, 0.85, 0]} /></Move> })}
        <group position={[-3, 0, 1.6]} rotation={[0, 1.7, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Cauldron {i + 1} of 2</small>{C.q}</p>
      <div className="chips" role="group" aria-label="Ingredients"><span className="chips-label">Add to the cauldron, one or several</span>{HERBS.map((h, k) => <button key={h.n} className={'chip' + (mix.includes(k) ? ' on' : '')} aria-pressed={mix.includes(k)} disabled={done || !left} onClick={() => flip(k)}>{h.n}</button>)}</div>
      {!done && <button className="btn" disabled={!mix.length || !left} onClick={brew}>Brew and see <small>{left} {left === 1 ? 'test' : 'tests'} left</small></button>}
      {log.length > 0 && <table><thead><tr><th>Test</th><th>In the mix</th><th>Result</th></tr></thead><tbody>{log.map((l, k) => <tr key={k}><td>{k + 1}</td><td>{name(l.mix)}</td><td>{l.lit ? 'Glows' : 'Dark'}</td></tr>)}</tbody></table>}
      <Say note={note} /><Help k="brew" at={i} off={done} />
      {log.length > 0 && !done && <div className="chips" role="group" aria-label="Name the cause"><span className="chips-label">When you can prove it, name the cause</span>{C.all.map(h => <button key={h.join()} className="chip" onClick={() => name2(h)}>{name(h)}</button>)}</div>}
      {!left && !done && <button className="btn quiet" onClick={() => { setLog([]); setMix([]); setNote(null); setTurn(t => t + 1) }}>Fresh cauldron, new recipe</button>}
      <Tally have={won} of={2} what="recipes proved" />
      {done && i < 1 && <button className="btn" onClick={() => { setI(1); setTurn(0); setLog([]); setMix([]); setNote(null) }}>Next cauldron</button>}
    </>
  )
}

const Syrup = (): ReactNode => (
  <div className="passage"><p>In Experiment 1, students heated a syrup and measured how thick it was at each temperature. In Experiment 2, they dropped the same steel bead into syrups of different thickness and timed how long it took to sink 10 cm.</p>
    <table><caption>Experiment 1</caption><tbody><tr><th>Temperature (°C)</th><td>10</td><td>20</td><td>30</td><td>40</td></tr><tr><th>Thickness (Pa·s)</th><td>8</td><td>5</td><td>3</td><td>2</td></tr></tbody></table>
    <table><caption>Experiment 2</caption><tbody><tr><th>Thickness (Pa·s)</th><td>2</td><td>3</td><td>5</td><td>8</td></tr><tr><th>Sinking time (s)</th><td>4</td><td>6</td><td>10</td><td>16</td></tr></tbody></table></div>
)
export const science2: Module = {
  id: 'science', hall: 'science2', section: 'Science', shrine: 'The Sunken Laboratory', topic: 'linked graphs, patterns and proof',
  guide: { name: 'Wisteria', coat: 'lilac' }, greeting: 'Everything down here is connected to something else. The trick is to find out what, without drowning.',
  boss: { id: 'kraken', name: 'The Data Kraken', taunt: 'Eight arms, eight figures. By the time you read the last one, you will have forgotten the first.' },
  relic: { name: 'Ripple the kitten', gives: 'A blue point kitten who rode the kraken for fun. He will follow you around the island.', how: 'He is not afraid of water, only of baths.', kitten: 'blue' },
  theme: { top: '#0c4a5e', low: '#a8ecd4', ground: '#5aa596', rim: '#2f6a68', accent: '#8dffd6', sun: '#e2fff4', air: 'bubbles' },
  format: 'ACT Science questions often need two figures: one gives you the number that unlocks the other.', pace: 60,
  steps: [
    { id: 'dive', name: 'The Diving Bell', hook: 'Neither graph shows both depth and bubbles. How can you still know?', Play: Dive,
      rule: { title: 'Find the shared label', body: 'When a question names two things that never appear on the same figure, look for the label that appears on both. Read one figure to get that value, then carry it to the other.', example: 'Size → pressure on Figure 2. Pressure → depth on Figure 1.', trap: 'Reading a number off the wrong axis. Say its unit aloud before you carry it across.' } },
    { id: 'wheel', name: 'Mystery Machines', hook: 'Five readings. Can a machine hide its secret from you?', Play: Wheel,
      rule: { title: 'Read the whole range', body: 'Direct: both rise. Inverse: one rises while the other falls. Some data climb and then fall, and some show no relationship at all. Look at both ends and the middle before you name it.', example: 'The ACT asks it this way: “As X increases, Y increases only, decreases only, increases then decreases…”', trap: 'Judging from the first two columns of a table.' } },
    { id: 'brew', name: 'Proof in a Cauldron', hook: 'You are fairly sure it is the petal. How would you convince somebody who is not?', Play: Brew,
      rule: { title: 'Rule out the rivals', body: 'A result supports an idea only if the rival ideas predict something different. Ask what each explanation would expect, then look for the test that separates them.', example: 'To learn whether X is needed, repeat the test with everything except X.', trap: 'Picking an answer because the data fit it, without checking whether the data also fit another one.' } },
  ],
  questions: [
    { id: 'sb1', skill: 'Linking figures', passage: <Syrup />, stem: 'Based on both experiments, how long would the bead take to sink 10 cm in syrup at 30°C?', choices: ['3 s', '6 s', '10 s', '30 s'], answer: 1, why: ['This is the thickness at 30°C, not the time.', '30°C means a thickness of 3, and a thickness of 3 means 6 seconds.', 'This belongs to a thickness of 5, which is 20°C.', 'This is the temperature.'] },
    { id: 'sb2', skill: 'Trends', passage: <Syrup />, stem: 'As the temperature of the syrup increases, the bead’s sinking time:', choices: ['decreases only.', 'increases only.', 'increases, then decreases.', 'does not change.'], answer: 0, why: ['Hotter syrup is thinner, and in thinner syrup the bead sinks faster.', 'In Table 2 time rises with thickness, but thickness falls with heat.', 'Neither table changes direction.', 'It goes from 16 seconds down to 4.'] },
    { id: 'sb3', skill: 'Linking figures', passage: <Syrup />, stem: 'A bead sinks 10 cm in 5 seconds. The syrup’s temperature was most likely:', choices: ['below 10°C.', 'between 10°C and 20°C.', 'between 20°C and 30°C.', 'between 30°C and 40°C.'], answer: 3, why: ['That syrup would take more than 16 seconds.', 'That range gives 10 to 16 seconds.', 'That range gives 6 to 10 seconds.', '5 seconds lies between 4 and 6, so thickness lies between 2 and 3, which is 30 to 40°C.'] },
    { id: 'sb4', skill: 'Experiment design', passage: <Syrup />, stem: 'To find out whether a bead’s mass affects its sinking time, the students should next:', choices: ['use heavier beads in hotter syrup.', 'use the same bead in more temperatures.', 'use beads of different mass in syrup of one thickness.', 'use beads of different mass in syrups of different thickness.'], answer: 2, why: ['Two things change at once, so neither can be blamed.', 'Mass never changes here.', 'Only the mass changes, so any difference comes from it.', 'Again two things change together.'] },
    { id: 'sb5', skill: 'Experiment design', passage: <Syrup />, stem: 'What was the dependent variable in Experiment 2?', choices: ['Thickness of the syrup', 'Type of bead', 'Sinking time', 'Depth of 10 cm'], answer: 2, why: ['The students chose this one, so it is independent.', 'This was kept the same.', 'It is what they measured, and it depended on the thickness.', 'This was kept the same too.'] },
    { id: 'sb6', skill: 'Trends', passage: <Syrup />, stem: 'If a syrup had a thickness of 10 Pa·s, the sinking time would be closest to:', choices: ['12 s', '16 s', '20 s', '40 s'], answer: 2, why: ['A thickness of 8 already takes 16 seconds.', 'This is the time for a thickness of 8.', 'Each time is twice the thickness, so 10 gives about 20.', 'This would need a thickness of about 20.'] },
    { id: 'sb7', skill: 'Weighing claims', passage: <Syrup />, stem: 'A student claims that doubling the temperature cuts the thickness exactly in half. Do the results support this?', choices: ['No. From 10°C to 20°C, thickness fell from 8 to 5.', 'No. Thickness rose as temperature rose.', 'Yes. From 20°C to 40°C, thickness fell from 5 to 2.', 'Yes. Thickness fell at every step.'], answer: 0, why: ['Half of 8 is 4, not 5. One clear miss is enough to sink the claim.', 'Thickness fell. Check the direction again.', 'Half of 5 is 2.5, so this pair misses as well.', 'Falling is not the same as halving.'] },
  ],
}
