import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Hero, restAnim, Sitter } from '../engine/Cat'
import { sfx } from '../engine/audio'
import { Burst, Clouds, Motes, sideBySide, Sky } from '../engine/stage'
import { Bob, geo, M, mat, Sign, toonRamp, type V3 } from '../engine/toon'
import { HALL_LIST, MODULES } from '../modules'
import { calm, hasRelic, MODULE_IDS, useGame, touchy, useRelic, type Coat, type ModuleId, type Near } from '../store'
import { BRIDGE, FAIR, FIRE, FISH, GATE, height, ISLES, noise, PILLARS, SHRINES, SPAWN, TAILOR, TREES, type Block, type Tree } from './terrain'

/** Input shared between keyboard, mouse and the on-screen stick. */
export const input = { x: 0, y: 0, keys: new Set<string>(), jump: false, dash: false, yaw: 0, pitch: 0.2, dist: 9 }

function Land() {
  const g = useMemo(() => {
    const n = 230, S = 200, p = new THREE.PlaneGeometry(S, S, n, n)
    p.rotateX(-Math.PI / 2)
    const pos = p.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), t = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h)
      const slope = Math.hypot(height(x + 0.8, z) - h, height(x, z + 0.8) - h) / 0.8, k = noise(x * 0.16, z * 0.16)
      c.set(h < 0.75 ? '#f3dda0' : k > 0.55 ? '#7ed04c' : '#6cc344')
      const mix = (id: ModuleId, hex: string, r: number) => { const d = Math.hypot(x - SHRINES[id].x, z - SHRINES[id].z) + (k - 0.5) * 8; if (d < r && h >= 0.75) c.lerp(t.set(hex), Math.min(1, (r - d) / 6) * 0.85) }
      mix('reading', '#5d7fb0', 21); mix('science', '#3fb59a', 14); mix('writing', '#8d5f58', 14); mix('math', '#d6c25a', 15)
      // worn paths from the camp to every shrine
      for (const id of MODULE_IDS) { const s = SHRINES[id], L = Math.hypot(s.x, s.z), a = (x * s.x + z * s.z) / L; if (a > 4 && a < L - 4 && Math.abs(x * s.z - z * s.x) / L < 1.15 + k * 0.7) c.lerp(t.set('#e8cf95'), 0.8) }
      if (Math.hypot(x, z) < 5.2 + k) c.lerp(t.set('#e8cf95'), 0.8)
      if (slope > 0.95 && h > -1) c.set('#a58d78')
      c.toArray(col, i * 3)
    }
    p.setAttribute('color', new THREE.BufferAttribute(col, 3)); p.computeVertexNormals()
    return p
  }, [])
  const m = useMemo(() => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp }), [])
  return <mesh geometry={g} material={m} receiveShadow />
}

function Sea() {
  const m = useMemo(() => {
    const N = 256, S = 200, d = new Uint8Array(N * N * 4)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const h = height((i / (N - 1) - 0.5) * S, (j / (N - 1) - 0.5) * S), o = (j * N + i) * 4
      d[o] = Math.max(0, Math.min(255, (h + 3.2) / 3.4 * 255)); d[o + 3] = 255
    }
    const tex = new THREE.DataTexture(d, N, N); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true
    return new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, land: { value: tex }, far: { value: new THREE.Color('#d6f4f4') } },
      vertexShader: 'varying vec3 w; varying float z; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; vec4 v=viewMatrix*vec4(w,1.); z=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `varying vec3 w; varying float z; uniform float t; uniform sampler2D land; uniform vec3 far;
        vec2 h(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
        float cell(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8., b=8.;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=.5+.5*sin(t*.7+6.28*h(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
        void main(){
          vec2 uv=w.xz/200.+.5; float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
          float g=texture2D(land,uv).r*inside;
          vec3 c=mix(vec3(.02,.27,.55),vec3(.03,.5,.62),smoothstep(0.,.5,g)); c=mix(c,vec3(.12,.72,.68),smoothstep(.5,.86,g));
          float lines=1.-smoothstep(.02,.07,cell(w.xz*.22)); c=mix(c,vec3(.55,.92,.95),lines*.55*exp(-z*.012));
          float shore=g*1.0+sin(t*1.3+w.x*.4+w.z*.3)*.018; float foam=smoothstep(.875,.89,shore)+(smoothstep(.79,.8,shore)-smoothstep(.825,.835,shore))*.6;
          c=mix(c,vec3(1.),clamp(foam,0.,1.)*.92); c=mix(c,far,smoothstep(70.,260.,z));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    })
  }, [])
  useFrame((_, dt) => { m.uniforms.t.value += dt })
  return <mesh geometry={geo('plane', [640, 640])} material={m} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} />
}

