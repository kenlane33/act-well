import * as THREE from 'three'
import { height } from './terrain'

/*
 * Walls are read off the buildings themselves: every surface between knee and ear height, inside a group
 * named "wall", marks the small square of ground below it. Move or remodel a building and its walls follow.
 */
const CELL = 0.25, LOW = 0.4, HIGH = 1.3, SKIN = 0.14
const tops = new Map<number, number>()
const key = (i: number, j: number) => (i + 2048) * 4096 + j + 2048

const floors = new Map<number, number>()
const floorAt = (x: number, z: number) => { const i = Math.round(x / CELL), j = Math.round(z / CELL), q = key(i, j); let y = floors.get(q); if (y === undefined) floors.set(q, y = height(i * CELL, j * CELL)); return y }

export function readWalls(scene: THREE.Object3D) {
  if (tops.size) return // the buildings never change while the game is open
  scene.updateMatrixWorld(true)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3()
  const scan = (o: THREE.Object3D) => {
    if (o.name === 'cat') { // a cat is soft and round enough to be one small circle
      o.getWorldPosition(p); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) tops.set(key(Math.round(p.x / CELL) + i, Math.round(p.z / CELL) + j), p.y + 1.4)
      return
    }
    const m = o as THREE.Mesh, mat = m.material as THREE.Material
    if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && mat.side !== THREE.BackSide && !(mat as THREE.ShaderMaterial).isShaderMaterial && !(mat.transparent && mat.opacity < 0.6)) {
      const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, W = new Float32Array(P.count * 3)
      for (let k = 0; k < P.count; k++) p.fromBufferAttribute(P, k).applyMatrix4(m.matrixWorld).toArray(W, k * 3)
      const at = (v: THREE.Vector3, k: number) => v.fromArray(W, (I ? I.getX(k) : k) * 3)
      for (let k = 0; k + 2 < n; k += 3) {
        at(a, k); at(b, k + 1); at(c, k + 2)
        const floor = floorAt(a.x, a.z)
        if (Math.max(a.y, b.y, c.y) < floor + LOW - 0.5 || Math.min(a.y, b.y, c.y) > floor + HIGH + 0.5) continue
        const N = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.18))
        for (let u = 0; u <= N; u++) for (let v = 0; v <= N - u; v++) {
          p.copy(a).multiplyScalar(1 - (u + v) / N).addScaledVector(b, u / N).addScaledVector(c, v / N)
          const g = floorAt(p.x, p.z)
          if (p.y < g + LOW || p.y > g + HIGH) continue
          const q = key(Math.round(p.x / CELL), Math.round(p.z / CELL))
          tops.set(q, Math.max(tops.get(q) ?? -9, p.y > g + HIGH - 0.2 ? 99 : p.y))
        }
      }
    }
    o.children.forEach(scan)
  }
  scene.traverse(o => { if (o.name === 'wall') scan(o) })
}

/** Slides a cat of radius r out of any wall it has walked into. */
export function keepOut(p: THREE.Vector3, r: number) {
  const R = r + SKIN, n = Math.ceil(R / CELL)
  for (let pass = 0; pass < 2; pass++) {
    const ci = Math.round(p.x / CELL), cj = Math.round(p.z / CELL)
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      const top = tops.get(key(i, j))
      if (top === undefined || p.y >= top - 0.1) continue
      const x = p.x - i * CELL, z = p.z - j * CELL, d = Math.hypot(x, z)
      if (d < R && d > 1e-3) { p.x += x / d * (R - d); p.z += z / d * (R - d) }
    }
  }
}
export const blocked = (x: number, z: number, y: number, r: number) => { const p = new THREE.Vector3(x, y, z); keepOut(p, r); return Math.hypot(p.x - x, p.z - z) > 0.02 }
