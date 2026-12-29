import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Bob, M, Move, Sign } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Dial, Help, Say, Scene, Tally, type Note } from '../lesson/ui'
import { useGame } from '../store'

// An original prompt in the ACT format: one issue, three perspectives.
const VIEWS = [
  { n: 'One', c: '#5ab4ff', t: 'Guidance frees the mind. When we do not have to think about the route, we can think about where we are going and why.' },
  { n: 'Two', c: '#ff7b5a', t: 'Skills we stop using are skills we lose. People who always follow a voice never learn their own surroundings.' },
  { n: 'Three', c: '#ffd257', t: 'Good tools open doors. People now visit places they once would have avoided for fear of getting lost.' },
]
const Prompt = ({ open = false }: { open?: boolean }) => (
  <details className="passage" open={open}><summary>The prompt: guided everywhere</summary>
    <p>Navigation apps now tell us where to turn, when to leave and which street to avoid. Many people never look at a map at all. Is something gained when a device finds our way for us, or is something lost?</p>
    {VIEWS.map(v => <p key={v.n}><b>Perspective {v.n}.</b> {v.t}</p>)}</details>
)

/* ---------- Chamber 1: forge a thesis ---------- */
const PARTS = [
  { name: 'Position', c: ['#8a8f9c', '#b9c2d6', '#e9f2ff'], o: ['Navigation apps are a topic with many sides', 'Navigation apps are good', 'Navigation apps do us more good than harm'], n: ['takes no side at all', 'takes a side, but a vague one', 'takes a clear side you can argue'] },
  { name: 'Reason', c: ['#6b6470', '#e08a4a', '#ff9a3c'], o: ['', 'because they are useful', 'because they let people go places they would once have avoided'], n: ['gives no reason', 'gives a reason that says little more than “good”', 'gives a specific reason that can become a paragraph'] },
  { name: 'Limit', c: ['#6b6470', '#a8763c', '#ffd257'], o: ['', 'in today’s modern society', 'as long as we still practice finding our own way'], n: ['ignores the other side', 'adds words but no idea', 'admits what the other side gets right'] },
]
function Sword({ v, strike }: { v: number[]; strike: number }) {
  const hammer = useRef<THREE.Group>(null!), t = useRef(9)
  useEffect(() => { if (strike) t.current = 0 }, [strike])
  useFrame((_, dt) => { t.current += Math.min(dt, 0.05); const T = t.current; hammer.current.rotation.z = T < 0.9 ? -0.3 - Math.abs(Math.sin(T * 7)) * 1.1 : -1.2 })
  const L = 1.4 + v[0] * 1.15
  return (
    <>
      <M g="rbox" a={[2.6, 0.7, 1.3, 3, 0.12]} c="#4b4a58" p={[0, 1.7, 0]} o={0.05} /><M g="cone" a={[0.5, 1.2, 4]} c="#4b4a58" p={[-1.7, 1.75, 0]} r={[0, 0, 1.57]} o={0.03} /><M g="cyl" a={[0.55, 0.95, 1.4, 8]} c="#3a3946" p={[0, 0.7, 0]} o={0.04} />
      <group position={[-0.6, 2.5, 0.4]} rotation={[0.15, 0, 0.42]}>
        <Move p={[L / 2 + 0.3, 0, 0]} s={[L, 1, 1]}><M a={[1, 0.34, 0.09]} c={PARTS[0].c[v[0]]} glow={v[0] === 2 ? 1.25 : undefined} /></Move>
        <Move p={[L + 0.3, 0, 0]}><M g="cone" a={[0.24, 0.5, 4]} c={PARTS[0].c[v[0]]} glow={v[0] === 2 ? 1.25 : undefined} r={[0, 0, -Math.PI / 2]} s={[1, 1, 0.3]} /></Move>
        <M a={[0.8, 0.08, 0.12]} c={PARTS[1].c[v[1]]} glow={v[1] ? 0.7 + v[1] * 0.7 : undefined} p={[0.9, 0, 0.02]} s={[0.6 + v[1] * 0.7, 1, 1]} />
        <M g="rbox" a={[0.2, 0.7 + v[2] * 0.3, 0.26, 2, 0.06]} c={PARTS[2].c[v[2]]} p={[0.2, 0, 0]} o={0.03} /><M g="cyl" a={[0.09, 0.09, 0.8, 10]} c="#6a3a2a" p={[-0.25, 0, 0]} r={[0, 0, Math.PI / 2]} o={0.03} /><M g="oct" a={[0.16, 0]} c={PARTS[2].c[v[2]]} glow={v[2] === 2 ? 1.6 : undefined} p={[-0.72, 0, 0]} />
      </group>
      <group ref={hammer} position={[2.6, 3, 0.7]}><M g="cyl" a={[0.08, 0.08, 1.6, 8]} c="#8a5638" p={[-0.8, 0, 0]} r={[0, 0, Math.PI / 2]} o={0.02} /><M g="rbox" a={[0.5, 0.9, 0.5, 2, 0.08]} c="#8f95a8" p={[-1.6, 0, 0]} o={0.035} /></group>
    </>
  )
}
function Forge({ theme, solved, solve }: PlayProps) {
  const [v, setV] = useState([0, 0, 0]), [strike, setStrike] = useState(0), [note, setNote] = useState<Note>(null)
  const full = PARTS.map((p, i) => p.o[v[i]]).filter(Boolean).join(' ') + '.'
  const best = v.every(x => x === 2)
  const hit = () => {
    setStrike(s => s + 1); sfx('place')
    setTimeout(() => {
      if (best) { sfx('good'); setNote({ t: 'It rings true. A side, a reason and a limit: that sentence already contains the plan for the whole essay.', k: 'good' }); if (!solved) solve() }
      else { sfx('bad'); const i = v.findIndex(x => x < 2); setNote({ t: `The blade cracks at the ${PARTS[i].name.toLowerCase()}: it ${PARTS[i].n[v[i]]}.`, k: 'bad' }) }
    }, 700)
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4, 10]} look={[0, 2.5, 0]} wide={11} burst={strike} burstAt={[0.5, 2.7, 0.6]}>
        <Sword v={v} strike={strike} /><group position={[-3.4, 0, 1.4]} rotation={[0, 0.8, 0]}><Hero /></group>
        {[-5, 5].map(x => <group key={x} position={[x, 0, -1.6]}><M g="cyl" a={[0.7, 0.45, 0.8, 8]} c="#3a3946" p={[0, 0.6, 0]} o={0.04} /><Fire /></group>)}
      </Scene>
      <Prompt />
      {PARTS.map((p, i) => (
        <div key={p.name} className="stack" role="group" aria-label={p.name}><p><b>{p.name}</b></p>
          {p.o.map((o, j) => <button key={j} className={'opt' + (v[i] === j ? ' on' : '')} aria-pressed={v[i] === j} onClick={() => { setV(v.map((x, k) => k === i ? j : x)); setNote(null); sfx('tap') }}>{o || 'Leave it out'}</button>)}</div>
      ))}
      <blockquote>{full}</blockquote>
      <button className="btn" onClick={hit}>Strike the blade</button>
      <Say note={note} /><Help k="thesis" off={solved} />
    </>
  )
}
function Fire({ c = '#ff9a3c', s = 1 }: { c?: string; s?: number }) {
  const ref = useRef<THREE.Group>(null!)
  useFrame(st => ref.current.children.forEach((f, i) => { const t = st.clock.elapsedTime * 6 + i * 2; f.scale.set(1 + Math.sin(t) * 0.1, 1 + Math.sin(t * 1.3) * 0.22, 1) }))
  return <group ref={ref} position={[0, 1.3 * s, 0]} scale={s}><M g="cone" a={[0.5, 1.3, 8]} c={c} glow={1.4} /><M g="cone" a={[0.3, 0.85, 8]} c="#fff3a0" glow={1.7} p={[0, -0.12, 0.2]} /></group>
}

