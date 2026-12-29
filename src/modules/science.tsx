import { useState } from 'react'
import { Hero, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: a crystal graph you can walk through ---------- */
const TEMPS = [5, 10, 15, 20, 25, 30], FROST = [8, 14, 18, 12, 6, 2], SUNB = [1, 4, 9, 16, 22, 17]
const TASKS = [
  { q: 'At what temperature did sunbells grow tallest?', a: 4, why: 'The tallest gold crystal stands at 25 °C. You found the top, then read straight down to the axis.', no: 'Compare only the gold crystals.' },
  { q: 'At what temperature did frostbells grow to 14 cm?', a: 1, why: 'At 10 °C. This time you began with a height and worked back to a temperature.', no: 'Look for 14 among the blue crystals.' },
  { q: 'At what temperature were the two flowers closest in height?', a: 3, why: 'At 20 °C they were 12 and 16 cm, a gap of 4. Every other gap is larger.', no: 'Subtract one height from the other. You want the smallest gap.' },
]
function Graph({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [p, setP] = useState(0), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const S = 0.2, T = TASKS[i]
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 12.5]} look={[0, 2.4, 0]} wide={14} burst={won} burstAt={[-4.4 + p * 1.75, 4, 0]}>
        {[0, 5, 10, 15, 20].map(v => <group key={v}><M a={[10.8, 0.03, 0.03]} c="#d8fff4" glow={1} op={0.55} p={[0.1, v * S + 0.02, -0.75]} /><Sign text={v + ' cm'} w={1.1} h={0.4} max={0.34} position={[-5.9, v * S + 0.18, -0.7]} /></group>)}
        {TEMPS.map((t, j) => (
          <group key={t} position={[-4.4 + j * 1.75, 0, 0]}>
            {[[FROST[j], '#6fc3ff', -0.36], [SUNB[j], '#ffcf4a', 0.36]].map(([h, c, x]) => (
              <group key={c as string} position={[x as number, 0, 0]}>
                <M g="cyl" a={[0.3, 0.33, 1, 6]} c={c as string} s={[1, (h as number) * S, 1]} p={[0, ((h as number) * S) / 2, 0]} flat glow={j === p ? 1.15 : undefined} />
                <M g="cone" a={[0.3, 0.32, 6]} c={c as string} p={[0, (h as number) * S + 0.16, 0]} flat glow={j === p ? 1.15 : undefined} />
                {j === p && <Sign text={String(h)} w={0.9} h={0.6} max={0.55} font="display" position={[0, (h as number) * S + 0.7, 0.2]} />}
              </group>
            ))}
            <Sign text={t + ' °C'} w={1.4} h={0.5} max={0.42} position={[0, 0.3, 1.15]} rotation={[-0.5, 0, 0]} />
          </group>
        ))}
        <Move p={[-4.4 + p * 1.75, 0, 2.4]} k={5}><group rotation={[0, Math.PI, 0]}><Hero /></group><M g="cone" a={[0.9, 5.4, 20]} c={theme.accent} add op={0.12} p={[0, 2.7, -2.4]} /></Move>
      </Scene>
      <p className="legend"><i style={{ background: '#6fc3ff' }} />Frostbell <i style={{ background: '#ffcf4a' }} />Sunbell <span>height after 30 days</span></p>
      <p className="claim"><small>Reading {i + 1} of 3</small>{T.q}</p>
      <Dial id="temp" label="Walk to" value={TEMPS[p]} min={5} max={30} step={5} show={TEMPS[p] + ' °C'} onChange={v => { setP(TEMPS.indexOf(v)); setNote(null) }} />
      {won === i ? <button className="btn" onClick={() => { if (p === T.a) { sfx('good'); setWon(i + 1); setNote({ t: T.why, k: 'good' }); if (i === 2 && !solved) solve() } else { sfx('bad'); setNote({ t: T.no, k: 'bad' }) } }}>Lock in {TEMPS[p]} °C</button>
        : i < 2 && <button className="btn" onClick={() => { setI(i + 1); setNote(null) }}>Next reading</button>}
      <Say note={note} /><Help k="graph" at={i} off={won > i} /><Tally have={won} of={3} what="readings taken" />
    </>
  )
}

