// Everything the festival games ask. Games that use numbers make them up fresh each time.

/** The first option is always the right one here. Games shuffle before showing. */
export interface Ask { ask: string; opts: string[]; why: string }
export interface Sort { pens: { name: string; clue: string }[]; intro: string; items: [text: string, pen: number, why: string][] }
export interface Match { title: string; pairs: [a: string, b: string, why: string][] }
export interface Bug { text: string; bad: string | null; fix: string; why: string }
export interface Order { ask: string; items: { label: string; text?: string }[]; why: string }

export type Rnd = () => number
export const shuffle = <T,>(a: readonly T[], r: Rnd = Math.random) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
const int = (r: Rnd, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const from = <T,>(r: Rnd, a: readonly T[]) => a[Math.floor(r() * a.length)]
const sg = (n: number) => String(n).replace('-', '−')
/** Keeps the right answer first and drops wrong ones that happen to match it or each other. */
const three = (right: number, wrong: number[], show: (n: number) => string = sg) => {
  const out = [show(right)]
  for (const w of [...wrong, right + 1, right - 1, right + 2]) if (out.length < 3 && !out.includes(show(w))) out.push(show(w))
  return out
}

/* ---- Fish Rain: quick math with real traps ---- */
export const RAIN: ((r: Rnd) => Ask)[] = [
  r => { const p = from(r, [10, 20, 25, 30, 40, 75]), n = int(r, 2, 12) * 20, v = n * p / 100; return { ask: `${p}% of ${n}`, opts: three(v, [n - v, v / 10, v + 10]), why: `${p}% is ${p / 100}, and ${p / 100} × ${n} = ${v}.` } },
  r => { const a = int(r, 2, 9), b = int(r, 2, 9); return { ask: `−${a} × −${b}`, opts: three(a * b, [-a * b, -(a + b)]), why: `Two negatives multiplied make a positive: ${a * b}.` } },
  r => { const a = int(r, 2, 9), b = int(r, 3, 12); return { ask: `${a} − (−${b})`, opts: three(a + b, [a - b, -(a + b)]), why: `Taking away a negative adds it: ${a} + ${b} = ${a + b}.` } },
  r => { const a = int(r, 2, 5), b = int(r, 2, 5), c = b === a ? b + 1 : b; return { ask: `x${sup(a)} · x${sup(c)}`, opts: [`x${sup(a + c)}`, `x${sup(a * c)}`, `2x${sup(a + c)}`], why: `Multiplying the same base adds the exponents: ${a} + ${c} = ${a + c}.` } },
  r => { const a = int(r, 2, 5), b = int(r, 3, 5); return { ask: `(x${sup(a)})${sup(b)}`, opts: [`x${sup(a * b)}`, `x${sup(a + b)}`, `${b}x${sup(a)}`], why: `A power of a power multiplies: ${a} × ${b} = ${a * b}.` } },
  r => { const x = int(r, 2, 9), a = int(r, 2, 6), b = int(r, 1, 12); return { ask: `Solve ${a}x + ${b} = ${a * x + b}`, opts: three(x, [a * x, x + b, x + 2]), why: `Take ${b} from both sides to get ${a * x}, then divide by ${a}: x = ${x}.` } },
  r => { const m = from(r, [-4, -3, -2, 2, 3, 4]), d = int(r, 1, 4), x = int(r, 0, 4), y = int(r, 0, 6); return { ask: `Slope from (${x}, ${y}) to (${x + d}, ${sg(y + m * d)})`, opts: three(m, [-m, m * d === m ? m + 3 : m * d]), why: `It ${m > 0 ? 'climbs' : 'falls'} ${Math.abs(m * d)} over ${d}, so the slope is ${sg(m)}.` } },
  r => { const n = int(r, 6, 15); return { ask: `√${n * n}`, opts: three(n, [n + 2, n - 1]), why: `${n} × ${n} = ${n * n}.` } },
  r => { const a = int(r, 2, 6), b = int(r, 2, 6); return { ask: `Which equals ${a}(x − ${b})?`, opts: [`${a}x − ${a * b}`, `${a}x − ${b}`, `${a}x + ${a * b}`], why: `The ${a} multiplies both parts: ${a}x and −${a * b}.` } },
  r => { const [a, b, c] = from(r, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]); return { ask: `Legs ${a} and ${b}. Hypotenuse?`, opts: three(c, [a + b, c + 1]), why: `${a}² + ${b}² = ${c * c}, and √${c * c} = ${c}.` } },
  r => { const n = int(r, 3, 8), a = int(r, 1, 6); return { ask: `f(x) = x² − ${a}. Find f(−${n})`, opts: three(n * n - a, [-n * n - a, n * n + a]), why: `(−${n})² is ${n * n}, and ${n * n} − ${a} = ${sg(n * n - a)}.` } },
  r => { const a = int(r, 2, 8), b = int(r, 2, 8), c = int(r, 2, 8), t = 3 * int(r, 6, 10); const d = t - a - b; return d > 0 && d !== c ? { ask: `Mean of ${a}, ${b} and ${d}`, opts: three(t / 3, [t, t / 3 + 2, t / 2]), why: `They add to ${t}, and ${t} ÷ 3 = ${t / 3}.` } : { ask: 'Mean of 4, 6 and 11', opts: ['7', '6', '21'], why: 'They add to 21, and 21 ÷ 3 = 7. The 6 is the median.' } },
  r => { const u = from(r, [40, 60, 80, 120]), p = from(r, [10, 25, 50]); return { ask: `${u} raised by ${p}%`, opts: three(u * (100 + p) / 100, [u + p, u * (100 - p) / 100, u + p + 5]), why: `${p}% of ${u} is ${u * p / 100}, so the new amount is ${u * (100 + p) / 100}.` } },
  r => { const k = int(r, 2, 9), n = int(r, 2, 5); return { ask: `Solve −${n}x < ${n * k}`, opts: [`x > −${k}`, `x < −${k}`, `x > ${k}`], why: `Dividing by −${n} flips the sign: x > −${k}.` } },
]
function sup(n: number) { return String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') }

/* ---- Rooftop Run: leap to the words that finish the sentence ---- */
export const ROOF: Ask[] = [
  { ask: 'The cat licked ___ paw.', opts: ['its', 'it’s', 'its’'], why: '“Its” shows owning. “It’s” always means “it is.”' },
  { ask: '___ going to rain by noon.', opts: ['It’s', 'Its', 'Its’'], why: '“It is going to rain,” so the apostrophe is needed.' },
  { ask: 'The twins left ___ boots outside.', opts: ['their', 'there', 'they’re'], why: '“Their” shows owning. “There” is a place, and “they’re” means “they are.”' },
  { ask: 'She runs faster ___ her brother.', opts: ['than', 'then', 'as'], why: '“Than” compares. “Then” tells you when.' },
  { ask: 'Each of the kittens ___ a name.', opts: ['has', 'have', 'are having'], why: '“Each” is the subject, and it is singular.' },
  { ask: 'The box of nails ___ heavy.', opts: ['is', 'are', 'were'], why: 'The box is heavy. “Of nails” only describes it.' },
  { ask: 'Mina and Raj ___ early.', opts: ['were', 'was', 'is'], why: 'Two people joined by “and” are plural.' },
  { ask: 'The noise ___ me awake last night.', opts: ['kept', 'keeps', 'will keep'], why: '“Last night” calls for the past tense.' },
  { ask: 'He is the painter ___ work I admire.', opts: ['whose', 'who’s', 'whom'], why: '“Whose” shows owning. “Who’s” means “who is.”' },
  { ask: 'To ___ did you send the letter?', opts: ['whom', 'who', 'whose'], why: 'You sent it to them, and “whom” matches “them.”' },
  { ask: 'I was ___ tired to argue.', opts: ['too', 'to', 'two'], why: '“Too” means “more than enough.”' },
  { ask: 'The rain ___ the game, so we went home.', opts: ['affected', 'effected', 'effect'], why: '“Affect” is nearly always the verb. “Effect” is usually the result.' },
  { ask: 'I like tea[ ]my sister likes coffee.', opts: ['; ', ', ', ' '], why: 'Two complete sentences need more than a comma.' },
  { ask: 'After the bell rang[ ]we ran.', opts: [', ', '; ', ': '], why: 'The first part leans on the second, so it takes a comma.' },
  { ask: 'Pack three things[ ]rope, water and a map.', opts: [': ', '; ', ' '], why: 'A complete sentence comes before the list, so a colon announces it.' },
  { ask: 'My uncle, a baker[ ]wakes at four.', opts: [', ', ' ', '; '], why: 'The extra phrase opened with a comma, so it closes with one.' },
  { ask: 'The shop was shut[ ]so we left.', opts: [', ', '; ', ' '], why: 'Comma plus “so” joins two complete sentences.' },
  { ask: 'Books that make me laugh[ ]are the best.', opts: [' ', ', ', '; '], why: 'No comma belongs between a subject and its verb.' },
  { ask: 'It was late. ___, nobody was tired.', opts: ['However', 'Therefore', 'For example'], why: 'Staying awake is a surprise, so you need a contrast.' },
  { ask: 'The road flooded. ___, school was closed.', opts: ['As a result', 'However', 'Similarly'], why: 'The flood caused the closing.' },
  { ask: 'Some birds cannot fly. ___, penguins swim instead.', opts: ['For instance', 'Therefore', 'Nevertheless'], why: 'Penguins are an example of birds that cannot fly.' },
  { ask: 'She likes reading, painting and ___.', opts: ['cooking', 'to cook', 'she cooks'], why: 'Every item in the list should have the same form.' },
  { ask: 'The team won ___ final game.', opts: ['its', 'their’s', 'it’s'], why: 'One team, so “its.” “Their’s” is not a word.' },
  { ask: 'Neither the dogs nor the cat ___ hungry.', opts: ['is', 'are', 'were'], why: 'With “neither … nor,” the nearer subject decides: the cat.' },
  { ask: 'By the time we arrived, the show ___.', opts: ['had ended', 'has ended', 'ends'], why: 'It ended before another past event, so “had ended.”' },
  { ask: 'The ___ hats were all red. (many children)', opts: ['children’s', 'childrens’', 'childrens'], why: '“Children” is already plural, so add ’s.' },
  { ask: 'He could ___ won if he had started sooner.', opts: ['have', 'of', 'had'], why: '“Could’ve” sounds like “could of,” but it is “could have.”' },
  { ask: 'Give the map to Ana and ___.', opts: ['me', 'I', 'myself'], why: 'Take Ana away: “Give the map to me.”' },
  { ask: 'There ___ two reasons to stay.', opts: ['are', 'is', 'was'], why: 'The subject comes after the verb: two reasons are.' },
  { ask: '___ the wind was cold, we kept walking.', opts: ['Although', 'Because', 'So'], why: 'Walking on is a surprise, so “although” shows the contrast.' },
]

/* ---- Kitten Herding: sort each kitten into the right pen ---- */
export const HERD: Sort[] = [
  { intro: 'Every kitten carries some words. Is it a whole sentence, a piece of one, or two jammed together?', pens: [{ name: 'Whole', clue: 'one complete sentence' }, { name: 'Piece', clue: 'cannot stand alone' }, { name: 'Jammed', clue: 'two with nothing proper between' }], items: [
    ['The bell rang.', 0, 'It has a subject and a verb, and it leans on nothing.'], ['Because the bell rang.', 1, '“Because” leaves you waiting for the rest.'], ['The bell rang, we ran.', 2, 'Two sentences with only a comma between them.'],
    ['Running down the hill.', 1, 'Nobody is named, and “running” alone is not a full verb.'], ['Stop!', 0, 'A command counts. The subject, “you,” is understood.'], ['It snowed all night the roads closed.', 2, 'Two sentences with nothing between them.'],
    ['The man who lives next door.', 1, 'What did the man do? The main verb is missing.'], ['When it rains, the frogs sing.', 0, 'The leaning part is followed by a complete sentence.'], ['I called, nobody answered.', 2, 'A comma alone cannot join two sentences.'],
    ['Although she was tired.', 1, '“Although” needs a second half.'], ['He paused, and then he smiled.', 0, 'Comma plus “and” joins the two parts properly.'], ['The soup is hot be careful.', 2, 'Two sentences with nothing between them.'],
    ['After lunch, on the porch.', 1, 'There is no subject and no verb.'], ['Cats sleep; dogs guard.', 0, 'A semicolon joins two complete sentences.'] ] },
  { intro: 'An experiment on plants is running. Each kitten carries one part of it. What part does it play?', pens: [{ name: 'Changed', clue: 'what the scientist sets' }, { name: 'Measured', clue: 'the result' }, { name: 'Kept same', clue: 'so the test is fair' }], items: [
    ['Hours of light: 2, 4, 6 or 8', 0, 'It was set on purpose at four levels.'], ['Height after 3 weeks', 1, 'It is read off at the end.'], ['Every pot holds 1 kg of soil', 2, 'The same in every pot.'],
    ['Number of new leaves', 1, 'They are counted to see what happened.'], ['All seeds are one kind', 2, 'Different seeds would confuse the result.'], ['Which lamp each pot gets', 0, 'The scientist decides this.'],
    ['Each gets 50 mL of water', 2, 'The same in every pot.'], ['Mass of the roots', 1, 'It is weighed at the end.'], ['Room stays at 21°C', 2, 'Heat must not change along with the light.'],
    ['Light switched off at 2, 4, 6 or 8 h', 0, 'This is how the light is varied.'], ['Color of the leaves, scored 1 to 5', 1, 'It is an outcome, scored by looking.'], ['All pots are the same size', 2, 'A bigger pot could help on its own.'] ] },
  { intro: 'A debate on whether schools should start later. Which job does each kitten’s sentence do?', pens: [{ name: 'Claim', clue: 'takes a side' }, { name: 'Evidence', clue: 'a fact that supports it' }, { name: 'Other side', clue: 'a view against it' }], items: [
    ['Schools should open at nine.', 0, 'It takes a side that you could argue with.'], ['One school that moved to nine saw fewer late arrivals.', 1, 'It is a fact you could check.'], ['Some parents need to be at work by eight.', 2, 'It is a reason against starting later.'],
    ['A later start is worth the trouble.', 0, 'It is a judgment, not a fact.'], ['In our survey, 7 in 10 students slept under eight hours.', 1, 'It is a number from a survey.'], ['Critics fear that sports would end after dark.', 2, 'It reports what opponents say.'],
    ['Sleep matters more than habit.', 0, 'It takes a position.'], ['Grades in first period rose by four points.', 1, 'It is a measured result.'], ['Bus companies say that new routes would cost more.', 2, 'It is a cost raised by the other side.'],
    ['The town ought to try it for a year.', 0, '“Ought to” marks a position.'], ['Nurses logged fewer morning headaches.', 1, 'It is an observation that was written down.'], ['Opponents argue that teens would just stay up later.', 2, 'It is the opposing argument.'] ] },
  { intro: 'Each kitten hums a line about the same small town. How does the writer feel about it?', pens: [{ name: 'Warm', clue: 'fond or admiring' }, { name: 'Neutral', clue: 'just the facts' }, { name: 'Cool', clue: 'doubtful or mocking' }], items: [
    ['The town has 2,100 residents.', 1, 'It is a plain number with no feeling in it.'], ['Even its rain seems polite.', 0, 'It is an affectionate exaggeration.'], ['Its “famous” museum is a shed.', 2, 'The quotation marks make fun of the word.'],
    ['The river runs along its east side.', 1, 'It only gives a location.'], ['Nobody here lets you eat alone.', 0, 'It praises how kind people are.'], ['The café is open whenever the owner remembers.', 2, 'It is a dry complaint.'],
    ['The mill closed in 1974.', 1, 'It is a date, with no judgment.'], ['I have never left without a jar of someone’s jam.', 0, 'It is a fond memory of generous people.'], ['The brochure promises nightlife. There is one streetlight.', 2, 'It sets the promise against the truth to mock it.'],
    ['Buses leave twice a day.', 1, 'It is a timetable fact.'], ['Its library is small and gloriously full.', 0, '“Gloriously” gives the feeling away.'], ['One supposes that somebody likes the statue.', 2, 'The writer clearly does not.'] ] },
  { intro: 'Every kitten carries a number or an expression. Is it below zero, between 0 and 1, or above 1?', pens: [{ name: 'Below 0', clue: 'negative' }, { name: '0 to 1', clue: 'a part of one whole' }, { name: 'Above 1', clue: 'more than one whole' }], items: [
    ['(−2)³', 0, 'Three negatives multiplied: −8.'], ['(−3)²', 2, 'Two negatives multiplied: 9.'], ['2⁻³', 1, 'A negative exponent means one over: 1/8.'], ['−3²', 0, 'Only the 3 is squared, so it is −9.'],
    ['√0.25', 1, '0.5 × 0.5 = 0.25, so it is 0.5.'], ['7/5', 2, 'The top is bigger: 1.4.'], ['35%', 1, '35% is 0.35.'], ['4 − 3 × 2', 0, 'Multiply first: 4 − 6 = −2.'],
    ['1/2 ÷ 1/4', 2, 'There are two quarters in a half: 2.'], ['3/4 × 2/3', 1, '6/12, or one half.'], ['250%', 2, '250% is 2.5.'], ['|−4|', 2, 'The distance from zero is 4.'], ['5 − |−7|', 0, '5 − 7 = −2.'] ] },
]

/* ---- Lantern Pairs: link two that mean the same ---- */
export const PAIRS: Match[] = [
  { title: 'Fractions, decimals and percents', pairs: [['1/4', '25%', 'One of four equal parts of 100 is 25.'], ['3/8', '0.375', '3 ÷ 8 = 0.375.'], ['0.6', '3/5', '6/10 is the same as 3/5.'], ['5%', '1/20', '5 out of 100 is 1 out of 20.'], ['1/3', '33.3…%', '100 ÷ 3 = 33.3…'], ['150%', '3/2', '1.5 is three halves.'], ['0.02', '2%', 'Two hundredths is 2%.'], ['7/10', '70%', '7 tenths is 70 hundredths.']] },
  { title: 'Same value, different form', pairs: [['x² − 9', '(x + 3)(x − 3)', 'The middle terms cancel in a difference of squares.'], ['(x + 3)²', 'x² + 6x + 9', 'The middle term is 2 · 3 · x.'], ['√50', '5√2', '50 = 25 · 2, and √25 is 5.'], ['8^(1/3)', '2', 'The cube root of 8 is 2.'], ['x⁶ ÷ x²', 'x⁴', 'Dividing subtracts the exponents.'], ['3⁰', '1', 'Anything but zero, to the power 0, is 1.'], ['2x + 6', '2(x + 3)', 'A 2 comes out of both terms.'], ['x⁻²', '1/x²', 'A negative exponent means one over.']] },
  { title: 'Words that test writers love', pairs: [['ambivalent', 'of two minds', '“Ambi-” means both.'], ['candid', 'frank and open', 'A candid photo is one nobody posed for.'], ['skeptical', 'doubtful', 'A skeptic wants to see proof.'], ['concede', 'admit', 'In an essay you concede a point, then answer it.'], ['novel', 'new', 'As an adjective, it means new.'], ['mundane', 'ordinary', 'It comes from the word for “world,” the everyday one.'], ['wry', 'drily funny', 'A wry smile is amused, and slightly crooked.'], ['refute', 'prove wrong', 'It is stronger than “deny.”'], ['subtle', 'easy to miss', 'A subtle change is not obvious.'], ['abundant', 'plentiful', 'There is plenty of it.']] },
  { title: 'Shapes and their formulas', pairs: [['Area of a circle', 'πr²', 'Area uses square units, so r is squared.'], ['Around a circle', '2πr', 'A length, so r is not squared.'], ['Area of a triangle', '½ · b · h', 'It is half of a rectangle.'], ['Volume of a cylinder', 'πr²h', 'The circle’s area times the height.'], ['Pythagoras', 'a² + b² = c²', 'c is the side across from the right angle.'], ['Slope', 'rise ÷ run', 'How far up for each step across.'], ['Angles of a triangle', '180° in all', 'True for every triangle.'], ['Angles on a line', 'x + y = 180°', 'Two angles that make a straight line.']] },
  { title: 'Triangles and trig', pairs: [['sin A', 'opposite ÷ hypotenuse', 'SOH.'], ['cos A', 'adjacent ÷ hypotenuse', 'CAH.'], ['tan A', 'opposite ÷ adjacent', 'TOA.'], ['sin 30°', '1/2', 'The short side of a 30-60-90 is half the longest.'], ['tan 45°', '1', 'The two legs are equal.'], ['sin² A + cos² A', 'always 1', 'It is Pythagoras on a hypotenuse of 1.'], ['45-45-90 sides', '1 : 1 : √2', 'Equal legs, then the diagonal.'], ['30-60-90 sides', '1 : √3 : 2', 'The longest is twice the shortest.']] },
  { title: 'Transitions and their jobs', pairs: [['however', 'turns against', 'It signals a contrast.'], ['therefore', 'gives the result', 'What came before caused it.'], ['for instance', 'gives an example', 'One case of the bigger idea.'], ['moreover', 'adds more', 'Another point on the same side.'], ['meanwhile', 'at the same time', 'It links two things in time.'], ['in other words', 'says it again', 'The same point, more clearly.'], ['similarly', 'finds a likeness', 'It compares two alike things.'], ['finally', 'marks the last step', 'It closes a sequence.']] },
]

/* ---- Moth Hunt: touch the word the moth has spoiled ---- */
export const HUNT: Bug[] = [
  { text: 'The basket of apples were too heavy to lift.', bad: 'were', fix: 'was', why: 'One basket was heavy.' },
  { text: 'Its raining, so take the umbrella.', bad: 'Its', fix: 'It’s', why: 'It is raining.' },
  { text: 'The dog wagged it’s tail at the door.', bad: 'it’s', fix: 'its', why: 'The tail belongs to the dog, so no apostrophe.' },
  { text: 'She sings beautiful in the choir.', bad: 'beautiful', fix: 'beautifully', why: 'It describes how she sings, so it needs -ly.' },
  { text: 'Yesterday the sailors mended the net and rows home.', bad: 'rows', fix: 'rowed', why: '“Yesterday” and “mended” are past, so “rowed.”' },
  { text: 'Him and Lucia built the raft together.', bad: 'Him', fix: 'He', why: 'He built it. Take Lucia away to hear it.' },
  { text: 'The three brother’s shared one bicycle.', bad: 'brother’s', fix: 'brothers', why: 'It is only a plural. Nobody owns anything yet.' },
  { text: 'This path is more steeper than the last one.', bad: 'more', fix: '(cut it)', why: '“Steeper” already means “more steep.”' },
  { text: 'We should of brought a second lantern.', bad: 'of', fix: 'have', why: 'It is “should have,” even if it sounds like “of.”' },
  { text: 'The committee gave there answer on Friday.', bad: 'there', fix: 'their', why: 'The answer belongs to them.' },
  { text: 'Neither of the doors were locked.', bad: 'were', fix: 'was', why: '“Neither” is singular: neither one was.' },
  { text: 'The storm had a strange affect on the clocks.', bad: 'affect', fix: 'effect', why: '“A strange effect” is a thing, so it is the noun.' },
  { text: 'He walked slow past the sleeping guard.', bad: 'slow', fix: 'slowly', why: 'It describes how he walked.' },
  { text: 'There’s four candles left in the drawer.', bad: 'There’s', fix: 'There are', why: 'Four candles are left.' },
  { text: 'The letter was sent to Omar and I.', bad: 'I', fix: 'me', why: 'It was sent to me.' },
  { text: 'The guide, along with two hikers, are missing.', bad: 'are', fix: 'is', why: 'The words between the commas do not change the subject: the guide is.' },
  { text: 'All students must bring their own pencils and there own lunch.', bad: 'there', fix: 'their', why: 'The lunch belongs to them.' },
  { text: 'I would rather read then watch the parade.', bad: 'then', fix: 'than', why: '“Than” compares two choices.' },
  { text: 'Who’s coat is hanging by the stove?', bad: 'Who’s', fix: 'Whose', why: '“Who is coat” makes no sense.' },
  { text: 'The bridge was built in 1902 and is rebuilt in 1950.', bad: 'is', fix: 'was', why: '1950 is past as well.' },
  { text: 'Of the two rivers, this one is the longest.', bad: 'longest', fix: 'longer', why: 'With only two things, use “longer.”' },
  { text: 'The news about the harbor were good.', bad: 'were', fix: 'was', why: '“News” ends in s, but it is singular.' },
  { text: 'My sister and her friends has a boat.', bad: 'has', fix: 'have', why: 'A sister and friends are plural.' },
  { text: 'The kittens slept while the wind blew.', bad: null, fix: '', why: 'Both verbs are past, and nothing is wrong.' },
  { text: 'Neither the captain nor the sailors were awake.', bad: null, fix: '', why: 'The nearer subject is “sailors,” so “were” is right.' },
  { text: 'The girls’ canoe drifted toward its dock.', bad: null, fix: '', why: 'Several girls own it, and “its” needs no apostrophe.' },
  { text: 'Whom did the mayor invite?', bad: null, fix: '', why: 'The mayor invited them, so “whom” is right.' },
  { text: 'One of the lamps is flickering.', bad: null, fix: '', why: 'One is flickering, so the verb is right.' },
]

/* ---- Stepping Stones: put them in order ---- */
const show = (n: number) => sg(Math.round(n * 1000) / 1000)
const VALUES: [string, number][] = [['1/2', .5], ['1/3', 1 / 3], ['2/3', 2 / 3], ['3/4', .75], ['1/4', .25], ['3/5', .6], ['2/5', .4], ['5/8', .625], ['7/8', .875], ['0.7', .7], ['0.45', .45], ['0.09', .09], ['55%', .55], ['8%', .08], ['80%', .8], ['0.3', .3], ['9/10', .9], ['1/5', .2]]
const SIGNED: [string, number][] = [['−2', -2], ['−1/2', -.5], ['−0.8', -.8], ['−3/2', -1.5], ['−√9', -3], ['0', 0], ['1/2', .5], ['|−1|', 1], ['(−2)²', 4], ['−2²', -4], ['√4', 2], ['−1.2', -1.2], ['2⁻¹ + 1', 1.5]]
const ROOTS: [string, number][] = [['√2', 1.414], ['√5', 2.236], ['√10', 3.162], ['√17', 4.123], ['√30', 5.477], ['π', 3.142], ['2√2', 2.828], ['7/2', 3.5], ['2.5', 2.5], ['5', 5], ['3√2', 4.243], ['11/6', 11 / 6]]
const SLOPES: [string, number][] = [['y = −3x + 5', -3], ['y = −x + 9', -1], ['y = 4', 0], ['y = x/2 − 6', .5], ['y = 2x − 7', 2], ['y = 5x', 5], ['y = −x/2 + 1', -.5]]
const rough = (l: string, v: number) => (/[√π]/.test(l) && !Number.isInteger(v)) || Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6
const ranked = (ask: string, pool: [string, number][], gap: number) => (r: Rnd): Order => {
  const out: [string, number][] = []
  for (const v of shuffle(pool, r)) if (out.length < 4 && out.every(o => Math.abs(o[1] - v[1]) >= gap)) out.push(v)
  out.sort((a, b) => a[1] - b[1])
  return { ask, items: out.map(([label]) => ({ label })), why: out.map(([l, v]) => l === show(v) ? l : `${l} ${l.startsWith('y') ? 'has slope' : rough(l, v) ? 'is about' : 'is'} ${show(v)}`).join('; ') + '.' }
}
const line = (ask: string, why: string, ...texts: string[]): Order => ({ ask, why, items: texts.map((text, i) => ({ label: ['Fern', 'Moon', 'Star', 'Shell'][i], text })) })
export const PATH_NUM = [ranked('Smallest to largest', VALUES, .07), ranked('Smallest to largest. Watch the signs.', SIGNED, .3), ranked('Smallest to largest. Guess the roots.', ROOTS, .25), ranked('Steepest fall to steepest climb', SLOPES, .5)]
export const PATH_TEXT: Order[] = [
  line('Put the paragraph in order.', '“These birds” needs the puffins first, “the burrow” needs the digging first, and “by then” comes last.', 'Every spring, puffins return to one small island.', 'These birds dig burrows in the soft cliff tops.', 'Inside the burrow, a single chick waits for fish.', 'By August it is ready, and the island falls silent again.'),
  line('Put the paragraph in order.', 'The problem comes before the first try, the failure before the fix, and the result last.', 'The bakery’s bread kept burning on one side.', 'At first, Ines blamed the flour and changed it.', 'When that failed, she looked at the oven and found a bent door.', 'She straightened it, and the next loaf came out even.'),
  line('Put the experiment in order.', 'You ask, then set up a fair test, then measure, then decide.', 'Ask whether salt changes how fast ice melts.', 'Prepare four equal cups of ice with different amounts of salt.', 'Record how long each cup takes to melt.', 'Compare the times and decide whether the idea holds.'),
  line('Put the essay plan in order.', 'A position first, then support, then the other side with an answer, then why it matters.', 'State your position in one clear sentence.', 'Give your strongest reason, with an example.', 'Admit a fair objection, and answer it.', 'Close by saying why the question matters.'),
  line('Put the paragraph in order.', 'The old belief comes first, “but” turns against it, then comes the test, then “since then.”', 'For years, sailors believed that the reef had no fish.', 'But in 1988 a diver heard clicking in the dark.', 'She lowered a microphone and recorded thousands of shrimp.', 'Since then, the reef has been listed as one of the loudest on the coast.'),
  line('Solve 3(x − 2) + 4 = 19. Put the steps in order.', 'Multiply out, gather the numbers, move them across, then divide.', '3x − 6 + 4 = 19', '3x − 2 = 19', '3x = 21', 'x = 7'),
  line('Find a price after 20% off and 5% tax. Put the steps in order.', 'The tax is charged on the sale price, so the discount comes first.', 'Start with the full price of $50.', 'Take off 20% to get $40.', 'Work out 5% of $40, which is $2.', 'Add it on to get $42.'),
]