/* ---------- Chamber 2: find your ground among three fires ---------- */
const FIRES = [[0, -3.4], [-4, 2.4], [4, 2.4]]
const LINKS = [['agree strongly with', 'partly accept', 'push back against'], ['near', 'mid', 'far']]
function Ground({ theme, solved, solve }: PlayProps) {
  const [p, setP] = useState<[number, number]>([0, 0.6]), [seen, setSeen] = useState(false)
  const anim = useRef(restAnim())
  const dist = FIRES.map(([x, z]) => Math.hypot(p[0] - x, p[1] - z))
  const band = dist.map(d => d < 2.7 ? 0 : d < 5.4 ? 1 : 2)
  const ok = new Set(band).size === 3
  const go = (x: number, z: number) => { const r = Math.hypot(x, z), k = r > 5.6 ? 5.6 / r : 1; setP([x * k, z * k]); setSeen(false); sfx('tap') }
  const step = (i: number, k: number) => { const [x, z] = FIRES[i], d = dist[i]; if (d < 1.2 && k > 0) return; go(p[0] + ((x - p[0]) / d) * k, p[1] + ((z - p[1]) / d) * k) }
  const name = (b: number) => VIEWS[(band as number[]).indexOf(b)]?.n
  return (
    <>
      <Scene theme={theme} at={[0, 9, 10.5]} look={[0, 0.4, 0]} wide={14.5} burst={seen ? 1 : 0} burstAt={[p[0], 1.6, p[1]]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={e => go(e.point.x, e.point.z)} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}><circleGeometry args={[7.3, 48]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        {FIRES.map(([x, z], i) => {
          const dx = p[0] - x, dz = p[1] - z
          return (
            <group key={i}>
              <group position={[x, 0, z]}><M g="cyl" a={[0.8, 0.95, 0.4, 10]} c="#4b4a58" p={[0, 0.2, 0]} o={0.04} /><Fire c={VIEWS[i].c} s={0.95 + (2 - band[i]) * 0.18} /><Sign text={VIEWS[i].n} w={1.8} h={0.7} max={0.62} font="display" position={[0, 2.9, 0]} rotation={[-0.5, 0, 0]} />
                <M g="ring" a={[2.64, 2.7, 48]} c={VIEWS[i].c} glow={1.2} p={[0, 0.04, 0]} r={[-Math.PI / 2, 0, 0]} /></group>
              <M a={[dist[i], 0.05, band[i] === 0 ? 0.2 : band[i] === 1 ? 0.1 : 0.03]} c={VIEWS[i].c} glow={band[i] === 2 ? 0.8 : 1.7} p={[x + dx / 2, 0.08, z + dz / 2]} r={[0, -Math.atan2(dz, dx), 0]} />
            </group>
          )
        })}
        <Move p={[p[0], 0, p[1]]} k={5}><Hero anim={anim} /></Move>
      </Scene>
      <Prompt />
      <p>Each fire is a perspective. Tap the ground to move. Find a spot close to one, at a middle distance from another, and far from the third.</p>
      {VIEWS.map((v, i) => (
        <div key={v.n} className="fire-row"><i style={{ background: v.c }} /><span>Perspective {v.n}: <b>{LINKS[0][band[i]]}</b></span>
          <button aria-label={`Step toward perspective ${v.n}`} onClick={() => step(i, 1)}>closer</button><button aria-label={`Step away from perspective ${v.n}`} onClick={() => step(i, -1)}>away</button></div>
      ))}
      <button className="btn" disabled={!ok} onClick={() => { setSeen(true); sfx('good'); if (!solved) solve() }}>Plant your banner here</button>
      <Help k="fires" off={ok || seen} />
      {seen ? <blockquote>Perspective {name(0)} comes closest to my own view. I accept part of Perspective {name(1)}, which explains when that view stops being true. Perspective {name(2)} overlooks something, and showing what it misses makes my case stronger.</blockquote>
        : <Say note={ok ? { t: 'Three different distances. You have something to say about each one.', k: 'good' } : { t: band.every(b => b === 1) ? 'Standing in the middle, you agree a little with everyone. That leaves nothing to argue.' : 'Two perspectives are at the same distance. Shift until all three differ.', k: 'hint' }} />}
    </>
  )
}

/* ---------- Chamber 3: stack a paragraph ---------- */
const BLOCKS = [
  { k: 'claim', t: 'Navigation apps widen the world for people who would otherwise stay home.' },
  { k: 'proof', t: 'My grandmother stopped driving to new towns after getting lost at night; with a voice to guide her, she now visits a different market each month.' },
  { k: 'why', t: 'The app did not make her a better navigator, but it removed the fear that had kept her from going at all.' },
  { k: 'link', t: 'What looks like dependence can therefore be a kind of freedom, which is what Perspective Two overlooks.' },
  { k: 'fluff', t: 'Since the dawn of time, humans have traveled from place to place.' },
  { k: 'echo', t: 'Navigation apps are really very helpful to a lot of people everywhere.' },
]
const ORDER = [3, 1, 4, 0, 5, 2], NAMES: Record<string, string> = { claim: 'Claim', proof: 'Example', why: 'Reasoning', link: 'Link back', fluff: 'Empty opening', echo: 'Repeat' }
const TINT: Record<string, string> = { claim: '#5a8fd6', proof: '#cf7a4a', why: '#d9a441', link: '#6fae6a', fluff: '#8a8494', echo: '#8a8494' }
function Tower({ theme, solved, solve }: PlayProps) {
  const [s, setS] = useState<number[]>([]), [fall, setFall] = useState(false), [note, setNote] = useState<Note>(null)
  const test = () => {
    const ks = s.map(i => BLOCKS[i].k), bad = (t: string) => { setFall(true); sfx('bad'); setNote({ t, k: 'bad' }) }
    if (ks.includes('fluff')) return bad('“Since the dawn of time” holds no weight. It could open any essay about anything.')
    if (ks.includes('echo')) return bad('One block says the claim again in weaker words. Repeating is not developing.')
    if (ks[0] !== 'claim') return bad('The base is wobbling. Readers need to know your point before the evidence for it.')
    if (ks[1] !== 'proof') return bad('After a claim, a reader thinks “show me.” What shows them?')
    if (ks[2] !== 'why') return bad('An example cannot explain itself. Say what it proves before you move on.')
    if (ks[3] !== 'link') return bad('Nearly there. Tie it back to the bigger argument.')
    setFall(false); sfx('good'); setNote({ t: 'It stands. Claim, example, reasoning, link back. You can build every body paragraph this way.', k: 'good' }); if (!solved) solve()
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4.2, 11.5]} look={[0, 2.5, 0]} wide={9.5} burst={solved ? 1 : 0} burstAt={[0, 4, 0]}>
        <M g="cyl" a={[2.6, 2.9, 0.4, 24]} c="#4b4a58" p={[0, 0.2, 0]} o={0.05} />
        {s.map((i, j) => <Move key={i} from={[0, 8, 0]} p={fall ? [(j % 2 ? 1 : -1) * (1.4 + j * 0.7), 0.8, 1 + j * 0.4] : [0, 0.95 + j * 1.12, 0]} r={fall ? [0.3 * j, 0.4, (j % 2 ? -1 : 1) * 1.1] : [0, (j % 2 ? 0.05 : -0.05), 0]} k={5}>
          <M g="rbox" a={[4.2 - j * 0.35, 1.05, 1.7, 3, 0.14]} c={TINT[BLOCKS[i].k]} o={0.05} /><Sign text={solved || fall ? NAMES[BLOCKS[i].k] : BLOCKS[i].t.split(' ').slice(0, 4).join(' ') + '…'} w={3.9 - j * 0.35} h={0.8} max={0.46} position={[0, 0, 0.87]} /></Move>)}
        <group position={[-3.6, 0, 1.6]} rotation={[0, 0.8, 0]}><Hero /></group>
      </Scene>
      <p>Build one body paragraph from the ground up. You need four of these six blocks.</p>
      <div className="stack">{ORDER.map(i => { const at = s.indexOf(i); return (
        <button key={i} className={'opt num' + (at >= 0 ? ' on' : '')} aria-pressed={at >= 0} onClick={() => { setFall(false); setNote(null); sfx('place'); setS(at >= 0 ? s.filter(x => x !== i) : s.length < 4 ? [...s, i] : s) }}><b>{at >= 0 ? at + 1 : ''}</b>{BLOCKS[i].t}</button>) })}</div>
      <div className="row"><button className="btn" disabled={s.length < 4} onClick={test}>Test the tower</button><button className="btn quiet" disabled={!s.length} onClick={() => { setS([]); setFall(false); setNote(null) }}>Clear</button></div>
      <Say note={note ?? { t: 'Tap blocks in order, bottom to top. Tap one again to take it out.', k: 'hint' }} /><Help k="tower" off={solved} />
    </>
  )
}