/* ---------- Chamber 2: design a fair test ---------- */
type Pot = { light: number; water: number; soil: number }
const VARS = { light: ['Shade', 'Sun'], water: ['1 cup', '3 cups'], soil: ['Sand', 'Loam'] } as const
type Var = keyof typeof VARS
const grow = (p: Pot) => 0.7 + p.light * 0.9 + p.water * 0.5 + p.soil * 0.7
function Flower({ pot, k, grown, theme }: { pot: Pot; k: number; grown: boolean; theme: PlayProps['theme'] }) {
  const h = grown ? grow(pot) : 0.35
  return (
    <group position={[k * 2.6, 0, 0]}>
      <M g="cyl" a={[0.85, 0.6, 1, 14]} c="#c8674a" p={[0, 0.5, 0]} o={0.045} /><M g="cyl" a={[0.76, 0.76, 0.1, 14]} c={pot.soil ? '#5a3c2c' : '#e8cf95'} p={[0, 1.01, 0]} />
      <Move p={[0, 1, 0]} s={[1, h, 1]} k={2}><M g="cyl" a={[0.07, 0.1, 1.3, 8]} c="#4f9a4a" p={[0, 0.65, 0]} o={0.02} /></Move>
      <Move p={[0, 1 + 1.3 * h, 0]} s={0.45 + h * 0.32} k={2}>
        {Array.from({ length: 6 }, (_, i) => <M key={i} g="ball" a={[0.3, 12, 10]} c={theme.accent} p={[Math.cos(i * 1.047) * 0.36, 0, Math.sin(i * 1.047) * 0.36]} s={[1, 0.45, 1]} o={0.02} />)}<M g="ball" a={[0.22, 12, 10]} c="#fff3a0" glow={1.7} p={[0, 0.08, 0]} />
      </Move>
      <Move p={[0, 5.2, -0.3]} s={pot.light ? 1 : 0.9}>{pot.light ? <><M g="ball" a={[0.45, 18, 14]} c="#ffd257" glow={1.9} />{Array.from({ length: 8 }, (_, i) => <M key={i} g="cone" a={[0.08, 0.3, 4]} c="#ffd257" glow={1.7} p={[Math.cos(i * 0.785) * 0.7, Math.sin(i * 0.785) * 0.7, 0]} r={[0, 0, i * 0.785 - 1.57]} />)}</>
        : [[0, 0, 0.45], [-0.45, -0.08, 0.32], [0.45, -0.06, 0.34]].map(([x, y, r], i) => <M key={i} g="ball" a={[r, 14, 10]} c="#7d8aa8" p={[x, y, 0]} />)}</Move>
      {Array.from({ length: pot.water ? 3 : 1 }, (_, i) => <M key={i} g="ball" a={[0.15, 12, 10]} c="#58b7ff" glow={1.3} p={[1.05, 1.3 + i * 0.4, 0.3]} s={[0.8, 1.2, 0.8]} />)}
      <Sign text={k < 0 ? 'Pot A' : 'Pot B'} w={1.4} h={0.5} max={0.46} position={[0, 0.5, 0.84]} />
    </group>
  )
}
const GOALS: { v: Var; q: string }[] = [{ v: 'light', q: 'Does sunlight help moonflowers grow?' }, { v: 'water', q: 'Does extra water help moonflowers grow?' }]
function Fair({ theme, solved, solve }: PlayProps) {
  const [A, setA] = useState<Pot>({ light: 0, water: 0, soil: 1 }), [B, setB] = useState<Pot>({ light: 1, water: 1, soil: 0 })
  const [run, setRun] = useState(false), [g, setG] = useState(0), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const diff = (Object.keys(VARS) as Var[]).filter(v => A[v] !== B[v]), G = GOALS[g], foggy = run && !(diff.length === 1 && diff[0] === G.v)
  const edit = (set: typeof setA) => (v: Var, n: number) => { set(p => ({ ...p, [v]: n })); setRun(false); setNote(null) }
  const go = () => {
    setRun(true)
    if (diff.length === 1 && diff[0] === G.v) { sfx('good'); setNote({ t: `A fair test. Only ${G.v} differs, so ${G.v} must be what caused the difference in height.`, k: 'good' }); setWon(g + 1); if (g === 1 && !solved) solve() }
    else {
      sfx('bad')
      setNote({ k: 'bad', t: diff.length === 0 ? 'Identical pots, identical flowers. With nothing changed, there is nothing to learn.' : diff.length === 1 ? `A clean test, but of ${diff[0]}. The question is about ${G.v}.` : `Fog. The pots differ in ${diff.join(' and ')}. Which one caused it? You cannot tell.` })
    }
  }
  const row = (name: string, p: Pot, f: (v: Var, n: number) => void) => (
    <fieldset className="pot"><legend>{name}</legend>{(Object.keys(VARS) as Var[]).map(v => <Chips key={v} label={v[0].toUpperCase() + v.slice(1)} value={p[v]} options={VARS[v].map((t, i) => ({ v: i, t }))} onPick={n => f(v, n)} />)}</fieldset>
  )
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12]} look={[0, 2.8, 0]} wide={9.5} burst={won} burstAt={[0, 4, 0]}>
        <Flower pot={A} k={-1} grown={run} theme={theme} /><Flower pot={B} k={1} grown={run} theme={theme} />
        <Move p={[0, foggy ? 2.4 : -3, 1.6]} s={foggy ? 1 : 0.2} k={2.5}>{Array.from({ length: 9 }, (_, i) => <Bob key={i} h={0.2} w={0.8 + i * 0.1} position={[(i - 4) * 0.95, Math.sin(i * 2.1) * 0.9, 0]}><M g="ball" a={[0.95, 14, 10]} c="#9a8fd0" op={0.62} /></Bob>)}</Move>
        <group position={[0, 0, 2.6]} rotation={[0, Math.PI, 0]} scale={0.9}><Hero /></group>
      </Scene>
      <p className="claim"><small>Question {g + 1} of 2</small>{G.q}</p>
      <p>Set up two pots so that the result answers this question and nothing else.</p>
      <div className="pots">{row('Pot A', A, edit(setA))}{row('Pot B', B, edit(setB))}</div>
      <button className="btn" onClick={go} disabled={run}>Wait thirty days</button>
      <Say note={note} /><Help k="fair" at={g} off={won > g} /><Tally have={won} of={2} what="fair tests run" />
      {won === 1 && g === 0 && <button className="btn" onClick={() => { setG(1); setRun(false); setNote(null) }}>Next question</button>}
    </>
  )
}

