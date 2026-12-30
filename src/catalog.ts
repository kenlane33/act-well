/**
 * The order of everything a transfer code can carry.
 * APPEND ONLY. Codes store positions in these lists, so inserting, removing or
 * reordering an entry would scramble codes people have already saved.
 */
export const HALLS = ['english', 'math', 'reading', 'science', 'writing', 'english2', 'english3', 'math2', 'math3', 'reading2', 'science2', 'math4', 'writing2', 'math5'] as const
export type HallId = (typeof HALLS)[number]
export const STEPS = [
  'english/stand', 'english/joints', 'english/lean', 'english/lift', 'math/ramp', 'math/light', 'math/tales', 'math/mirror',
  'reading/jobs', 'reading/proof', 'reading/leap', 'reading/ring', 'science/graph', 'science/fair', 'science/trend', 'science/scales',
  'writing/thesis', 'writing/fires', 'writing/tower', 'writing/time', 'writing/own',
  'english2/slash', 'english2/post', 'english2/vane', 'english3/balloon', 'english3/rails', 'english3/mud',
  'math2/seesaw', 'math2/gates', 'math2/marbles', 'math3/rope', 'math3/corner', 'math3/lob',
  'reading2/rings', 'reading2/tone', 'reading2/keys', 'science2/dive', 'science2/wheel', 'science2/brew',
  'math/bench', 'math3/unwrap', 'math4/machine', 'math4/stalls', 'math4/forge',
  'writing2/tug', 'writing2/lens', 'writing2/judge', 'math5/ways', 'math5/leash', 'math5/shadow',
]
const q = (p: string, n: number, from = 1) => Array.from({ length: n }, (_, i) => p + (i + from))
export const QUESTIONS = [...q('e', 7), ...q('m', 7), ...q('r', 7), ...q('s', 7), ...q('w', 7), ...q('eb', 7), ...q('ec', 7), ...q('mb', 7), ...q('mc', 7), ...q('rb', 7), ...q('sb', 7),
  ...['e', 'm', 'r', 's', 'w', 'eb', 'ec', 'mb', 'mc', 'rb', 'sb'].flatMap(p => q(p, 8, 8)), ...q('md', 15), ...q('wb', 15), ...q('me', 15)]
/** Festival games. The code carries the best score for each, 0 to 12. */
export const GAME_IDS = ['rain', 'roof', 'herd', 'pairs', 'hunt', 'path'] as const
export type GameId = (typeof GAME_IDS)[number]
export const FISH_IDS = [...q('a', 12), 'p0', 'p1', 'p2', 'p3', ...q('h', 5), ...q('i', 3), ...q('g', 3)]
export const COATS_L = ['seal', 'blue', 'chocolate', 'lilac', 'flame'] as const
export const CAPES = [['#2f6fe0', 'Sapphire', 0], ['#3fae6a', 'Fern', 5], ['#d6476a', 'Rose', 5], ['#ffb52e', 'Marigold', 8], ['#7c5cd6', 'Twilight', 8], ['#f4f1ea', 'Moonlight', 12]] as const
export const HATS = [['none', 'Bare ears', 0], ['leaf', 'Leaf circlet', 8], ['wizard', 'Star hat', 14], ['crown', 'Small crown', 24]] as const
export const WARES: [string, number][] = [
  ...CAPES.map(([c, , p]): [string, number] => ['cape:' + c, p]), ...COATS_L.map((c): [string, number] => ['coat:' + c, c === 'seal' ? 0 : 10]), ...HATS.map(([h, , p]): [string, number] => ['hat:' + h, p]),
]
export const priceOf = (id: string) => WARES.find(w => w[0] === id)?.[1] ?? 0