function Grass({ n }: { n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { t: { value: 0 }, cat: { value: new THREE.Vector3() }, far: { value: new THREE.Color('#d6f4f4') } },
    vertexShader: `varying float k; varying vec3 c; varying float z; uniform float t; uniform vec3 cat;
      void main(){ k=uv.y; c=instanceColor; vec4 w=instanceMatrix*vec4(position,1.); vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        float s=sin(t*1.8+o.x*.35+o.z*.28)+.5*sin(t*3.1+o.x*.9); w.x+=s*.13*k*k; w.z+=s*.07*k*k;
        vec2 d=o.xz-cat.xz; float q=smoothstep(1.3,.2,length(d))*step(abs(o.y-cat.y),1.5); w.xz+=normalize(d+.001)*q*.45*k; w.y-=q*.3*k;
        vec4 v=viewMatrix*w; z=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float k; varying vec3 c; varying float z; uniform vec3 far; void main(){ vec3 q=mix(c*.72,c*1.28+vec3(.06,.08,0.),k); gl_FragColor=vec4(mix(q,far,smoothstep(40.,170.,z)*.8),1.);\n#include <colorspace_fragment>\n}',
  }), [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), t = new THREE.Color()
    let i = 0
    for (let g = 0; i < n && g < n * 8; g++) {
      const x = (Math.random() - 0.5) * 108, z = (Math.random() - 0.5) * 108, h = height(x, z), k = noise(x * 0.16, z * 0.16)
      if (h < 0.95 || Math.hypot(x, z) < 6 || k < 0.34 || (Math.random() > 0.55 && k < 0.5)) continue
      if (MODULE_IDS.some(id => { const s = SHRINES[id], L = Math.hypot(s.x, s.z), a = (x * s.x + z * s.z) / L; return Math.hypot(x - s.x, z - s.z) < 5.4 || (a > 0 && a < L && Math.abs(x * s.z - z * s.x) / L < 1.7) })) continue
      if (Math.abs(height(x + 0.8, z) - h) > 0.75) continue
      o.position.set(x, h - 0.03, z); o.rotation.set(0, Math.random() * 6.3, (Math.random() - 0.5) * 0.35); o.scale.set(1, 0.6 + Math.random() * 0.75, 1); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix)
      c.set(k > 0.55 ? '#6fc443' : '#5cb23c')
      const near = (id: ModuleId, hex: string, r: number) => { if (Math.hypot(x - SHRINES[id].x, z - SHRINES[id].z) < r) c.lerp(t.set(hex), 0.7) }
      near('reading', '#5f86c4', 19); near('science', '#38b596', 13); near('writing', '#b0685a', 13); near('math', '#d9c14c', 14)
      ref.current.setColorAt(i, c); i++
    }
    ref.current.count = i; ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [n])
  useFrame((_, dt) => { m.uniforms.t.value += dt; m.uniforms.cat.value.copy(me) })
  const blade = useMemo(() => { const g = new THREE.PlaneGeometry(0.12, 0.5, 1, 3); g.translate(0, 0.25, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - (p.getY(i) / 0.5) * 0.92)); return g }, [])
  // three only declares instanceColor once the attribute exists, so it is created up front
  const colors = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), [n])
  return <instancedMesh key={n} ref={ref} args={[blade, m, n]} instanceColor={colors} frustumCulled={false} raycast={() => null} />
}

function Many({ g, a, c, list }: { g: Parameters<typeof geo>[0]; a: number[]; c: string; list: { p: V3; s: V3 }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    list.forEach((q, i) => { o.position.set(...q.p); o.scale.set(...q.s); o.rotation.y = i * 1.3; o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) })
    ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere()
  }, [list])
  return <instancedMesh ref={ref} args={[geo(g, a), mat({ c }), list.length]} castShadow receiveShadow raycast={() => null} />
}
function Woods() {
  const parts = useMemo(() => {
    const of = (k: Tree['kind'][], f: (t: Tree) => { p: V3; s: V3 }) => TREES.filter(t => k.includes(t.kind)).map(f)
    const at = (x: number, y: number, z: number, s: number, sy = s) => (t: Tree) => ({ p: [t.x + x * t.s, t.y + y * t.s, t.z + z * t.s] as V3, s: [s * t.s, sy * t.s, s * t.s] as V3 })
    return {
      trunk: of(['round', 'violet', 'pine'], at(0, 1, 0, 1)),
      r: [at(0, 3.1, 0, 1.5, 1.25), at(0.95, 2.6, 0.3, 1), at(-0.9, 2.5, -0.3, 1.05), at(0.1, 2.45, 1, 0.9)].map(f => of(['round'], f)),
      v: [at(0, 3.6, 0, 1.7, 1.3), at(1.1, 2.9, 0.3, 1.1), at(-1, 3, -0.4, 1.1)].map(f => of(['violet'], f)),
      p: [at(0, 2.2, 0, 1.6, 1.7), at(0, 3.4, 0, 1.25, 1.5), at(0, 4.5, 0, 0.85, 1.3)].map(f => of(['pine'], f)),
    }
  }, [])
  return (
    <>
      <Many g="cyl" a={[0.22, 0.36, 2.2, 7]} c="#7d5238" list={parts.trunk} />
      {parts.r.map((l, i) => <Many key={i} g="ball" a={[1, 14, 10]} c={i % 2 ? '#3f9c46' : '#55b548'} list={l} />)}
      {parts.v.map((l, i) => <Many key={i} g="ball" a={[1, 14, 10]} c={i % 2 ? '#7a66c0' : '#957fd8'} list={l} />)}
      {parts.p.map((l, i) => <Many key={i} g="cone" a={[1, 1, 9]} c={i % 2 ? '#2f8a5c' : '#277a55'} list={l} />)}
    </>
  )
}

const Pillar = ({ x, y = 0, z, h = 4, c = '#e6ddc8', r = 0.36 }: { x: number; y?: number; z: number; h?: number; c?: string; r?: number }) => (
  <group position={[x, y, z]}><M g="cyl" a={[r, r * 1.15, h, 10]} c={c} p={[0, h / 2, 0]} o={0.04} /><M g="rbox" a={[r * 3, 0.28, r * 3, 2, 0.06]} c={c} p={[0, h, 0]} o={0.04} /><M g="rbox" a={[r * 3, 0.28, r * 3, 2, 0.06]} c={c} p={[0, 0.14, 0]} o={0.04} /></group>
)
const BUILD: Record<ModuleId, () => React.ReactNode> = {
  english: () => <>{[-2.6, 2.6].map(x => <group key={x}><Pillar x={x} z={0} h={4.4} /><Pillar x={x} z={-3} h={3.4} c="#d3c9b2" /></group>)}<M g="torus" a={[2.6, 0.38, 8, 24, Math.PI]} c="#e6ddc8" p={[0, 4.4, 0]} o={0.05} />
    <Sign text=";" w={2} h={2.6} max={3} font="display" c="#ffffff" position={[0, 5.2, 0.05]} />{[[-1.2, 0.2], [0.4, 0.45], [1.6, 0.25]].map(([x, y], i) => <M key={i} g="rbox" a={[1.2, 0.5, 0.8, 2, 0.08]} c="#c5bba3" p={[x, y, -2.6 + i * 0.3]} r={[0, i, 0]} o={0.035} />)}</>,
  math: () => <>{[0, 1, 2, 3, 4].map(i => <M key={i} g="rbox" a={[6.4 - i * 1.15, 0.9, 5 - i * 0.9, 2, 0.08]} c={i % 2 ? '#f0cf7a' : '#e2b85a'} p={[0, 0.45 + i * 0.9, -1.4]} o={0.045} />)}<M g="cyl" a={[0.09, 0.09, 6.6, 8]} c="#fff3a0" glow={1.7} p={[0, 4.4, -1.4]} r={[0, 0, -1.1]} /><Bob position={[0, 6.4, -1.4]} spin={0.8}><M g="oct" a={[0.7, 0]} c="#ffd257" glow={1.5} /></Bob></>,
  reading: () => <><M g="cyl" a={[1.7, 2.5, 5.6, 11]} c="#7a5a78" p={[0, 2.8, -2]} o={0.06} flat />{[[0, 7, -2, 2.9], [-2.2, 6, -1.6, 2], [2.2, 6.1, -1.8, 2.1], [0, 6, -0.4, 1.8]].map(([x, y, z, s], i) => <M key={i} g="ball" a={[1, 18, 14]} c={i % 2 ? '#7a66c0' : '#a18be6'} p={[x, y, z]} s={[s, s * 0.78, s]} o={0.02} />)}
    <M g="cyl" a={[0.85, 0.85, 0.3, 20]} c="#ffd98a" glow={1.3} p={[0, 1.5, 0.18]} r={[Math.PI / 2, 0, 0]} s={[1, 1, 1.5]} />{[-2.6, 2.6].map((x, i) => [0, 1, 2].map(j => <M key={x + '' + j} g="rbox" a={[1.4 - j * 0.15, 0.34, 1, 2, 0.05]} c={['#c8553d', '#3f7fc2', '#e0b040'][(j + i) % 3]} p={[x, 0.2 + j * 0.36, 0.4]} r={[0, j * 0.4 + i, 0]} o={0.03} />))}</>,
  science: () => <><M g="cyl" a={[2.5, 2.9, 3, 14]} c="#dff1ee" p={[0, 1.5, -1.6]} o={0.05} /><M g="ball" a={[2.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} c="#2f8f96" p={[0, 3, -1.6]} o={0.05} /><M g="cyl" a={[0.42, 0.6, 3.6, 12]} c="#ffcf4a" p={[0.4, 5, -0.6]} r={[0.8, 0, -0.25]} o={0.04} />
    {[[-3.2, 1.6], [3.3, 2.1], [2.7, 1.2], [-2.8, 1]].map(([x, h], i) => <M key={i} g="cone" a={[0.42, h * 2, 6]} c="#7dffe0" glow={1.1} p={[x, h, 0.6 - i * 0.3]} r={[0, 0, x * 0.05]} flat />)}</>,
  writing: () => <><M g="cone" a={[4, 5.4, 9]} c="#5b3f48" p={[0, 2.5, -2.4]} o={0.06} flat /><M g="cyl" a={[0.9, 1.1, 0.6, 9]} c="#ff9a3c" glow={1.9} p={[0, 4.7, -2.4]} /><M g="rbox" a={[2.2, 2.7, 0.8, 2, 0.12]} c="#3a2a34" p={[0, 1.3, 0.5]} o={0.05} /><M g="rbox" a={[1.3, 1.9, 0.2, 2, 0.1]} c="#ff9a3c" glow={1.5} p={[0, 1, 0.9]} />
    {[-2.4, 2.4].map(x => <group key={x}><Pillar x={x} z={1.1} h={2} c="#5b3f48" /><Bob position={[x, 2.6, 1.1]} h={0.05} w={7}><M g="cone" a={[0.34, 0.9, 7]} c="#ffb04a" glow={1.8} /></Bob></group>)}</>,
}
function Shrine({ id }: { id: ModuleId }) {
  const s = SHRINES[id], m = MODULES[id], done = useRelic(id), B = BUILD[id], y = height(s.x, s.z)
  return (
    <group position={[s.x, y, s.z]} rotation={[0, s.face, 0]}>
      <M g="cyl" a={[4.9, 5.2, 0.24, 28]} c="#e6ddc8" p={[0, 0.02, 0]} o={0.04} /><M g="ring" a={[4.2, 4.45, 48]} c={m.theme.accent} glow={done ? 1.9 : 1.1} p={[0, 0.16, 0]} r={[-Math.PI / 2, 0, 0]} />
      <B />
      <group position={[2.9, 0.14, 2.9]} rotation={[0, -0.5, 0]}><Sitter coat={m.guide.coat} scale={1.05} /></group>
      <M g="cyl" a={[1.1, 1.5, 46, 20, 1, 1] as number[]} c={m.theme.accent} add two op={done ? 0.1 : 0.2} p={[0, 23, -1.4]} />
      <Billboard y={9.3}><Sign text={m.section} w={6} h={1.5} max={1.4} font="display" /><Sign text={done ? 'Relic won' : m.shrine} w={6} h={0.6} max={0.5} position={[0, -0.95, 0]} /></Billboard>
    </group>
  )
}
function Billboard({ y, children }: { y: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null!), q = useMemo(() => new THREE.Quaternion(), [])
  useFrame(s => { ref.current.parent!.getWorldQuaternion(q).invert(); ref.current.quaternion.copy(q.multiply(s.camera.quaternion)) })
  return <group ref={ref} position={[0, y, 0]}>{children}</group>
}

function Span() {
  const whole = useRelic('english'), n = 13, L = BRIDGE.x2 - BRIDGE.x1
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const k = (i + 0.5) / n, there = whole || k < 0.12 || k > 0.8
        return there && <group key={i} position={[BRIDGE.x1 + k * L, BRIDGE.y - 0.2, BRIDGE.z]}><M g="rbox" a={[L / n - 0.12, 0.36, BRIDGE.half * 2 + 0.3, 2, 0.06]} c={whole && i % 2 ? '#cdeb9a' : '#e6ddc8'} o={0.035} />
          {i % 3 === 0 && [-1, 1].map(z => <group key={z}><M g="cyl" a={[0.16, 0.2, 1.1, 7]} c="#cbbf9f" p={[0, 0.7, z * 1.6]} o={0.03} /><M g="ball" a={[0.18, 10, 8]} c="#b9f26b" glow={whole ? 1.8 : 0.8} p={[0, 1.35, z * 1.6]} /></group>)}</group>
      })}
    </>
  )
}

function FishModel({ hidden }: { hidden?: boolean }) {
  const c = hidden ? '#c8a6ff' : '#9fe0ff'
  return <Bob spin={1.8} h={0.15}><M g="ball" a={[0.3, 14, 10]} c={c} glow={1.5} s={[0.5, 0.75, 1.15]} /><M g="cone" a={[0.2, 0.32, 3]} c={c} glow={1.5} p={[0, 0, -0.44]} r={[Math.PI / 2, 0, 0]} s={[0.5, 1, 1.3]} /><M g="torus" a={[0.55, 0.025, 6, 28]} c="#ffffff" glow={1.3} r={[0, Math.PI / 2, 0]} /></Bob>
}
function School() {
  const got = useGame(s => s.fish), lens = useRelic('reading')
  return <>{FISH.filter(f => !got.includes(f.id) && (!f.hidden || lens)).map(f => <group key={f.id} position={[f.x, f.y, f.z]}><FishModel hidden={f.hidden} /></group>)}</>
}

function Camp() {
  const flame = useRef<THREE.Group>(null!), prog = useGame(s => s.progress), y = height(0, 0)
  const cleared = MODULE_IDS.filter(id => prog[id].trial !== null).length
  useFrame(s => { const t = s.clock.elapsedTime * 7; flame.current.scale.set(1 + Math.sin(t) * 0.08, 1 + Math.sin(t * 1.4) * 0.18, 1) })
  return (
    <group position={[FIRE.x, y, FIRE.z]}>
      {Array.from({ length: 8 }, (_, i) => <M key={i} g="dodec" a={[0.34, 0]} c="#a59f98" p={[Math.cos(i * 0.785) * 1.1, 0.12, Math.sin(i * 0.785) * 1.1]} o={0.03} />)}
      {[0, 1, 2].map(i => <M key={i} g="cyl" a={[0.13, 0.13, 1.5, 7]} c="#7d5238" p={[0, 0.24, 0]} r={[Math.PI / 2 - 0.15, i * 1.05, 0]} />)}
      <group ref={flame} position={[0, 0.3, 0]}><M g="cone" a={[0.52, 1.5, 8]} c="#ff8a3c" glow={1.6} p={[0, 0.75, 0]} /><M g="cone" a={[0.3, 0.95, 8]} c="#fff0a0" glow={1.9} p={[0, 0.5, 0.2]} /></group>
      {MODULE_IDS.map((id, i) => { const a = -Math.PI / 2 + (i - 2) * 0.5; return (
        <group key={id} position={[Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4]}><M g="cyl" a={[0.42, 0.55, 1.1, 8]} c="#d8cdb4" p={[0, 0.5, 0]} o={0.04} />{prog[id].trial !== null ? <Bob position={[0, 1.6, 0]} spin={1.2}><M g="oct" a={[0.32, 0]} c={MODULES[id].theme.accent} glow={1.8} /></Bob> : <M g="oct" a={[0.24, 0]} c="#948b78" p={[0, 1.3, 0]} o={0.02} />}</group>) })}
      <group position={[TAILOR.x, 0, TAILOR.z]} rotation={[0, -2.2, 0]}>
        <M g="rbox" a={[3, 1, 1, 2, 0.08]} c="#8a5638" p={[0, 0.5, 0.9]} o={0.04} />{[-1, 1].map(k => [0, 1, 2, 3, 4].map(i => <M key={k + '' + i} g="rbox" a={[0.78, 0.12, 1.7, 2, 0.04]} c={i % 2 ? '#fdf1dc' : '#d6476a'} p={[(i - 2) * 0.78, 3.25, 0.2 + k * 0.72]} r={[k * 0.5, 0, 0]} o={0.03} />))}
        {[-1.4, 1.4].map(x => <M key={x} g="cyl" a={[0.08, 0.08, 3, 7]} c="#7d5238" p={[x, 1.5, 1.1]} o={0.02} />)}{['#2f6fe0', '#d6476a', '#3fae6a'].map((c, i) => <M key={c} g="cyl" a={[0.16, 0.34, 0.8, 10]} c={c} p={[-0.9 + i * 0.9, 1.4, 0.9]} o={0.025} />)}
        <Sitter coat="chocolate" hat="wizard" position={[0, 0.2, -0.4]} scale={0.95} /><Billboard y={4.7}><Sign text="Tailor" w={3} h={0.8} max={0.7} font="display" /></Billboard>
      </group>
      <group position={[FAIR.x, 0, FAIR.z]} rotation={[0, -0.7, 0]}>
        <M g="cyl" a={[2.1, 2.3, 0.3, 20]} c="#e6ddc8" p={[0, 0.05, -0.4]} o={0.04} /><M g="cyl" a={[1.7, 1.7, 1.9, 12, 1, 1, Math.PI / 2, Math.PI] as number[]} c="#fdf1dc" two p={[0, 1.1, -0.4]} /><M g="cone" a={[2.3, 1.7, 8]} c="#d6476a" p={[0, 2.9, -0.4]} o={0.05} flat /><M g="ball" a={[0.2, 12, 10]} c="#ffd257" glow={1.6} p={[0, 3.85, -0.4]} />
        {[-3.2, 3.2].map(x => <M key={x} g="cyl" a={[0.08, 0.1, 3.2, 7]} c="#7d5238" p={[x, 1.6, 0.8]} o={0.02} />)}
        {[-3, -2, -1, 0, 1, 2, 3].map(i => <Bob key={i} position={[i, 2.3 + Math.abs(i) * Math.abs(i) * 0.08, 0.85]} h={0.05}><M g="ball" a={[0.2, 12, 10]} c={['#ffb04a', '#ff7a8a', '#7dd8ff'][(i + 3) % 3]} glow={1.6} s={[1, 1.2, 1]} /></Bob>)}
        <Sitter coat="flame" position={[-0.4, 0.2, 0.7]} scale={0.8} /><Billboard y={5.3}><Sign text="Festival" w={4} h={0.8} max={0.7} font="display" /></Billboard>
      </group>
      <group position={[GATE.x, 0, GATE.z]} rotation={[0, 0.7, 0]}>
        <M g="torus" a={[2.5, 0.42, 10, 40]} c="#5c6ea8" p={[0, 2.7, 0]} o={0.05} /><M g="cyl" a={[2.9, 3.2, 0.4, 24]} c="#4a5a92" p={[0, 0.1, 0]} o={0.05} />
        <M g="circle" a={[2.2, 36]} c={cleared >= 2 ? '#8fc4ff' : '#33406e'} glow={cleared >= 2 ? 1.25 : 1} op={0.75} two p={[0, 2.7, 0]} /><Billboard y={6.2}><Sign text="Moon Gate" w={4} h={0.8} max={0.7} font="display" /></Billboard>
      </group>
    </group>
  )
}

/** The cat's position, shared with the HUD, grass and camera. */
export const me = new THREE.Vector3(SPAWN[0], height(...SPAWN), SPAWN[1])
const TRUNKS: Block[] = TREES.map(t => ({ x: t.x, z: t.z, r: 0.4 * t.s, top: 99 }))
const WALLS: Block[] = [
  { x: SHRINES.english.x, z: SHRINES.english.z, r: 0.1, top: 0 },
  { x: SHRINES.math.x, z: SHRINES.math.z - 1.4, r: 2.9, top: 99 }, { x: SHRINES.reading.x + 1.8, z: SHRINES.reading.z - 0.6, r: 2.3, top: 99 },
  { x: SHRINES.science.x + 1.1, z: SHRINES.science.z + 1.1, r: 2.9, top: 99 }, { x: SHRINES.writing.x - 1.4, z: SHRINES.writing.z + 1.9, r: 3.3, top: 99 },
  { x: FAIR.x + 0.5, z: FAIR.z - 0.6, r: 1.7, top: 99 },
  { x: FIRE.x, z: FIRE.z, r: 1.2, top: 99 }, { x: TAILOR.x - 0.6, z: TAILOR.z - 0.5, r: 1.5, top: 99 },
]
const SOLID = [...TRUNKS, ...WALLS, ...PILLARS]

function ground(x: number, z: number, y: number) {
  let g = height(x, z)
  if (Math.abs(z - BRIDGE.z) < BRIDGE.half + 0.1 && x > BRIDGE.x1 - 0.5 && x < BRIDGE.x2 + 0.5 && y > BRIDGE.y - 0.6) {
    const k = (x - BRIDGE.x1) / (BRIDGE.x2 - BRIDGE.x1)
    if (hasRelic('english') || k < 0.15 || k > 0.77) g = Math.max(g, BRIDGE.y)
  }
  for (const p of PILLARS) if (Math.hypot(x - p.x, z - p.z) < p.r && y >= p.top - 0.35) g = Math.max(g, p.top)
  return g
}

/** Kittens freed from the deeper halls trot along behind, each on its own spot of the player's trail. */
function Litter() {
  const prog = useGame(s => s.progress), coats = HALL_LIST.filter(h => h.relic.kitten && prog[h.hall].trial !== null)
  const trail = useRef<THREE.Vector3[]>([])
  useFrame(() => {
    const t = trail.current, d = t[0] ? t[0].distanceTo(me) : 9
    if (d > 40) t.length = 0
    if (d > 0.18) { t.unshift(me.clone()); if (t.length > 90) t.pop() }
  })
  return <>{coats.map((h, i) => <Kitten key={h.hall} i={i} coat={h.relic.kitten!} cape={h.theme.accent} trail={trail} />)}</>
}
function Kitten({ i, coat, cape, trail }: { i: number; coat: Coat; cape: string; trail: React.RefObject<THREE.Vector3[]> }) {
  const ref = useRef<THREE.Group>(null!), anim = useRef(restAnim()), set = useRef(false)
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), t = trail.current, g = ref.current, goal = t[Math.min(t.length - 1, 8 + i * 6)]
    if (!goal) return
    const side = (i % 2 ? 1 : -1) * 0.45, x = goal.x + side, z = goal.z + side * 0.4
    if (!set.current || g.position.distanceTo(me) > 30) { g.position.set(x, goal.y, z); set.current = true }
    const dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), e = 1 - Math.exp(-7 * dt)
    g.position.x += dx * e; g.position.z += dz * e
    const floor = ground(g.position.x, g.position.z, Math.max(goal.y, g.position.y)), up = Math.max(floor, goal.y)
    g.position.y += (up - g.position.y) * (1 - Math.exp(-10 * dt))
    const A = anim.current, v = d * e / Math.max(dt, 0.001); A.speed += (Math.min(9, v) - A.speed) * 0.2; A.air = g.position.y > floor + 0.5; A.glide = A.air && me.y - ground(me.x, me.z, me.y) > 1.5
    if (d > 0.25) { let turn = Math.atan2(dx, dz) - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); g.rotation.y += turn * (1 - Math.exp(-9 * dt)) }
  })
  return <group ref={ref} scale={0.58}><Hero anim={anim} coat={coat} cape={cape} hat="none" /></group>
}

function Player() {
  const root = useRef<THREE.Group>(null!), shade = useRef<THREE.Mesh>(null!), sun = useRef<THREE.DirectionalLight>(null!), trail = useRef<THREE.Group>(null!)
  const anim = useRef(restAnim()), { camera, gl } = useThree()
  const st = useRef({ vy: 0, jumps: 0, on: true, dash: 0, cool: 0, dir: Math.PI, safe: me.clone(), look: me.clone(), slip: 0, first: true })
  const [pop, setPop] = useState(0), popAt = useRef<V3>([0, 0, 0])
  const [popPos, setPopPos] = useState<V3>([0, 0, 0])

  useEffect(() => {
    const spot = useGame.getState().spot
    if (spot) { me.set(spot[0], height(...spot) + 0.1, spot[1]); st.current.look.copy(me); st.current.safe.copy(me)
      input.yaw = Math.atan2(-spot[0], -spot[1]); st.current.dir = input.yaw + Math.PI }
    if (import.meta.env.DEV) Object.assign(window, { cat: { me, input } }) // for poking at in the console
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    const down = (e: KeyboardEvent) => {
      if (typing(e) || useGame.getState().panel) return
      if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
      if (!e.repeat) { if (e.code === 'Space') input.jump = true; if (e.code.startsWith('Shift')) input.dash = true }
      input.keys.add(e.code)
    }
    const up = (e: KeyboardEvent) => input.keys.delete(e.code), clear = () => { input.keys.clear(); input.x = input.y = 0 }
    let drag: number | null = null, px = 0, py = 0
    const el = gl.domElement
    const pd = (e: PointerEvent) => { drag = e.pointerId; px = e.clientX; py = e.clientY }
    const pm = (e: PointerEvent) => { if (drag !== e.pointerId) return; input.yaw -= (e.clientX - px) * 0.0052; input.pitch = Math.min(1.15, Math.max(0.05, input.pitch + (e.clientY - py) * 0.004)); px = e.clientX; py = e.clientY }
    const pu = (e: PointerEvent) => { if (drag === e.pointerId) drag = null }
    const wh = (e: WheelEvent) => { e.preventDefault(); input.dist = Math.min(18, Math.max(5, input.dist + e.deltaY * 0.008)) }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear)
    el.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); el.addEventListener('wheel', wh, { passive: false })
    return () => {
      clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear)
      el.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); el.removeEventListener('wheel', wh)
      useGame.setState({ spot: [me.x, me.z] })
    }
  }, [gl])

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.04), s = st.current, k = input.keys, A = anim.current, paused = !!useGame.getState().panel
    let ix = input.x + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0)
    let iy = input.y + (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0)
    if (paused || s.slip > 0) { ix = iy = 0 }
    s.slip = Math.max(0, s.slip - dt); s.cool = Math.max(0, s.cool - dt)
    const L = Math.hypot(ix, iy), moving = L > 0.12
    if (L > 1) { ix /= L; iy /= L }
    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw)
    let dx = ix * cos - iy * sin, dz = -ix * sin - iy * cos
    if (moving) { s.dir = Math.atan2(dx, dz); input.yaw -= ix * dt * 0.7 }
    if (input.dash) { input.dash = false; if (hasRelic('writing') && s.cool <= 0 && !paused) { s.dash = 0.32; s.cool = 0.8; sfx('dash') } }
    let v = 8.2
    if (s.dash > 0) { s.dash -= dt; v = 25; dx = Math.sin(s.dir); dz = Math.cos(s.dir); s.vy = Math.max(s.vy, 0) }
    trail.current.visible = s.dash > 0

    // walk, sliding along anything too steep or solid
    const move = (mx: number, mz: number) => {
      const nx = me.x + mx, nz = me.z + mz, d = Math.hypot(mx, mz)
      if (d < 1e-5) return
      const now = ground(me.x, me.z, me.y), then = ground(nx, nz, me.y)
      if (then > me.y + 0.12 && (then - now) / d > 1.5) return
      me.x = nx; me.z = nz
    }
    move(dx * v * dt, 0); move(0, dz * v * dt)
    for (const b of SOLID) {
      const ox = me.x - b.x, oz = me.z - b.z, d = Math.hypot(ox, oz), r = b.r + 0.35
      if (d < r && me.y < b.top - 0.35 && d > 0.001 && b.top > 0) { me.x = b.x + (ox / d) * r; me.z = b.z + (oz / d) * r }
    }

    if (input.jump) {
      input.jump = false
      if (!paused && (s.on || s.jumps < (hasRelic('math') ? 2 : 1))) { s.vy = s.on ? 9.6 : 9; s.jumps = s.on ? 1 : 2; s.on = false; sfx('jump') }
    }
    const holding = k.has('Space') || k.has('glide')
    A.glide = !s.on && s.vy < 0 && holding && hasRelic('science')
    s.vy -= 25 * dt
    if (A.glide) s.vy = Math.max(s.vy, -1.5)
    me.y += s.vy * dt
    const g = ground(me.x, me.z, me.y)
    if (me.y <= g || (s.on && me.y - g < 0.45 && s.vy <= 0)) {
      me.y = g; s.vy = 0; s.on = true; s.jumps = 0
      if (g > 0.9) s.safe.copy(me)
    } else if (s.on && me.y - g >= 0.45) { s.on = false; s.jumps = 1 }
    if (me.y < -0.55) { sfx('splash'); useGame.getState().say('Cats and water do not mix.'); me.copy(s.safe); s.vy = 0; s.slip = 0.5; popAt.current = [me.x, me.y + 0.6, me.z]; setPopPos(popAt.current); setPop(p => p + 1) }

    A.speed = moving || s.dash > 0 ? v * Math.min(1, L || 1) : 0; A.air = !s.on; A.hurt = s.slip > 0.2
    root.current.position.copy(me)
    let turn = s.dir - root.current.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); root.current.rotation.y += turn * (1 - Math.exp(-14 * dt))
    shade.current.position.set(me.x, g + 0.05, me.z); shade.current.scale.setScalar(Math.max(0.3, 1 - (me.y - g) * 0.1))
    sun.current.position.set(me.x + 16, me.y + 30, me.z + 14); sun.current.target.position.copy(me); sun.current.target.updateMatrixWorld()

    // third-person camera
    s.look.lerp(me, s.first ? 1 : 1 - Math.exp(-9 * dt))
    const c = Math.cos(input.pitch), want = new THREE.Vector3(s.look.x + Math.sin(input.yaw) * c * input.dist, s.look.y + 1.5 + Math.sin(input.pitch) * input.dist, s.look.z + Math.cos(input.yaw) * c * input.dist)
    want.y = Math.max(want.y, height(want.x, want.z) + 1.1, 0.8)
    camera.position.lerp(want, s.first ? 1 : 1 - Math.exp(-12 * dt)); camera.lookAt(s.look.x, s.look.y + 2.3, s.look.z); s.first = false

    // pickups and doorways
    const game = useGame.getState()
    for (const f of FISH) if (Math.hypot(f.x - me.x, f.y - me.y - 0.7, f.z - me.z) < 1.35 && !game.fish.includes(f.id) && (!f.hidden || hasRelic('reading'))) { game.pick(f.id); sfx('fish'); setPopPos([f.x, f.y, f.z]); setPop(p => p + 1) }
    let near: Near = MODULE_IDS.find(id => Math.hypot(SHRINES[id].x - me.x, SHRINES[id].z - me.z) < 6.4) ?? null
    if (!near) near = Math.hypot(me.x - TAILOR.x, me.z - TAILOR.z) < 4.2 ? 'tailor' : Math.hypot(me.x - GATE.x, me.z - GATE.z) < 4.2 ? 'gate' : Math.hypot(me.x - FAIR.x, me.z - FAIR.z) < 4.4 ? 'fair' : Math.hypot(me.x, me.z) < 3.6 ? 'fire' : null
    if (near !== game.near) useGame.setState({ near })
  })
  return (
    <>
      <group ref={root} rotation={[0, Math.PI, 0]}><Hero anim={anim} /><group ref={trail} visible={false}>{[0, 1, 2, 3].map(i => <M key={i} g="cone" a={[0.45 - i * 0.08, 1.4, 7]} c="#ff9a3c" glow={1.8} op={0.8 - i * 0.15} p={[0, 0.7, -0.7 - i * 0.6]} r={[-Math.PI / 2, 0, 0]} />)}</group></group>
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]} geometry={geo('circle', [0.42, 20])} material={mat({ c: '#16321c', op: 0.35, glow: 1 })} raycast={() => null} />
      <directionalLight ref={sun} intensity={2.7} color="#fff0cf" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.08}><orthographicCamera attach="shadow-camera" args={[-34, 34, 34, -34, 1, 90]} /></directionalLight>
      <Burst go={pop} p={popPos} c="#9fe0ff" n={18} />
    </>
  )
}

/** Slow fly-round behind the title screen. */
function Flyby() {
  const { camera, size } = useThree(), t = useRef(0.5), still = useMemo(calm, [])
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera
    // Leave room for the title on the left (or above, on tall screens).
    if (sideBySide(size.width, size.height)) c.setViewOffset(size.width, size.height, -size.width * 0.15, 0, size.width, size.height); else c.setViewOffset(size.width, size.height, 0, -size.height * 0.24, size.width, size.height)
    return () => { c.clearViewOffset() }
  }, [camera, size])
  useFrame((_, dt) => { if (!still) t.current += Math.min(dt, 0.05) * 0.035; const a = Math.sin(t.current) * 0.45; camera.position.set(Math.sin(a) * 6 + 0.8, 4, 3 + Math.cos(a) * (sideBySide(size.width, size.height) ? 7.4 : 10.5)); camera.lookAt(0.8, 3.9, 0) })
  return (
    <>
      <group position={[1.4, height(1.4, 4.2), 4.2]} rotation={[0, 0.2, 0]} scale={1.3}><Hero /></group>
      <directionalLight position={[16, 30, 24]} intensity={2.7} color="#fff0cf" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.08}><orthographicCamera attach="shadow-camera" args={[-34, 34, 34, -34, 1, 90]} /></directionalLight>
    </>
  )
}

/** Drops to the light renderer if the machine cannot hold a steady frame rate. */
function Pace() {
  const n = useRef(0), t = useRef(0)
  useFrame((_, dt) => {
    if (n.current < 0 || document.hidden) return
    n.current++
    if (n.current > 40) t.current += dt
    if (n.current === 160) { const fps = 120 / t.current; n.current = -1; if (fps < 26 && useGame.getState().quality === 'high') { useGame.setState({ quality: 'low' }); useGame.getState().say('Switched to lighter graphics. You can change this in Settings.') } }
  })
  return null
}

export function World({ title = false }: { title?: boolean }) {
  const high = useGame(s => s.quality === 'high')
  return (
    <>
      <Sky top="#2f86e4" low="#d6f4f4" /><fog attach="fog" args={['#d6f4f4', 70, 260]} />
      <hemisphereLight args={['#e4f3ff', '#7fa06a', 1.45]} />
      <Clouds n={16} r={165} y={26} size={2.2} />
      <Land /><Sea /><Grass key={high ? 'h' : 'l'} n={high ? (touchy() ? 18000 : 34000) : 6000} /><Woods /><Span /><Camp /><School />
      {MODULE_IDS.map(id => <Shrine key={id} id={id} />)}
      {PILLARS.map((p, i) => <group key={i} position={[p.x, p.top - 3.4, p.z]}><M g="cyl" a={[1.25, 1.5, 3.4, 9]} c="#b7ad9c" p={[0, 1.7, 0]} o={0.05} flat /><M g="cyl" a={[1.42, 1.3, 0.3, 9]} c="#7ed04c" p={[0, 3.26, 0]} o={0.04} /></group>)}
      {ISLES.slice(1).map(([x, z, , y], i) => <M key={i} g="cyl" a={[0.5, 0.8, 26, 12, 1, 1] as number[]} c="#9fe0ff" add two op={0.16} p={[x, y + 13, z]} />)}
      <Motes n={high ? 70 : 24} r={46} h={9} size={0.09} c="#fff6bf" />
      {title ? <Flyby /> : <><Player /><Litter /><Pace /></>}
    </>
  )
}
