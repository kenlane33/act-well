import { height } from './terrain'

/** How far the view swings. Below LEVEL the camera stays low and tilts up, to look up a hill. */
export const LEVEL = 0.05, UP = -0.2, DOWN = 1.15, CLEAR = 1.1
/** Where the camera should stand: never in the ground, and never with a hill between it and the cat. */
export function stand(look: { x: number; y: number; z: number }, yaw: number, pitch: number, dist: number) {
  const p = Math.max(pitch, LEVEL), tilt = Math.max(0, LEVEL - pitch), c = Math.cos(p), dx = Math.sin(yaw) * c * dist, dz = Math.cos(yaw) * c * dist, eye = look.y + 1.5
  let y = Math.max(eye + Math.sin(p) * dist - tilt * 2.6, height(look.x + dx, look.z + dz) + CLEAR, 0.8)
  for (let k = 2; k < 10; k++) { const t = k / 10; y = Math.max(y, eye + (height(look.x + dx * t, look.z + dz * t) + 0.5 - eye) / t) }
  return { x: look.x + dx, y, z: look.z + dz, tilt }
}