/* ---------- Chamber 4: spend forty minutes ---------- */
function Candles({ theme, solved, solve }: PlayProps) {
  const [t, setT] = useState([1, 38, 0]), [note, setNote] = useState<Note>(null)
  const sum = t[0] + t[1] + t[2], names = ['Plan', 'Write', 'Check'], cs = ['#5ab4ff', '#ff9a3c', '#8be07a']
  const run = () => {
    const bad = (s: string) => { sfx('bad'); setNote({ t: s, k: 'bad' }) }
    if (t[0] < 5) return bad('You start fast and stall at paragraph two. There was no plan for what comes next.')
    if (t[0] > 11) return bad('A lovely plan, but the candle burns out before the essay has an ending.')
    if (t[2] < 2) return bad('The essay gets done, but a missing word in the first sentence is still missing.')
    if (t[2] > 8) return bad('Checking is quick work. Those minutes would have bought another developed paragraph.')
    sfx('good'); setNote({ t: 'The last candle gutters out as you fix a final comma. Planned, developed, and checked.', k: 'good' }); if (!solved) solve()
  }
  const set = (i: number) => (n: number) => { setT(t.map((x, k) => k === i ? n : x)); setNote(null) }
  return (
    <>
      <Scene theme={theme} at={[0, 4.2, 11.5]} look={[0, 2.4, 0]} wide={12.4} burst={solved ? 1 : 0} burstAt={[0, 4, 0]}>
        {t.map((m, i) => { const h = 0.12 + m * 0.105; return (
          <group key={i} position={[(i - 1) * 2.7, 0, 0]}><M g="cyl" a={[0.95, 1.05, 0.3, 18]} c="#d9a441" p={[0, 0.15, 0]} o={0.04} />
            <Move p={[0, 0.3 + h / 2, 0]} s={[1, h, 1]} k={9}><M g="cyl" a={[0.58, 0.62, 1, 18]} c={cs[i]} /></Move>
            <Move p={[0, 0.3 + h + 0.28, 0]} k={9}><Bob h={0.03} w={9}><M g="ball" a={[0.17, 12, 12]} c="#ffe27a" glow={2} s={[0.8, 1.6, 0.8]} /></Bob></Move>
            <Sign text={`${names[i]} ${m}`} w={2.2} h={0.6} max={0.52} position={[0, 0.32, 1.25]} /></group>) })}
        <group position={[-4.9, 0, 1.8]} rotation={[0, 0.8, 0]}><Hero /></group>
      </Scene>
      <p>The essay lasts 40 minutes. Split them between three candles, then light them.</p>
      {names.map((n, i) => <Dial key={n} id={'c' + i} label={n} value={t[i]} min={0} max={40} show={t[i] + ' min'} onChange={set(i)} />)}
      <p className="formula">{sum} of 40 minutes{sum !== 40 && <> <b>{sum < 40 ? `${40 - sum} left to spend` : `${sum - 40} too many`}</b></>}</p>
      <button className="btn" disabled={sum !== 40} onClick={run}>Light the candles</button><Say note={note} /><Help k="time" off={solved} />
    </>
  )
}