/* ---------- Chamber 3: predict what was never measured ---------- */
const SERIES = [
  { x: [0, 2, 4, 6, 8], y: [2, 6, 10, 14, 18], ask: 5, a: 12, max: 26, t: 'Glow was never measured at 5 crystals. Where should it be?', why: 'Halfway between 10 and 14 is 12. Reading between measured points is called interpolation.', no: '5 sits between 4 and 6, so the glow sits between their two values.' },
  { x: [0, 2, 4, 6, 8], y: [2, 6, 10, 14, 18], ask: 10, a: 22, max: 26, t: 'If the trend continues, what glow would 10 crystals give?', why: 'Every 2 crystals add 4, so 18 becomes 22. Going past the data is extrapolation, and it is only safe if the trend continues.', no: 'How much does the glow rise with every 2 crystals? Take one more step.' },
  { x: [0, 1, 2, 3], y: [1, 2, 4, 8], ask: 4, a: 16, max: 26, t: 'A new potion. If the trend continues, what glow would 4 crystals give?', why: 'This one doubles each time: 1, 2, 4, 8, 16. Always check how it changes before you extend it.', no: 'The gaps are 1, 2, 4. It is not adding the same amount each time, so what is it doing?' },
]
function Predict({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [v, setV] = useState(4), [won, setWon] = useState(0), [note, setNote] = useState<Note>(null)
  const S = SERIES[i], hi = Math.max(...S.x, S.ask), X = (x: number) => -4.6 + (x / hi) * 9.2, H = 0.2, ok = won > i
  return (
    <>
      <Scene theme={theme} at={[0, 4.4, 12.5]} look={[0, 2.6, 0]} wide={12} burst={won} burstAt={[X(S.ask), S.a * H + 0.4, 0]}>
        {S.x.map((x, j) => (
          <group key={i + '-' + j} position={[X(x), 0, 0]}>
            <M g="cyl" a={[0.42, 0.52, 1, 12]} c="#4f8f9a" s={[1, S.y[j] * H, 1]} p={[0, (S.y[j] * H) / 2, 0]} /><Bob h={0.04} position={[0, S.y[j] * H + 0.42, 0]}><M g="ball" a={[0.3, 16, 12]} c="#7dffe0" glow={0.8 + S.y[j] * 0.07} /></Bob>
            <Sign text={String(S.y[j])} w={0.9} h={0.6} max={0.55} font="display" position={[0, S.y[j] * H + 1.05, 0.1]} /><Sign text={String(x)} w={0.8} h={0.5} max={0.44} position={[0, 0.3, 1.1]} rotation={[-0.5, 0, 0]} />
          </group>
        ))}
        <group position={[X(S.ask), 0, 0.3]}>
          <M g="cyl" a={[0.05, 0.05, 5.4, 6]} c="#ffffff" op={0.4} p={[0, 2.7, 0]} /><Move p={[0, v * H + 0.2, 0]} k={12}><M g="torus" a={[0.42, 0.07, 8, 30]} c={ok ? '#fff3a0' : '#ff9ac8'} glow={2} r={[Math.PI / 2, 0, 0]} /><Sign text={String(v)} w={1} h={0.7} max={0.6} font="display" position={[0, 0.5, 0.2]} c="#ffd3e6" /></Move>
          <Sign text={String(S.ask) + ' ?'} w={1} h={0.5} max={0.44} c="#ffd3e6" position={[0, 0.3, 1.1]} rotation={[-0.5, 0, 0]} />
        </group>
        <group position={[-1.6, 0, 2.8]} rotation={[0, Math.PI, 0]}><Hero /></group>
      </Scene>
      <p className="claim"><small>Potion {i + 1} of 3</small>{S.t}</p>
      <table><tbody><tr><th>Crystals</th>{S.x.map(x => <td key={x}>{x}</td>)}</tr><tr><th>Glow</th>{S.y.map((y, j) => <td key={j}>{y}</td>)}</tr></tbody></table>
      <Dial id="glow" label={`Glow at ${S.ask} crystals`} value={v} min={0} max={S.max} disabled={ok} onChange={n => { setV(n); setNote(null) }} />
      {!ok ? <button className="btn" onClick={() => { if (v === S.a) { sfx('good'); setWon(i + 1); setNote({ t: S.why, k: 'good' }); if (i === 2 && !solved) solve() } else { sfx('bad'); setNote({ t: S.no, k: 'bad' }) } }}>Set the ring at {v}</button>
        : i < 2 && <button className="btn" onClick={() => { setI(i + 1); setV(i === 0 ? 18 : 8); setNote(null) }}>Next prediction</button>}
      <Say note={note} /><Help k="trend" at={i} off={ok} /><Tally have={won} of={3} what="predictions made" />
    </>
  )
}

/* ---------- Chamber 4: weigh two explanations ---------- */
const FACTS = [
  { t: 'The glow brightens wherever oars stir the water.', s: -1, why: 'Ash says stirring sets it off. This is just what Ash’s idea predicts.' },
  { t: 'After three cloudy days, the lake hardly glows at all.', s: 1, why: 'Vesper’s stones need sunlight to charge. No sun, no glow.' },
  { t: 'Lake water in a clean jar, with no stones, glows when shaken.', s: -1, why: 'A glow without any stones supports Ash and hurts Vesper.' },
  { t: 'The lake is deepest at its northern end.', s: 0, why: 'Neither scholar’s idea depends on depth. True facts can still be beside the point.' },
  { t: 'A dry stone from the lakebed glows in a dark room after a day in the sun.', s: 1, why: 'No water and no living things, yet it glows. That supports Vesper.' },
]
function Scales({ theme, solved, solve }: PlayProps) {
  const [i, setI] = useState(0), [put, setPut] = useState<number[]>([]), [note, setNote] = useState<Note>(null)
  const F = FACTS[i], done = put.length > i, L = put.filter(s => s < 0).length, R = put.filter(s => s > 0).length, tilt = Math.max(-0.22, Math.min(0.22, (L - R) * 0.11))
  const place = (s: number) => {
    if (s === F.s) { sfx('good'); setPut([...put, s]); setNote({ t: F.why, k: 'good' }); if (i === FACTS.length - 1 && !solved) solve() }
    else { sfx('bad'); setNote({ t: s === 0 ? 'One scholar’s idea does predict this. Reread what each one says causes the glow.' : 'Reread that scholar’s claim. Would it lead you to expect this?', k: 'bad' }) }
  }
  const pan = (k: number, n: number) => (
    <Move p={[k * 3, 3.9 + k * 3 * tilt, 0]} k={3}>
      {[-1, 1].map(x => <M key={x} g="cyl" a={[0.02, 0.02, 1.7, 5]} c="#ffe9a8" p={[x * 0.45, -0.8, 0]} r={[0, 0, x * 0.5]} />)}
      <M g="cyl" a={[1.05, 0.7, 0.25, 24]} c="#d9a441" p={[0, -1.65, 0]} o={0.04} />
      {Array.from({ length: n }, (_, j) => <Move key={j} from={[0, 2, 0]} p={[(j % 2 ? 0.35 : -0.3), -1.28 + Math.floor(j / 2) * 0.4, j % 2 ? 0.1 : 0]}><M g="dodec" a={[0.3, 0]} c={k < 0 ? '#7dffe0' : '#ffb38a'} o={0.03} /></Move>)}
    </Move>
  )
  return (
    <>
      <Scene theme={theme} at={[0, 4.2, 12.5]} look={[0, 2.6, 0]} wide={13} burst={put.length} burstAt={[F.s * 3, 2.8, 0.6]}>
        <M g="cyl" a={[0.16, 0.28, 4.2, 10]} c="#b9812c" p={[0, 2.1, 0]} o={0.04} /><M g="cyl" a={[0.9, 1.1, 0.3, 20]} c="#b9812c" p={[0, 0.15, 0]} o={0.04} />
        <Move p={[0, 4.1, 0]} r={[0, 0, tilt]} k={3}><M g="rbox" a={[6.4, 0.22, 0.3, 2, 0.08]} c="#d9a441" o={0.04} /><M g="ball" a={[0.3, 16, 12]} c={theme.accent} glow={1.6} /></Move>
        {pan(-1, L)}{pan(1, R)}
        <Sitter coat="blue" position={[-4.9, 0, 1.2]} rotation={[0, 0.7, 0]} scale={1.15} /><Sitter coat="flame" position={[4.9, 0, 1.2]} rotation={[0, -0.7, 0]} scale={1.15} />
        <Sign text="Ash" w={1.6} h={0.6} max={0.56} font="display" position={[-4.9, 2.6, 1.2]} /><Sign text="Vesper" w={1.8} h={0.6} max={0.56} font="display" position={[4.9, 2.6, 1.2]} />
        {!done && <Bob position={[0, 5.4, 0.6]}><M g="dodec" a={[0.34, 0]} c="#fff3a0" glow={1.5} /></Bob>}
      </Scene>
      <p>A lake glows at night. Two scholars disagree about why.</p>
      <dl className="views"><dt>Ash</dt><dd>Tiny living plankton flash when the water is disturbed.</dd><dt>Vesper</dt><dd>Stones on the lakebed soak up sunlight and release it after dark.</dd></dl>
      <p className="claim"><small>Finding {i + 1} of 5</small>{F.t}</p>
      {!done ? <div className="row"><button className="btn" onClick={() => place(-1)}>Supports Ash</button><button className="btn" onClick={() => place(1)}>Supports Vesper</button><button className="btn quiet" onClick={() => place(0)}>Neither</button></div>
        : i < FACTS.length - 1 && <button className="btn" onClick={() => { setI(i + 1); setNote(null) }}>Next finding</button>}
      <Say note={note} /><Help k="scales" at={i} off={done} /><Tally have={put.length} of={5} what="findings weighed" />
    </>
  )
}

const Table = () => (
  <figure><table><thead><tr><th>Trial</th><th>Salt (g/L)</th><th>Water temp. (°C)</th><th>Eggs hatched</th></tr></thead><tbody>
    {[[1, 0, 20, '12%'], [2, 10, 20, '38%'], [3, 20, 20, '64%'], [4, 30, 20, '51%'], [5, 20, 10, '22%'], [6, 20, 30, '71%']].map(r => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>
    <figcaption>Students placed 200 brine shrimp eggs in each of six tanks and counted how many hatched within 48 hours.</figcaption></figure>
)
export const science: Module = {
  id: 'science', section: 'Science', shrine: 'Storm Observatory', topic: 'reading data and testing ideas fairly',
  guide: { name: 'Wisteria', coat: 'lilac' },
  greeting: 'You will not need to memorize facts here. The numbers are always in front of you. The skill is in asking them the right question.',
  boss: { id: 'fog', name: 'The Confounder', taunt: 'Was it the light, or the water, or the soil? You changed them all, so you will never know.' },
  relic: { name: 'Gale Cloak', gives: 'It lets you glide on the wind.', how: 'Hold Space while falling. The rocks out at sea are within reach from the summit.', howTouch: 'Hold Jump while falling. The rocks out at sea are within reach from the summit.' },
  theme: { top: '#173f6e', low: '#8fe3dc', ground: '#5fa8a0', rim: '#456f80', accent: '#7dffe0', sun: '#eafcff', air: 'bubbles' },
  format: 'ACT Science (optional): 40 questions in 40 minutes, about 60 seconds each.', pace: 60,
  steps: [
    { id: 'graph', name: 'The Crystal Graph', hook: 'Two flowers, six temperatures. Can you pull one exact answer out of twelve crystals?', Play: Graph,
      rule: { title: 'Find it on the axis first', body: 'Read the axis labels, units and key before the data. Then go straight to the value the question names and read across or down.',
        example: 'Some questions give you the outcome and ask for the condition. Start on the other axis.', trap: 'Reading the wrong series. Check the key every time, even when you feel sure.' } },
    { id: 'fair', name: 'The Fair Test', hook: 'Two pots, three things you can change. How do you make sure the result means something?', Play: Fair,
      rule: { title: 'Change one thing', body: 'The variable you change on purpose is the independent variable. The one you measure is the dependent variable. Hold everything else constant.',
        example: 'To see the effect of light, compare two trials that match in everything except light.', trap: 'Comparing two trials where two things changed. Neither one can take the credit.' } },
    { id: 'trend', name: 'Between and Beyond', hook: 'How can you know a value that nobody measured?', Play: Predict,
      rule: { title: 'Follow the trend', body: 'Between two measured points, the value usually falls between theirs. Beyond the data, extend the pattern, but first check whether it adds the same amount or multiplies.',
        example: 'Measured 40 at 10 °C and 60 at 20 °C: at 15 °C expect a value between 40 and 60.', trap: 'Assuming every trend is a straight line. Look at the gaps between values first.' } },
    { id: 'scales', name: 'Two Scholars', hook: 'When two experts disagree, how does one finding tip the balance?', Play: Scales,
      rule: { title: 'What would each one expect?', body: 'Boil each viewpoint down to one cause. For every finding, ask whether that cause predicts it. Support means yes, weaken means the opposite happened.',
        example: 'A question may ask which finding would weaken Scientist 1. Look for a result their cause says should not happen.', trap: 'Judging who is right in real life. The question is only about what fits each stated view.' } },
  ],
  questions: ([
    { id: 's1', skill: 'Reading tables', stem: 'In which trial did the greatest percent of eggs hatch?', choices: ['Trial 2', 'Trial 3', 'Trial 4', 'Trial 6'], answer: 3,
      why: ['38%, well below the top value.', '64% is the highest of Trials 1 to 4 only.', '51% is lower than Trial 3.', '71% is the largest value in the last column.'] },
    { id: 's2', skill: 'Experimental design', stem: 'Which set of trials shows the effect of salt concentration on hatching?', choices: ['Trials 1, 2, 3 and 4', 'Trials 3, 5 and 6', 'Trials 4, 5 and 6', 'Trials 1 and 5'], answer: 0,
      why: ['Salt changes from 0 to 30 g/L while temperature stays at 20 °C.', 'Salt is the same in all three. They show the effect of temperature.', 'Both salt and temperature change between Trial 4 and the others.', 'Both variables change, so the cause is unclear.'] },
    { id: 's3', skill: 'Trends and predictions', stem: 'If a tank with 20 g/L of salt were kept at 25 °C, the percent hatched would most likely be:', choices: ['less than 22%.', 'between 22% and 64%.', 'between 64% and 71%.', 'greater than 71%.'], answer: 2,
      why: ['22% is the result at 10 °C, much colder.', 'Those are the values at 10 °C and 20 °C.', '25 °C lies between 20 °C (64%) and 30 °C (71%), both at 20 g/L.', 'That would go beyond the 30 °C result.'] },
    { id: 's4', skill: 'Trends and predictions', stem: 'At 20 °C, as salt concentration rose from 0 to 30 g/L, the percent hatched:', choices: ['increased only.', 'decreased only.', 'increased, then decreased.', 'decreased, then increased.'], answer: 2,
      why: ['It fell from 64% to 51% at the end.', 'It rose from 12% to 64% first.', '12, 38, 64, then 51: up, then down.', 'This is the reverse of the pattern.'] },
    { id: 's5', skill: 'Weighing claims', stem: 'A student claims that brine shrimp eggs cannot hatch in fresh water (0 g/L salt). Do the data support this claim?', choices: ['Yes, because Trial 1 had the lowest percent hatched.', 'Yes, because more eggs hatched at 20 g/L than at 0 g/L.', 'No, because 12% of the eggs hatched in Trial 1.', 'No, because Trial 1 was kept at 20 °C.'], answer: 2,
      why: ['Lowest is not zero. Some eggs still hatched.', 'That is true, but it does not show that none can hatch in fresh water.', 'Trial 1 had no salt, and 12% hatched. “Cannot” is disproved.', 'The temperature does not address the claim about fresh water.'] },
    { id: 's6', skill: 'Experimental design', stem: 'In Trials 3, 5 and 6, the dependent variable was:', choices: ['salt concentration.', 'water temperature.', 'the number of eggs placed in each tank.', 'the percent of eggs that hatched.'], answer: 3,
      why: ['Salt was held at 20 g/L in all three.', 'This was changed on purpose, so it is the independent variable.', 'This was held constant at 200.', 'It was measured as the outcome, so it is the dependent variable.'] },
    { id: 's7', skill: 'Reading tables', stem: 'About how many eggs hatched in Trial 4?', choices: ['51', '102', '128', '149'], answer: 1,
      why: ['51 is the percent, not the number of eggs.', '51% of 200 eggs is 102.', 'This is 64% of 200, the result of Trial 3.', '149 has no basis in the table. Multiply 200 by 0.51.'] },
  ] as Module['questions']).map(q => ({ ...q, passage: <Table /> })),
}
