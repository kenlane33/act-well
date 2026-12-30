/** Practice rows, made fresh each time so that they never run out. Every one works out to whole numbers unless it says so. */
export interface Work { eq: string; for?: string; positive?: boolean }
type R = () => number
const int = (r: R, a: number, b: number) => a + Math.floor(r() * (b - a + 1)), nz = (r: R, a: number, b: number): number => int(r, a, b) || nz(r, a, b)
const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length)]
const plus = (n: number) => n < 0 ? ` - ${-n}` : n ? ` + ${n}` : ''
const co = (n: number, v = 'x') => n === 1 ? v : n === -1 ? '-' + v : n + v
const tail = (n: number, v = 'x') => n === 0 ? '' : ` ${n < 0 ? '-' : '+'} ${co(Math.abs(n), v)}`

export const LEVELS: { id: string; name: string; line: string; make: (r: R) => Work }[] = [
  { id: 'two', name: 'Two steps', line: '4x − 3 = 9', make: r => { const a = int(r, 2, 9), x = nz(r, -6, 9), b = nz(r, -12, 12); return { eq: `${a}x${plus(b)} = ${a * x + b}` } } },
  { id: 'tidy', name: 'Tidy first', line: '5x + 2x − 4 = 17', make: r => { const a = int(r, 2, 7), c = nz(r, -5, 6), k = a + c || 1, d = a + c === 0 ? c + 1 : c, x = nz(r, -5, 7), b = nz(r, -9, 9), e = nz(r, -6, 6); return { eq: `${co(a)}${plus(b)}${tail(d)}${plus(e)} = ${k * x + b + e}` } } },
  { id: 'sides', name: 'Both sides', line: '7x − 5 = 3x + 11', make: r => { const c = int(r, 1, 5), a = c + int(r, 1, 5), x = nz(r, -6, 8), b = nz(r, -10, 10); return { eq: `${co(a)}${plus(b)} = ${co(c)}${plus((a - c) * x + b) || ' + 0'}`.replace(' + 0', '') } } },
  { id: 'brackets', name: 'Brackets', line: '3(x + 2) = 2x + 11', make: r => { const a = int(r, 2, 6), b = nz(r, -6, 6), c = pick(r, [0, 1, 2, 3].filter(n => n !== a)), x = nz(r, -5, 7), e = (a - c) * x + a * b; return { eq: c ? `${a}(x${plus(b)}) = ${co(c)}${plus(e)}` : `${a}(x${plus(b)}) = ${e}` } } },
  { id: 'fractions', name: 'Fractions', line: 'x/3 + 2 = 6', make: r => { const d = int(r, 2, 6), k = nz(r, -5, 6), b = nz(r, -8, 8), kind = int(r, 0, 2), p = pick(r, [2, 3, 5].filter(n => n % d && d % n)) ?? 7
    return { eq: kind === 0 ? `x/${d}${plus(b)} = ${k + b}` : kind === 1 ? `${p}x/${d}${plus(b)} = ${p * k + b}` : `(x${plus(b)})/${d} = ${k}` } } },
  { id: 'letters', name: 'Solve for a letter', line: '3x + 2y = 8, for y', make: r => { const k = int(r, 0, 3), a = nz(r, -6, 6), b = nz(r, -5, 6) === 1 ? 2 : int(r, 2, 5), c = int(r, -12, 12)
    return k < 2 ? { eq: `${co(a)}${tail(k ? -b : b, 'y')} = ${c}`, for: 'y' } : pick<Work>(r, [{ eq: 'P = 2l + 2w', for: 'w' }, { eq: 'A = bh/2', for: 'h' }, { eq: 'd = rt + s', for: 't' }, { eq: 'V = lwh', for: 'h' }, { eq: 'y = mx + b', for: 'x' }, { eq: 'F = 9C/5 + 32', for: 'C' }, { eq: 'S = n(a + z)/2', for: 'z' }]) } },
  { id: 'inequality', name: 'Inequalities', line: '7 − 2x > 1', make: r => { const a = nz(r, -7, 7), k = Math.abs(a) === 1 ? a * 3 : a, x = int(r, -5, 7), b = nz(r, -12, 12), rel = pick(r, ['<', '>', '≤', '≥']); return { eq: r() < 0.5 ? `${co(k)}${plus(b)} ${rel} ${k * x + b}` : `${b}${tail(k)} ${rel} ${k * x + b}` } } },
  { id: 'squares', name: 'Squares and roots', line: '(x − 3)² = 16', make: r => { const h = nz(r, -7, 7), n = int(r, 2, 9), k = int(r, 0, 3), a = int(r, 2, 4), b = nz(r, -9, 9)
    return { eq: k === 0 ? `(x${plus(h)})^2 = ${n * n}` : k === 1 ? `${a}x^2${plus(b)} = ${a * n * n + b}` : k === 2 ? `√(x${plus(h)}) = ${n}` : `√(${a}x${plus(a * h)})${plus(b)} = ${a * n + b}`.replace(/√\(.*?\)/, `√(x${plus(h)})`).replace(/= .*/, `= ${n + b}`) } } },
  { id: 'quadratics', name: 'Quadratics', line: 'x² − 5x = 14', make: r => { const p = nz(r, -8, 8), m = nz(r, -8, 8), b = -(p + m), c = p * m, k = int(r, 0, 2); return { eq: k === 0 || !b ? `x^2${tail(b)}${plus(c)} = 0` : k === 1 ? `x^2${tail(b)} = ${-c}` : `x^2${plus(c)} = ${co(-b)}` } } },
]
export const problem = (id: string, r: R = Math.random) => LEVELS.find(l => l.id === id)!.make(r)
