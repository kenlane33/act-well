import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Hero, restAnim } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { M, Move, Sign, Tablet } from '../engine/toon'
import type { Module, PlayProps } from '../lesson/types'
import { Chips, Help, Say, Scene, Tally, type Note } from '../lesson/ui'

/* ---------- Chamber 1: stones that only stand when they hold a complete thought ---------- */
const STONES: { parts: string[][]; ok: (v: string[]) => boolean; why: (v: string[]) => string }[] = [
  { parts: [['Miso'], ['leapt']], ok: () => true, why: () => 'Two words, and it stands. Length has nothing to do with it.' },
  { parts: [['Because', ''], ['the river'], ['froze', '']], ok: v => !v[0] && !!v[2],
    why: v => !v[2] ? 'The river did what? Without a verb there is no thought to finish.' : v[0] ? '“Because” makes you wait for the rest. It leans on a sentence that is not there.' : 'Subject, verb, finished thought. It stands.' },
  { parts: [['The temple'], ['that', ''], ['glows', ''], ['at midnight']], ok: v => !v[1] && !!v[2],
    why: v => !v[2] ? 'Nothing happens in this one now. The verb is gone.' : v[1] ? '“That” turns “glows” into a description, so the temple still has no verb of its own.' : 'Now “glows” is the main verb. It stands.' },
  { parts: [['The gray fox'], ['running', 'ran'], ['through the snow']], ok: v => v[1] === 'ran',
    why: v => v[1] === 'ran' ? '“Ran” is a true verb. It stands.' : 'An -ing word alone cannot be the main verb. “Running” only describes the fox.' },
]
function Stones({ theme, solved, solve }: PlayProps) {
  const [v, setV] = useState(STONES.map(s => s.parts.map(p => p[0])))
  const [last, setLast] = useState<number | null>(null)
  const ok = STONES.map((s, i) => s.ok(v[i]))
  const n = ok.filter(Boolean).length
  useEffect(() => { if (n === STONES.length && !solved) solve() }, [n, solved, solve])
  const flip = (i: number, j: number) => {
    const p = STONES[i].parts[j]
    if (p.length < 2) return
    const w = v.map(r => [...r]); w[i][j] = p[(p.indexOf(w[i][j]) + 1) % p.length]
    setV(w); setLast(i); sfx(STONES[i].ok(w[i]) ? 'good' : 'place')
  }
  return (
    <>
      <Scene theme={theme} at={[0, 4, 12.5]} look={[0, 3.3, 0]} wide={11.5} burst={solved ? 1 : 0} burstAt={[0, 3, 0]}>
        {STONES.map((s, i) => {
          const widths = s.parts.map((p, j) => Math.max(1.1, (v[i][j] || p[0]).length * 0.21 + 0.5))
          const total = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * 0.08
          let x = -total / 2
          return (
            <Move key={i} p={[ok[i] ? 0 : 0.25, 5.9 - i * 1.45, ok[i] ? 0.4 : 0]} r={[0, 0, ok[i] ? 0 : (i % 2 ? 0.16 : -0.16)]} k={5}>
              {s.parts.map((p, j) => {
                const w = widths[j], cx = x + w / 2; x += w + 0.08
                const gone = !v[i][j]
                return (
                  <Move key={j} p={[cx, gone ? -0.32 : 0, gone ? -0.35 : 0]} from={[cx, 0, 0]} s={gone ? 0.72 : 1}>
                    <Tablet text={v[i][j] || p[0]} w={w} h={0.92} max={0.46} c={gone ? '#5b5560' : ok[i] ? theme.accent : p.length > 1 ? '#a8664f' : '#84776f'} ink={gone ? '#9b929c' : ok[i] ? '#22301f' : undefined}
                      onClick={p.length > 1 ? e => { e.stopPropagation(); flip(i, j) } : undefined} />
                  </Move>
                )
              })}
            </Move>
          )
        })}
      </Scene>
      <p>Each stone stands only if its words make a complete sentence. Tap a rust-colored word to remove it, restore it or change it.</p>
      {STONES.map((s, i) => (
        <div key={i} className={'line' + (ok[i] ? ' ok' : '')}>
          {s.parts.map((p, j) => p.length > 1
            ? <button key={j} className={'word' + (v[i][j] ? '' : ' off')} onClick={() => flip(i, j)} aria-label={(v[i][j] ? 'Change ' : 'Restore ') + (v[i][j] || p[0])}>{v[i][j] || p[0]}</button>
            : <span key={j}>{p[0]}</span>)}
        </div>
      ))}
      <Say note={last === null ? { t: 'One stone already stands. What does it have that the others lack?', k: 'hint' } : { t: STONES[last].why(v[last]), k: ok[last] ? 'good' : 'bad' }} /><Help k="stand" off={solved} />
      <Tally have={n} of={4} what="stones standing" />
    </>
  )
}