/* ---------- Chamber 5: your own words ---------- */
const SIGNS = [
  { t: 'Long enough to hold an idea (25 words or more)', f: (s: string) => (s.trim().match(/\S+/g) ?? []).length >= 25 },
  { t: 'Takes a side (should, more than, better, must…)', f: (s: string) => /\b(should|must|more (good|harm|than)|better|worse|outweigh\w*|benefit\w*|harm\w*|cost\w*|gain\w*|lose|losing)\b/i.test(s) },
  { t: 'Gives a reason (because, since, by letting…)', f: (s: string) => /\b(because|since|by \w+ing|so that|which (lets|means|allows)|when we|if we)\b/i.test(s) },
  { t: 'Admits another view (although, while, even so…)', f: (s: string) => /\b(although|though|while|even (so|if)|despite|still|but|yet|however|as long as|unless|admittedly|granted)\b/i.test(s) },
]
function Ignite({ theme, solved, solve }: PlayProps) {
  const essay = useGame(s => s.essay), set = (essay: string) => useGame.setState({ essay })
  const [show, setShow] = useState(false)
  const lit = SIGNS.map(s => s.f(essay)), n = lit.filter(Boolean).length
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 11]} look={[0, 2, 0]} wide={10} burst={solved ? 1 : 0}>
        {lit.map((on, i) => <group key={i} position={[(i - 1.5) * 2.1, 0, -Math.abs(i - 1.5) * -0.4]}><M g="cyl" a={[0.6, 0.35, 1.3, 9]} c="#4b4a58" p={[0, 0.65, 0]} o={0.045} />{on ? <group position={[0, 0.5, 0]}><Fire c={['#5ab4ff', '#ff7b5a', '#ffd257', '#8be07a'][i]} s={1.1} /></group> : <M g="cyl" a={[0.45, 0.45, 0.1, 9]} c="#26252e" p={[0, 1.32, 0]} />}</group>)}
        <group position={[0, 0, 2.6]} rotation={[0, Math.PI, 0]}><Hero /></group>
      </Scene>
      <Prompt open />
      <label htmlFor="essay"><b>Write two or three sentences that could open your essay.</b></label>
      <textarea id="essay" rows={6} value={essay} onChange={e => set(e.target.value)} placeholder="Although some people worry that…" />
      <ul className="signs">{SIGNS.map((s, i) => <li key={i} className={lit[i] ? 'on' : ''}>{s.t}</li>)}</ul>
      <Tally have={n} of={4} what="braziers lit" />
      <Help k="own" off={n === 4} />
      <p className="small">The braziers only look for signal words. They cannot judge how good your argument is, so compare yours with the sample.</p>
      <button className="btn" disabled={n < 4} onClick={() => { setShow(true); if (!solved) solve() }}>Finish and compare</button>
      {show && <blockquote><small>One strong version</small>Navigation apps do us more good than harm because they let people go places they would once have avoided. Perspective Two is right that unused skills fade, but a skill that keeps someone at home was never serving them. The better answer is to let the app open the door and still look around once we are through it.</blockquote>}
    </>
  )
}

