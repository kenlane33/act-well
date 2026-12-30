import type { Work } from './problems'
/** Questions whose algebra can be laid straight onto the bench. Each is one good way to set the question up. */
export const WORK: Record<string, Work> = {
  m2: { eq: '4x - 6y = 18', for: 'y' }, m6: { eq: '90 - 6t = 0', for: 't' }, m8: { eq: '3x + 5 = 26' }, m9: { eq: '0 = -3x + 4' }, m10: { eq: '3.5 + 2.25m = 17', for: 'm' }, m13: { eq: '-2x + 3 > 11' }, m15: { eq: '2x + 1 = -x + 10' },
  mb1: { eq: '(4*82 + x)/5 = 85' }, mb4: { eq: '0.75p = 54', for: 'p' }, mb5: { eq: 'b/40 = 3/8', for: 'b' }, mb11: { eq: '15 = 60p/100', for: 'p' }, mb13: { eq: '(50 + x)/5 = 12' }, mb15: { eq: 'c/40 = 3/8', for: 'c' },
  md9: { eq: '3a - 4 = 11', for: 'a' }, md13: { eq: '12a + 7(10 - a) = 90', for: 'a' },
  me3: { eq: 't/18 = 6/4', for: 't' }, me12: { eq: 'd/60 = 45/50', for: 'd' },
  mc1: { eq: 'h^2 + 7^2 = 25^2', for: 'h', positive: true }, mc3: { eq: 'x^2 - 5x - 14 = 0' }, mc8: { eq: 'x^2 + 5x - 14 = 0' }, mc9: { eq: '9^2 + 12^2 = c^2', for: 'c', positive: true }, mc10: { eq: '2w + 2*9 = 30', for: 'w' }, mc12: { eq: 'x + 2x + 3x = 180' }, mc14: { eq: '(x - 3)^2' }, mc15: { eq: 'x + 65 = 180' },
}