/* ---------- Chambers 2 and 3: a bridge whose joint is punctuation ---------- */
interface Joint { v: string; t: string; holds: boolean; why: string }
interface Span { left: string; right: string; weak?: 'left' | 'right'; joints: Joint[] }

function Crossing({ span, joint, go, theme, onEnd }: { span: Span; joint: Joint | null; go: number; theme: PlayProps['theme']; onEnd: () => void }) {
  const cat = useRef<THREE.Group>(null!), stone = useRef<THREE.Group>(null!), splash = useRef<THREE.Mesh>(null!)
  const anim = useRef(restAnim()), t = useRef(-1), fired = useRef(false)
  const end = useRef(onEnd); end.current = onEnd
  useEffect(() => { if (go) { t.current = 0; fired.current = false } }, [go])
  useFrame((_, dt) => {
    const c = cat.current, s = stone.current
    if (t.current < 0) { c.position.set(-5.4, 1.5, 0); s.position.y = 1.2; s.rotation.z = 0; splash.current.visible = false; anim.current.speed = 0; anim.current.air = false; return }
    t.current += Math.min(dt, 0.05)
    const T = t.current, holds = !!joint?.holds
    const x = -5.4 + T * 3.6
    if (holds || x < 0) {
      c.position.set(Math.min(5.4, x), 1.5, 0); anim.current.speed = x < 5.4 ? 6 : 0; anim.current.cheer = x >= 5.4
      if (x >= 5.4 && !fired.current) { fired.current = true; end.current() }
    } else {
      const f = T - 1.5
      if (f < 0.05) sfx('bad')
      s.position.y = 1.2 - f * f * 9; s.rotation.z = f * 2.4
      c.position.set(0, Math.max(-3.4, 1.5 + f * 1.5 - f * f * 9), 0); anim.current.air = true; anim.current.speed = 0
      splash.current.visible = f > 0.8; splash.current.scale.setScalar(1 + (f - 0.8) * 3)
      if (f > 1.3 && !fired.current) { fired.current = true; sfx('splash'); end.current() }
    }
    if (fired.current && T > (holds ? 4.4 : 3.1)) { t.current = -1; anim.current.cheer = false }
  })
  const slab = (text: string, k: number, weak: boolean) => (
    <group position={[k * 3.35, 1.2, 0]}>
      <M g="rbox" a={[5.3, 0.6, 2, 3, 0.12]} c={weak ? '#8d86b8' : '#7f8e6b'} op={weak ? 0.72 : 1} o={weak ? 0 : 0.04} />
      <Sign text={text} w={4.9} h={0.56} max={0.5} position={[0, 0.02, 1.02]} />
      {weak ? [-2, 2].map(x => <M key={x} g="cyl" a={[0.04, 0.04, 4, 6]} c="#d8d2ff" glow={1.1} p={[x, 2.2, -0.8]} />)
        : <M g="cyl" a={[0.55, 0.75, 4.4, 9]} c="#66745a" p={[k * 1, -2.5, 0]} o={0.04} flat />}
    </group>
  )
  return (
    <>
      <M g="circle" a={[8.5, 40]} c="#2fa7c4" p={[0, -3, 0]} r={[-Math.PI / 2, 0, 0]} />
      <M g="ring" a={[8.1, 8.4, 48]} c="#e9fbff" glow={1} p={[0, -2.98, 0]} r={[-Math.PI / 2, 0, 0]} />
      {slab(span.left, -1, span.weak === 'left')}{slab(span.right, 1, span.weak === 'right')}
      <group ref={stone} position={[0, 1.2, 0]}>
        <M g="rbox" a={[1.3, 0.72, 2.1, 3, 0.14]} c={theme.accent} o={0.045} />
        <Sign text={joint ? joint.t : '?'} w={1.24} h={0.7} max={joint && joint.t.length > 2 ? 0.36 : 0.95} c="#22301f" position={[0, 0.03, 1.07]} weight={900} edge={false} />
      </group>
      <group ref={cat} position={[-5.4, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}><Hero anim={anim} /></group>
      <mesh ref={splash} visible={false} position={[0, -2.9, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.6, 0.8, 32]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </>
  )
}
function Bridge({ spans, theme, solved, solve }: PlayProps & { spans: Span[] }) {
  const [r, setR] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const [tried, setTried] = useState<string[]>([])
  const [go, setGo] = useState(0), [busy, setBusy] = useState(false), [note, setNote] = useState<Note>(null)
  const span = spans[r], joint = span.joints.find(j => j.v === pick) ?? null
  const strong = span.joints.filter(j => j.holds), have = strong.filter(j => tried.includes(j.v)).length
  const end = () => {
    if (!joint) return
    setBusy(false)
    const t = tried.includes(joint.v) ? tried : [...tried, joint.v]
    setTried(t); setNote({ t: joint.why, k: joint.holds ? 'good' : 'bad' })
    if (joint.holds) sfx('good')
    if (strong.every(j => t.includes(j.v)) && r === spans.length - 1 && !solved) solve()
  }
  const more = have === strong.length && r < spans.length - 1
  return (
    <>
      <Scene theme={theme} disc={false} at={[0, 4.6, 14]} look={[0, 0.9, 0]} wide={14.5} burst={have} burstAt={[0, 2.6, 0]}>
        <Crossing key={r} span={span} joint={joint} go={go} theme={theme} onEnd={end} />
      </Scene>
      <div className="sentence"><span className={span.weak === 'left' ? 'lean' : ''}>{span.left}</span> <mark>{joint ? joint.t : '?'}</mark> <span className={span.weak === 'right' ? 'lean' : ''}>{span.right}</span></div>
      <Chips label="Choose a joint" value={pick} disabled={busy} done={tried.filter(t => span.joints.find(j => j.v === t)?.holds)} options={span.joints.map(j => ({ v: j.v, t: j.t }))}
        onPick={v => { setPick(v); setNote(null) }} />
      <button className="btn" disabled={!joint || busy} onClick={() => { setBusy(true); setGo(g => g + 1); setNote(null) }}>Send your cat across</button>
      <Say note={note ?? { t: r === 0 ? 'Which joints will bear weight? Make a guess, then test it.' : 'The slabs have swapped places. Do the same joints hold?', k: 'hint' }} /><Help k={spans === TWO_WHOLE ? 'joints' : 'lean'} at={r} off={have === strong.length} />
      <Tally have={have} of={strong.length} what={strong.length > 1 ? 'strong joints found' : 'strong joint found'} />
      {more && <button className="btn" onClick={() => { setR(r + 1); setPick(null); setTried([]); setNote(null) }}>Swap the slabs</button>}
    </>
  )
}
const TWO_WHOLE: Span[] = [{ left: 'The moon rose', right: 'the gates opened', joints: [
  { v: 'none', t: '(nothing)', holds: false, why: 'A run-on. Two complete sentences crash together with nothing between them.' },
  { v: ',', t: ',', holds: false, why: 'A comma splice, the most tested error in this section. A lone comma is too weak for two complete sentences.' },
  { v: '.', t: '.', holds: true, why: 'A period (with a capital T after it) gives each sentence its own ground.' },
  { v: ';', t: ';', holds: true, why: 'A semicolon does the same job as a period. It needs a complete sentence on both sides.' },
  { v: ', and', t: ', and', holds: true, why: 'Comma plus a FANBOYS word (for, and, nor, but, or, yet, so). Together they hold; the comma alone does not.' },
  { v: ', however,', t: ', however,', holds: false, why: '“However” feels strong, but it is not a FANBOYS word. This is still a comma splice.' },
  { v: '; however,', t: '; however,', holds: true, why: 'Here the semicolon does the joining and “however” just adds meaning.' },
] }]
const ONE_LEANS: Span[] = [
  { left: 'Although the moon rose', right: 'the gates stayed shut', weak: 'left', joints: [
    { v: '.', t: '.', holds: false, why: '“Although the moon rose.” is a fragment. It cannot stand on its own side of a period.' },
    { v: ';', t: ';', holds: false, why: 'Semicolons need a complete sentence on both sides. The left slab is not one.' },
    { v: ',', t: ',', holds: true, why: 'When the leaning part comes first, a comma is exactly enough.' },
    { v: ', but', t: ', but', holds: false, why: '“Although” already shows contrast. Adding “but” doubles it and leaves the sentence broken.' },
  ] },
  { left: 'The gates stayed shut', right: 'because the moon hid', weak: 'right', joints: [
    { v: ';', t: ';', holds: false, why: '“Because the moon hid” is not complete, so a semicolon fails here too.' },
    { v: '.', t: '.', holds: false, why: '“Because the moon hid.” would be a fragment.' },
    { v: 'none', t: '(nothing)', holds: true, why: 'When the leaning part comes second, it usually rests on the sentence with no punctuation at all.' },
  ] },
]

/* ---------- Chamber 4: put commas round the part that lifts out ---------- */
const WORDS = ['The', 'guardian', 'a', 'blue-eyed', 'Siamese', 'opened', 'the', 'gate']
function Lift({ theme, solved, solve }: PlayProps) {
  const [gaps, setGaps] = useState<number[]>([])
  const [up, setUp] = useState(false), [first, setFirst] = useState(false), [note, setNote] = useState<Note>(null)
  const [a, b] = [...gaps].sort((x, y) => x - y)
  const right = a === 2 && b === 5
  const words = first ? ['Cats', 'that', 'skip', 'breakfast', 'grow', 'cranky'] : WORDS
  const lifted = (i: number) => up && (first ? i >= 1 && i <= 3 : i >= a && i < b)
  const width = (w: string) => w.length * 0.2 + 0.5
  const kept = words.map((_, i) => i).filter(i => !lifted(i)), out = words.map((_, i) => i).filter(lifted)
  const place = (idx: number[]) => {
    const tot = idx.reduce((s, i) => s + width(words[i]) + 0.12, -0.12); let x = -tot / 2
    return Object.fromEntries(idx.map(i => { const c = x + width(words[i]) / 2; x += width(words[i]) + 0.12; return [i, c] }))
  }
  const X = { ...place(up ? kept : words.map((_, i) => i)), ...(up ? place(out) : {}) }
  const toggle = (g: number) => {
    setUp(false); setNote(null); sfx('place')
    setGaps(s => s.includes(g) ? s.filter(x => x !== g) : s.length < 2 ? [...s, g] : [s[1], g])
  }
  const lift = () => {
    setUp(true)
    const left = WORDS.filter((_, i) => i < a || i >= b).join(' ')
    if (right) { sfx('good'); setNote({ t: <>What stays behind: “{left}.” Still a full sentence, and the same meaning. The commas are in the right place.</>, k: 'good' }) }
    else { sfx('bad'); setNote({ t: <>What stays behind: “{left}.” You left part of the extra phrase behind, or took something the sentence needs. Move a comma and lift again.</>, k: 'bad' }) }
  }
  return (
    <>
      <Scene theme={theme} at={[0, 3.6, 12.5]} look={[0, 2.5, 0]} wide={15.5} burst={(solved ? 1 : 0) + (first ? 1 : 0)} burstAt={[0, 3, 0]}>
        {words.map((w, i) => (
          <Move key={first + w + i} p={[X[i] ?? 0, lifted(i) ? 4.3 : 1.6, lifted(i) ? 0.4 : 0]} k={4.5}>
            <Tablet text={w} w={width(w)} h={0.85} max={0.44} c={lifted(i) ? theme.accent : '#7f8e6b'} ink={lifted(i) ? '#22301f' : undefined} />
            {!first && gaps.includes(i + 1) && !up && <M g="ball" a={[0.13, 12, 10]} c="#ffd257" glow={1.5} p={[width(w) / 2 + 0.06, -0.5, 0.3]} />}
            {!first && gaps.includes(i + 1) && !up && <Sign text="," w={0.6} h={1} max={1.5} c="#ffd257" weight={900} position={[width(w) / 2 + 0.06, -0.15, 0.4]} />}
          </Move>
        ))}
        {[-1, 1].map(k => <M key={k} g="cyl" a={[0.22, 0.3, 5.4, 8]} c={theme.rim} p={[k * 6.6, 2.6, -0.7]} o={0.03} flat />)}
        <M a={[13.8, 0.35, 0.5]} c={theme.rim} p={[0, 5.4, -0.7]} o={0.03} />
        <group position={[-4.4, 0, 1.8]} rotation={[0, 0.6, 0]}><Hero /></group>
      </Scene>
      {!first ? (
        <>
          <p>One phrase here is extra. Tap the gaps between words to place two commas around it, then pull the lever to lift it out.</p>
          <div className="gapline">
            {WORDS.map((w, i) => <span key={i}>{w}{i < WORDS.length - 1 && <button className={'gap' + (gaps.includes(i + 1) ? ' on' : '')} aria-pressed={gaps.includes(i + 1)} aria-label={`Comma after ${w}`} onClick={() => toggle(i + 1)}>{gaps.includes(i + 1) ? ',' : ''}</button>}</span>)}
          </div>
          <button className="btn" disabled={gaps.length < 2 || up} onClick={lift}>Lift it out</button>
          <Say note={note ?? { t: 'Extra information comes with two commas, one on each side, like a pair of handles.', k: 'hint' }} /><Help k="lift" off={up && right} />
          {up && right && <button className="btn" onClick={() => { setFirst(true); setUp(false); setNote(null) }}>Try a trickier sentence</button>}
        </>
      ) : (
        <>
          <div className="sentence">Cats <mark>that skip breakfast</mark> grow cranky.</div>
          <button className="btn quiet" disabled={up} onClick={() => { setUp(true); sfx('place') }}>Lift out the marked words</button>
          {up && <p>What stays behind: “Cats grow cranky.” Is that what the sentence meant?</p>}
          <Chips label="So the marked words need" options={[{ v: 'two', t: 'Two commas' }, { v: 'one', t: 'One comma' }, { v: 'zero', t: 'No commas' }]} onPick={v => {
            if (v === 'zero') { sfx('good'); setNote({ t: 'Right. Lifting it changed which cats we mean, so the words are essential and take no commas.', k: 'good' }); if (!solved) solve() }
            else { sfx('bad'); setNote({ t: v === 'one' ? 'One comma would split the subject “cats” from its verb. A single comma can never do that job.' : 'Commas would say the words are removable. But without them, the sentence blames every cat.', k: 'bad' }) }
          }} />
          <Say note={note} /><Help k="lift" at={1} off={solved} />
        </>
      )}
    </>
  )
}

export const english: Module = {
  id: 'english', section: 'English', shrine: 'Clausebridge Shrine', topic: 'where sentences begin, end and join',
  guide: { name: 'Sable', coat: 'seal' },
  greeting: 'My bridges are built of sentences. Some joints hold and some drop you in the river. Learn to tell which before you step.',
  boss: { id: 'splicer', name: 'The Splicer', taunt: 'I fuse what should be parted, and all I need is one small comma.' },
  relic: { name: 'Keystone Semicolon', gives: 'It mends the broken bridge in the west.', how: 'Walk across to Comma Isle and see what is there.' },
  theme: { top: '#3f9ee8', low: '#d8f3e6', ground: '#8cc56a', rim: '#7d8a74', accent: '#b9f26b' },
  format: 'ACT English: 50 questions in 35 minutes, about 42 seconds each.', pace: 42,
  steps: [
    { id: 'stand', name: 'Standing Stones', hook: 'Why does a two-word stone stand while longer ones fall over?', Play: Stones,
      rule: { title: 'A sentence needs three things', body: 'A subject, a main verb, and nothing at the front that leaves you waiting. Words like because, although, when, that and which make a clause lean on something else. An -ing word alone is never the main verb.',
        example: 'If a choice begins with “because” or its only verb ends in -ing, check that a complete sentence is attached to it.', trap: 'Judging by length. “Miso leapt.” is complete. A twenty-word fragment is still a fragment.' } },
    { id: 'joints', name: 'The Joint Test', hook: 'Two complete sentences meet at a gap. Which marks can hold them together?', Play: p => <Bridge {...p} spans={TWO_WHOLE} />,
      rule: { title: 'Joining two complete sentences', body: 'Use a period, a semicolon, or a comma with a FANBOYS word. A comma by itself is not strong enough, and neither is “however” between two commas.',
        example: 'If two choices differ only by a period and a semicolon in the same spot, they do the same job, so neither one can be the single right answer.', trap: 'However, therefore and moreover sound like joiners. They are not. They need a semicolon or period before them.' } },
    { id: 'lean', name: 'The Leaning Slab', hook: 'One slab now hangs from chains because it cannot stand alone. What joint does it need?', Play: p => <Bridge {...p} spans={ONE_LEANS} />,
      rule: { title: 'When one side leans', body: 'Leaning part first: use a comma. Leaning part second: usually nothing. Never a period or semicolon, because those demand a complete sentence on both sides.',
        example: '“Although it rained, we played.” but “We played although it rained.”', trap: 'Doubling up. “Although it rained, but we played” uses two joining words where one will do.' } },
    { id: 'lift', name: 'The Lifting Phrase', hook: 'How do you know where a pair of commas goes, without trusting your ear?', Play: Lift,
      rule: { title: 'The lift-out test', body: 'If you can lift a phrase out and still have the same sentence, put commas on both sides of it. If lifting it changes the meaning, use none.',
        example: 'When a phrase opens with a comma, look for its partner. The two marks must match: two commas, two dashes or two parentheses.', trap: 'One lonely comma between a subject and its verb. It is always wrong.' } },
  ],
  questions: [
    { id: 'e1', skill: 'Comma splices', stem: <>The lighthouse had been empty for years, <u>nobody</u> in the village remembered its keeper.</>, choices: ['NO CHANGE', 'years; nobody', 'years nobody', 'years, therefore nobody'], answer: 1,
      why: ['Both halves are complete sentences, and a comma alone cannot join them.', 'A semicolon can stand between two complete sentences.', 'With no mark at all, this is a run-on.', '“Therefore” is not a FANBOYS word, so this is still a comma splice.'] },
    { id: 'e2', skill: 'Fragments', stem: <><u>Because the tide had already covered the path.</u> The hikers waited on the rocks until morning.</>, choices: ['NO CHANGE', 'Because the tide had already covered the path; the', 'Because the tide had already covered the path, the', 'Because the tide had already covered the path the'], answer: 2,
      why: ['“Because…path” leans on something else, so it cannot be its own sentence.', 'A semicolon needs a complete sentence on both sides. The first half is not one.', 'The leaning clause comes first, so a comma attaches it to the main sentence.', 'An opening clause like this needs a comma to show where the main sentence begins.'] },
    { id: 'e3', skill: 'Extra information', stem: <>Mae Jemison, <u>a physician and engineer</u> became the first African American woman to travel in space.</>, choices: ['NO CHANGE', 'a physician, and engineer', 'a physician and engineer;', 'a physician and engineer,'], answer: 3,
      why: ['The phrase opens with a comma but never closes. It needs its partner.', 'This adds a comma inside the phrase and still leaves the end open.', 'A semicolon would leave “Mae Jemison, a physician and engineer” standing alone as a fragment.', 'Lift the phrase out: “Mae Jemison became the first…” works, so it needs a comma on each side.'] },
    { id: 'e4', skill: 'Main verbs', stem: <>The archivist, who had spent a decade restoring the maps, <u>displaying</u> them at last in the town hall.</>, choices: ['NO CHANGE', 'displayed', 'and displaying', 'which displayed'], answer: 1,
      why: ['“Displaying” is not a main verb, so the archivist never does anything.', 'Lift out the middle: “The archivist displayed them at last.” Subject and verb, complete.', 'This still has no main verb.', '“Which” starts another description and leaves the sentence unfinished.'] },
    { id: 'e5', skill: 'Joining words', stem: <>The recipe calls for saffron<u>, however,</u> turmeric gives the rice a similar color at a lower price.</>, choices: ['NO CHANGE', ', however', '; however,', ' however,'], answer: 2,
      why: ['“However” between commas does not join two complete sentences.', 'Still a comma splice, now missing a comma after “however” too.', 'The semicolon joins the sentences and “however,” introduces the second one.', 'With nothing before “however,” the two sentences run together.'] },
    { id: 'e6', skill: 'Essential phrases', stem: <>Students <u>who sleep at least eight hours</u> tend to remember more of what they studied.</>, choices: ['NO CHANGE', ', who sleep at least eight hours,', ', who sleep at least eight hours', 'who sleep at least eight hours,'], answer: 0,
      why: ['Lift the phrase out and the sentence is about all students. The phrase is essential, so it takes no commas.', 'Commas would mark the phrase as removable, but removing it changes who is meant.', 'One comma opens a phrase that never closes.', 'This lone comma splits the subject from its verb.'] },
    { id: 'e7', skill: 'Leaning clauses', stem: <>The orchestra rehearsed twice a day<u>; because</u> the new hall had an unfamiliar echo.</>, choices: ['NO CHANGE', '. Because', ' because', '; and because'], answer: 2,
      why: ['The part after the semicolon is not a complete sentence.', 'This creates a fragment: “Because the new hall had an unfamiliar echo.”', 'The leaning clause comes second, so it attaches with no punctuation.', 'Adding “and” does not make the second half complete.'] },
  ],
}