export const writing: Module = {
  id: 'writing', section: 'Writing', shrine: 'The Ember Forge', topic: 'building an argument in 40 minutes',
  guide: { name: 'Ember', coat: 'flame' },
  greeting: 'An essay is not poured out. It is forged, one hot piece at a time. Bring me an opinion and we will put an edge on it.',
  boss: { id: 'page', name: 'The Blank Page', taunt: 'Forty minutes. Nothing written. I am very patient.' },
  relic: { name: 'Ember Dash', gives: 'It carries you forward in a burst of flame.', how: 'Press Shift while moving. It works in the air too.', howTouch: 'Tap Dash while moving. It works in the air too.' },
  theme: { top: '#5b2452', low: '#ffb27a', ground: '#8a6470', rim: '#5a3f50', accent: '#ff9a3c', sun: '#ffdcb8' },
  format: 'ACT Writing (optional): 1 essay in 40 minutes, responding to an issue and three perspectives.', pace: 60,
  steps: [
    { id: 'thesis', name: 'The Thesis Blade', hook: 'What does a sentence need before it can cut?', Play: Forge,
      rule: { title: 'Position, reason, limit', body: 'Say what you think, why, and when it stops being true. A thesis with all three hands you your body paragraphs.',
        example: '“X does more good than harm because ___, as long as ___.”', trap: 'Announcing the topic. “This issue has many sides” says nothing that anyone could argue with.' } },
    { id: 'fires', name: 'Three Fires', hook: 'The prompt gives you three perspectives. Where do you stand among them?', Play: Ground,
      rule: { title: 'Stand somewhere specific', body: 'You must state your own perspective and analyze how it relates to at least one of the three. Choose one to build on, and one to answer.',
        example: '“Perspective Two is right that skills fade, but it assumes that…”', trap: 'Summarizing all three and agreeing with each. A summary is not an argument.' } },
    { id: 'tower', name: 'The Paragraph Tower', hook: 'Six blocks, four places. Which order stays standing?', Play: Tower,
      rule: { title: 'Claim, example, reasoning, link', body: 'State the point. Show one specific case. Explain what the case proves. Tie it back to your thesis.',
        example: 'After any example, write a sentence that starts “This shows…” and then delete those two words.', trap: 'Stopping after the example. The reasoning is where development scores are won.' } },
    { id: 'time', name: 'Forty Minutes', hook: 'How long should you plan before you write a word?', Play: Candles,
      rule: { title: 'Plan before you pour', body: 'A good starting split is about 8 minutes to plan, 28 to write and 4 to check. This is a guide, not an official rule, so adjust it once you have timed yourself.',
        example: 'A plan is short: your thesis, two or three points, and one example for each.', trap: 'Skipping the ending. Two finished sentences of conclusion beat half of another body paragraph.' } },
    { id: 'own', name: 'Your Own Words', hook: 'Now light it yourself. Can you open an essay so that a reader knows what you think?', Play: Ignite,
      rule: { title: 'Open with your argument', body: 'Your opening should let the reader predict the rest. Two or three sentences are enough if they carry a position, a reason and a nod to the other side.',
        example: 'Write the thesis first. Add context only if the reader needs it.', trap: 'A long, grand warm-up. Your reader is waiting for your point.' } },
  ],
  questions: ([
    { id: 'w1', skill: 'Thesis', stem: 'Which sentence would make the strongest thesis for this prompt?', choices: ['Navigation apps are a controversial issue in many places today.', 'Navigation apps are helpful, and they are also harmful.', 'Navigation apps weaken our sense of place, so we should use them to explore and not to replace attention.', 'Navigation apps were invented to help people get from place to place.'], answer: 2,
      why: ['It announces the topic and takes no position.', 'It holds both sides without choosing or explaining.', 'It has a position, a reason and a limit. You can see the essay coming.', 'This is background, not an argument.'] },
    { id: 'w2', skill: 'Engaging perspectives', stem: 'Which sentence best analyzes the relationship between the writer’s view and Perspective Two?', choices: ['Perspective Two says that unused skills are lost.', 'I disagree with Perspective Two because it is wrong.', 'Perspective Two is interesting, and so are Perspectives One and Three.', 'Perspective Two rightly warns that skills fade, yet it assumes that everyone had those skills to begin with.'], answer: 3,
      why: ['This is a summary only.', 'It takes a stand but gives no reasoning.', 'It lists the perspectives without relating them.', 'It grants a point, then questions the assumption beneath it. That is analysis.'] },
    { id: 'w3', skill: 'Development', stem: <>A paragraph reads: “Navigation apps help new residents. My cousin moved to a new city and used one daily.” Which sentence would best come next?</>, choices: ['Because she never worried about getting lost, she joined clubs across town and knew the city within months.', 'My cousin is twenty-four and works at a hospital.', 'In conclusion, navigation apps help new residents.', 'Many other people have also moved to new cities.'], answer: 0,
      why: ['It explains how the example proves the claim.', 'These details do nothing for the point.', 'It repeats the claim and skips the reasoning.', 'It moves to a new example before using the first one.'] },
    { id: 'w4', skill: 'Organization', stem: 'Which transition best introduces a paragraph that answers an objection to the writer’s view?', choices: ['Furthermore, apps save time.', 'Critics are right that constant guidance can dull our attention, but that risk depends on how we use it.', 'Secondly, there is another point.', 'As I said before, apps are useful.'], answer: 1,
      why: ['“Furthermore” signals more of the same argument.', 'It states the objection fairly and then turns to answer it.', 'It counts paragraphs without connecting ideas.', 'It repeats earlier material and raises no objection.'] },
    { id: 'w5', skill: 'Language', stem: 'Which revision makes this sentence clearest? “Due to the fact that apps exist, people are able to have the ability to travel.”', choices: ['Due to the existence of apps, people have the ability to be able to travel.', 'Apps exist, and so due to this, people can travel.', 'Apps make it easier for people to travel.', 'It is because of apps existing that people travel.'], answer: 2,
      why: ['It still says “ability” and “able” together.', 'It keeps the filler “due to this.”', 'It has a clear subject and verb, and nothing is said twice.', '“It is because of…that” is padding.'] },
    { id: 'w6', skill: 'Thesis', stem: 'A writer’s thesis is “Navigation apps are good.” Which change would improve it most?', choices: ['Replace “good” with “extremely good.”', 'Add a specific reason and a condition.', 'Move it to the end of the essay.', 'Turn it into a question.'], answer: 1,
      why: ['Stronger wording does not make a stronger idea.', 'A reason gives you a paragraph to write, and a condition shows judgment.', 'A vague thesis is still vague at the end.', 'A question hides the position.'] },
    { id: 'w7', skill: 'Planning', stem: 'With 5 minutes left, a writer has two body paragraphs and no conclusion. What is the best use of the time?', choices: ['Start a third body paragraph.', 'Rewrite the introduction from the beginning.', 'Write a two-sentence conclusion, then proofread.', 'Count the words.'], answer: 2,
      why: ['It would likely be left unfinished, and the essay still would not end.', 'This spends all the time on a part that already works.', 'The essay gets an ending and the obvious slips get fixed.', 'The essay is not scored on a word count.'] },
  ] as Module['questions']).map(q => ({ ...q, passage: <Prompt /> })),
}
