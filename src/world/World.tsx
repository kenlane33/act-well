import { DOWN, stand, UP } from './camera'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Hero, restAnim, Sitter } from '../engine/Cat'
import { island, sfx } from '../engine/audio'
import { Beam, Bushes, Flame, flower, gem, Lots, moss, mushroom, rock, Trees, wind, type Spot } from '../engine/nature'
import { sculpt, type Blob } from '../engine/sculpt'
import { emit, Particles } from '../engine/particles'
import { Clouds, sideBySide, Sky } from '../engine/stage'
import { Bob, build, geo, M, mat, Model, NOISE, painted, Sign } from '../engine/toon'
import { HALL_LIST, MODULES } from '../modules'
import { calm, hasRelic, MODULE_IDS, useGame, touchy, useRelic, type Coat, type ModuleId, type Near } from '../store'
import { Hearth, menhir, MoonGate, Plaza, SHRINE, Span, Tailoring, Tent } from './Buildings'
import { BRIDGE, FAIR, FIRE, FISH, GATE, height, ISLES, noise, PILLARS, SHRINES, SPAWN, TAILOR, TREES, type Block, type Tree } from './terrain'
import { blocked, keepOut, readWalls } from './walls'

/** Input shared between keyboard, mouse and the on-screen stick. */
export const input = { x: 0, y: 0, keys: new Set<string>(), jump: false, dash: false, yaw: 0, pitch: 0.2, dist: 9 }

const BIOME: [ModuleId, string, number][] = [['reading', '#7f74c8', 21], ['science', '#46bd98', 14], ['writing', '#a5705c', 14], ['math', '#cdb85c', 15]]
const C1 = new THREE.Color(), C2 = new THREE.Color()
/** The turf colour at a spot, shared by the ground and the grass that grows on it. */
function turf(x: number, z: number, out: THREE.Color) {
  const k = noise(x * 0.09 + 4, z * 0.09), q = noise(x * 0.16, z * 0.16)
  out.set('#58a848').lerp(C1.set('#a4cd5c'), Math.min(1, Math.max(0, k * 1.5 - 0.3)))
  for (const [id, hex, r] of BIOME) { const d = Math.hypot(x - SHRINES[id].x, z - SHRINES[id].z) + (q - 0.5) * 8; if (d < r) out.lerp(C2.set(hex), Math.min(1, (r - d) / 7) * 0.78) }
  return out
}
/** 0 on turf, 1 on the worn ways between the camp and the shrines. */
function trodden(x: number, z: number) {
  const k = noise(x * 0.16, z * 0.16), ease = (v: number) => Math.min(1, Math.max(0, v))
  let w = ease((5.6 + k - Math.hypot(x, z)) / 1.6)
  for (const id of MODULE_IDS) { const s = SHRINES[id], L = Math.hypot(s.x, s.z), a = (x * s.x + z * s.z) / L, bend = Math.sin(a * 0.22) * 0.5; if (a > 3 && a < L - 3) w = Math.max(w, ease((1.7 + k * 0.6 - Math.abs((x * s.z - z * s.x) / L + bend)) / 1.1)) }
  return w
}
const dapple = (x: number, z: number) => { let v = 0; for (const t of TREES) { const d = Math.hypot(x - t.x - 0.7 * t.s, z - t.z - 0.6 * t.s) / (2.3 * t.s); if (d < 1) v = Math.max(v, 1 - d * d) } return v }

const landMat = painted({ vertexColors: true, id: 'land', rim: 0, brush: 0, vhead: 'attribute vec2 wear; varying vec2 vWear; varying vec3 vUp;', vert: 'vWear = wear; vUp = normal;', uniforms: { wt: wind },
  head: 'varying vec2 vWear; varying vec3 vUp; uniform float wt;',
  frag: `{ vec3 w=vWorld; float n=noise3(vec3(w.xz*.35,1.)), n2=noise3(vec3(w.xz*1.4,3.)), n3=noise3(vec3(w.xz*5.5,5.)), n4=noise3(vec3(w.xz*vec2(16.,9.),7.));
    vec3 g=diffuseColor.rgb*(.80+.26*n+.20*n2); g=mix(g,g*vec3(1.22,1.13,.72),smoothstep(.56,.72,n2)*.35); g*=.90+.12*n3+.10*n4; g*=1.-.34*vWear.y;
    float gust=noise3(vec3(w.x*.085-wt*.42,w.z*.085-wt*.26,wt*.05)); g*=1.+.15*smoothstep(.55,.8,gust);
    float p=smoothstep(.40,.56,vWear.x+(n2-.5)*.42+(n3-.5)*.22); vec2 cu=w.xz*1.15+vec2(n,n2)*.35, ci=floor(cu); float d1=9., d2=9., id=0.;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=vec2(x,y); vec3 hh=vec3(hash3(vec3(ci+q,2.)),hash3(vec3(ci+q,5.)),hash3(vec3(ci+q,9.)))*2.-1.; float d=length(q+.5+hh.xy*.38-fract(cu)); if(d<d1){d2=d1;d1=d;id=hh.z;} else if(d<d2) d2=d; }
    float stone=smoothstep(.06,.15,d2-d1)*smoothstep(.5,.72,vWear.x+(n-.5)*.3)*step(-.35,id); vec3 dirt=vec3(.70,.50,.31)*(.82+.30*n2+.12*n4); vec3 slab=mix(vec3(.80,.72,.60),vec3(.90,.83,.70),id*.5+.5)*(.88+.18*n3); slab*=.86+.14*smoothstep(.12,.3,d2-d1);
    vec3 path=mix(dirt,slab,stone); float lip=smoothstep(.30,.42,vWear.x+(n2-.5)*.42+(n3-.5)*.22)*(1.-p); g*=1.-.22*lip; vec3 c=mix(g,path,p);
    float sand=smoothstep(1.15,.72,w.y+(n2-.5)*.5+(n3-.5)*.18); vec3 sc=mix(vec3(.96,.83,.58),vec3(.99,.91,.70),n2)*(.93+.10*n4); sc=mix(sc,sc*vec3(.72,.70,.68),smoothstep(.34,.02,w.y)); sc*=1.-.05*sin(w.y*24.+n*8.); c=mix(c,sc,sand);
    float steep=smoothstep(.70,.60,vUp.y+(n3-.5)*.16+(n2-.5)*.10)*smoothstep(-1.,.1,w.y); float ly=w.y*2.1+n*1.6+n2*.5, lf=fract(ly), lid=hash3(vec3(floor(ly),2.,3.)), band=noise3(vec3(w.x*.6,w.y*2.6,w.z*.6)), crack=noise3(vec3(w.xz*3.4,floor(ly)*3.)); vec3 rock=mix(vec3(.50,.40,.42),vec3(.82,.70,.58),lid*.7+band*.3)*(.80+.22*n3); rock*=mix(.6,1.,smoothstep(.0,.16,lf))*(1.+.16*smoothstep(.78,.95,lf)); rock*=mix(.72,1.,smoothstep(.02,.07,abs(crack-.5))); c=mix(c,rock,steep); c*=1.-.30*smoothstep(.0,.5,steep)*(1.-steep);
    diffuseColor.rgb=c; }` })
function Land() {
  const g = useMemo(() => {
    const n = 230, S = 200, p = new THREE.PlaneGeometry(S, S, n, n)
    p.rotateX(-Math.PI / 2)
    const pos = p.attributes.position, col = new Float32Array(pos.count * 3), wear = new Float32Array(pos.count * 2), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h)
      if (h < -2) continue
      turf(x, z, c).toArray(col, i * 3); wear[i * 2] = trodden(x, z); wear[i * 2 + 1] = dapple(x, z)
    }
    p.setAttribute('color', new THREE.BufferAttribute(col, 3)); p.setAttribute('wear', new THREE.BufferAttribute(wear, 2)); p.computeVertexNormals()
    return p
  }, [])
  return <mesh geometry={g} material={landMat} receiveShadow />
}

const SUN = new THREE.Vector3(0.42, 0.36, -0.83).normalize(), HAZE = '#d9eef6'
function Sea() {
  const m = useMemo(() => {
    const N = 256, S = 200, d = new Uint8Array(N * N * 4)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const h = height((i / (N - 1) - 0.5) * S, (j / (N - 1) - 0.5) * S), o = (j * N + i) * 4
      d[o] = Math.max(0, Math.min(255, (h + 3.2) / 3.4 * 255)); d[o + 3] = 255
    }
    const tex = new THREE.DataTexture(d, N, N); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true
    return new THREE.ShaderMaterial({
      uniforms: { t: wind, land: { value: tex }, far: { value: new THREE.Color(HAZE) }, sun: { value: SUN } },
      vertexShader: 'varying vec3 w; varying float z; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; vec4 v=viewMatrix*vec4(w,1.); z=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `varying vec3 w; varying float z; uniform float t; uniform sampler2D land; uniform vec3 far; uniform vec3 sun;
        ${NOISE}
        vec2 h(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
        float cell(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8., b=8.;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=.5+.5*sin(t*.7+6.28*h(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
        float swell(vec2 p){ return noise3(vec3(p*.32+t*.12,t*.18))+.5*noise3(vec3(p*.85-t*.2,t*.3))+.22*noise3(vec3(p*2.3+t*.35,t*.5)); }
        void main(){
          vec2 uv=w.xz/200.+.5; float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
          vec3 eye=normalize(cameraPosition-w); float near=exp(-z*.016), e=.35;
          float s0=swell(w.xz); vec3 n=normalize(vec3((s0-swell(w.xz+vec2(e,0.)))*.5*(near+.25),1.,(s0-swell(w.xz+vec2(0.,e)))*.5*(near+.25)));
          float g=texture2D(land,uv+n.xz*.004).r*inside;
          vec3 c=mix(vec3(.012,.17,.42),vec3(.02,.40,.58),smoothstep(0.,.5,g)); c=mix(c,vec3(.10,.68,.66),smoothstep(.45,.82,g)); c=mix(c,vec3(.42,.86,.74),smoothstep(.80,.92,g)); c*=.90+.16*s0;
          float lines=1.-smoothstep(.01,.09,cell(w.xz*.2+n.xz*.8)); c=mix(c,vec3(.55,.93,.95),lines*(.18+.4*smoothstep(.3,.8,g))*near);
          float fr=pow(1.-max(dot(eye,n),0.),4.); c=mix(c,mix(vec3(.42,.70,.95),far,.45),fr*.72);
          vec3 r=reflect(-eye,normalize(mix(vec3(0.,1.,0.),n,1.6))); float gl=pow(max(dot(r,sun),0.),130.); c+=vec3(1.5,1.3,.95)*smoothstep(.18,.6,gl)*.95+vec3(1.,.85,.6)*pow(max(dot(r,sun),0.),12.)*.16;
          float shore=g+sin(t*1.1+w.x*.35+w.z*.3)*.016+(noise3(vec3(w.xz*1.3,t*.3))-.5)*.05; float lace=smoothstep(.35,.6,noise3(vec3(w.xz*3.2,t*.35)));
          float foam=smoothstep(.885,.905,shore)+(smoothstep(.79,.80,shore)-smoothstep(.815,.85,shore))*.75*lace+(smoothstep(.70,.71,shore)-smoothstep(.72,.75,shore))*.4*lace;
          c=mix(c,vec3(1.),clamp(foam,0.,1.)*.92); c=mix(c,far,smoothstep(70.,280.,z));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    })
  }, [])
  return <mesh geometry={geo('plane', [640, 640])} material={m} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} />
}

/** Ridges fading into the haze, so the sea has a far side. */
function Ridges() {
  const gs = useMemo(() => [[285, 40, 1, '#9fc3e6'], [262, 25, 5, '#86b4d6'], [240, 13, 9, '#7db0c4']].map(([R, H, seed, c]) => {
    const n = 220, P: number[] = [], C: number[] = [], I: number[] = [], a = new THREE.Color(c as string), b = new THREE.Color(HAZE), q = new THREE.Color()
    for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, s = seed as number, gap = Math.max(0, Math.sin(t * 2 + s) * 0.6 + Math.sin(t * 3.0 + s * 2) * 0.5 + 0.25), k = (0.35 + 0.65 * Math.abs(Math.sin(t * 9 + s) * Math.cos(t * 5 + s * 3)) + 0.18 * Math.abs(Math.sin(t * 31 + s)) + 0.08 * Math.sin(t * 83)) * gap
      for (const y of [-3, k * (H as number)]) { P.push(Math.cos(t) * (R as number), y, Math.sin(t) * (R as number)); q.copy(b).lerp(a, Math.min(1, Math.max(0, y / 14))).toArray(C, C.length) } if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g
  }), [])
  const m = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), [])
  return <>{gs.map((g, i) => <mesh key={i} geometry={g} material={m} raycast={() => null} renderOrder={-6 + i * 0.1} />)}</>
}

const clear = (x: number, z: number, room = 5.2) => trodden(x, z) < 0.25 && !MODULE_IDS.some(id => Math.hypot(x - SHRINES[id].x, z - SHRINES[id].z) < room) && [TAILOR, FAIR, GATE].every(q => Math.hypot(x - q.x, z - q.z) < 90 && Math.hypot(x - q.x, z - q.z) > 3.2)
function Grass({ n }: { n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { t: wind, cat: { value: new THREE.Vector3() }, far: { value: new THREE.Color(HAZE) } },
    vertexShader: `varying float k; varying vec3 c; varying float z; varying float gu; uniform float t; uniform vec3 cat; ${NOISE}
      void main(){ k=position.y/.62; c=instanceColor; vec4 w=instanceMatrix*vec4(position,1.); vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        gu=noise3(vec3(o.x*.085-t*.42,o.z*.085-t*.26,t*.05)); float b=smoothstep(.42,.8,gu), s=sin(t*2.1+o.x*.5+o.z*.4)*.05+b*.34+sin(t*5.+o.x*1.3)*.05*b; w.x+=s*k*k; w.z+=s*.6*k*k; w.y-=b*.08*k;
        vec2 d=o.xz-cat.xz; float q=smoothstep(1.25,.25,length(d))*step(abs(o.y-cat.y),1.5); w.xz+=normalize(d+.001)*q*.42*k; w.y-=q*.26*k;
        vec4 v=viewMatrix*w; z=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float k; varying vec3 c; varying float z; varying float gu; uniform vec3 far; void main(){ vec3 q=mix(c*.80,c*1.22+vec3(.10,.09,.0),k*k); q*=1.+.30*smoothstep(.55,.8,gu)*k; gl_FragColor=vec4(mix(q,far,smoothstep(50.,190.,z)*.8),1.);\n#include <colorspace_fragment>\n}',
  }), [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color()
    let i = 0
    for (let g = 0; i < n && g < n * 9; g++) {
      const x = (Math.random() - 0.5) * 108, z = (Math.random() - 0.5) * 108, k = noise(x * 0.16, z * 0.16)
      if (k < 0.3 || (Math.random() > 0.5 && k < 0.5)) continue
      const h = height(x, z)
      if (h < 1.05 || !clear(x, z) || Math.abs(height(x + 0.8, z) - h) > 0.75 || Math.abs(height(x, z + 0.8) - h) > 0.75) continue
      o.position.set(x, h - 0.03, z); o.rotation.set(0, Math.random() * 6.3, 0); const s = 0.75 + Math.random() * 0.5 + (k > 0.62 ? 0.25 : 0); o.scale.set(s, s * (0.7 + Math.random() * 0.45), s); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix)
      turf(x, z, c).multiplyScalar((0.96 + Math.random() * 0.16) * (1 - 0.32 * dapple(x, z))); ref.current.setColorAt(i, c); i++
    }
    ref.current.count = i; ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [n])
  useFrame(() => { m.uniforms.cat.value.copy(me) })
  // five bent blades to a tuft
  const tuftGeo = useMemo(() => { const P: number[] = [], I: number[] = []; for (let b = 0; b < 5; b++) { const a = b * 2.4, r = 0.05 + b * 0.028, H = 0.62 - b * 0.055, w = 0.036, lean = 0.13 + b * 0.02, cx = Math.cos(a), cz = Math.sin(a), o = P.length / 3; for (const [y, ww] of [[0, 1], [0.55, 0.75], [1, 0]]) for (const s of ww ? [-1, 1] : [0]) { const l = r + lean * y * y; P.push(cx * l - cz * s * w * ww, y * H, cz * l + cx * s * w * ww) } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g }, [])
  // three only declares instanceColor once the attribute exists, so it is created up front
  const colors = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), [n])
  return <instancedMesh key={n} ref={ref} args={[tuftGeo, m, n]} instanceColor={colors} frustumCulled={false} raycast={() => null} />
}

const seeded = (i: number, k: number) => { const s = Math.sin(i * 91.7 + k * 47.3) * 24634.63; return s - Math.floor(s) }
/** Everything that grows or was left lying about. None of it blocks the way. */
function Woods() {
  const w = useMemo(() => {
    const strew = (k: number, n: number, ok: (x: number, z: number, h: number) => boolean, s = [0.8, 1.3], room = 6.4): Spot[] => { const out: Spot[] = []; for (let i = 0; out.length < n && i < n * 30; i++) { const x = (seeded(i, k) - 0.5) * 104, z = (seeded(i, k + 1) - 0.5) * 104, h = height(x, z); if (h > 0.2 && clear(x, z, room) && Math.abs(height(x + 0.7, z) - h) < 0.6 && ok(x, z, h)) out.push({ x, y: h - 0.02, z, s: s[0] + seeded(i, k + 2) * (s[1] - s[0]), r: seeded(i, k + 3) * 6.3 }) } return out }
    const pick = (f: (t: Tree, i: number) => boolean): Spot[] => TREES.filter(f).map((t, i) => ({ ...t, r: i * 1.7 }))
    const soft = (x: number, z: number, h: number) => h > 1.2 && noise(x * 0.16, z * 0.16) > 0.42, pink = (i: number) => i % 3 === 0
    return {
      round: pick((t, i) => t.kind === 'round' && !pink(i)), pine: pick(t => t.kind === 'pine'), violet: pick(t => t.kind === 'violet'), blossom: pick((t, i) => t.kind === 'round' && pink(i)),
      bush: strew(11, 60, (_, __, h) => h > 1.2, [0.7, 1.35]), rocks: strew(21, 34, () => true, [0.35, 0.95]), rocks2: strew(26, 26, () => true, [0.3, 0.8]),
      white: strew(31, 150, soft, [0.8, 1.3]), gold: strew(41, 110, soft, [0.8, 1.3]), rose: strew(51, 110, soft, [0.8, 1.3]), blue: strew(61, 90, (x, z, h) => h > 1.2 && Math.hypot(x - 37, z + 12) < 24, [0.8, 1.4]),
      mush: TREES.filter((_, i) => i % 3 === 0).map((t, i) => { const x = t.x + Math.cos(i * 2.1) * 0.9 * t.s, z = t.z + Math.sin(i * 2.1) * 0.9 * t.s; return { x, z, y: height(x, z) - 0.03, s: 0.9 + (i % 4) * 0.2 } }),
    }
  }, [])
  return (
    <>
      <Trees kind="round" at={w.round} /><Trees kind="pine" at={w.pine} />{w.violet.length > 0 && <Trees kind="violet" at={w.violet} />}{w.blossom.length > 0 && <Trees kind="blossom" at={w.blossom} />}
      <Bushes at={w.bush} /><Lots of={rock(1)} at={w.rocks} o={0.03} /><Lots of={rock(2)} at={w.rocks2} o={0.03} />
      <Lots of={flower('#ffffff')} at={w.white} cast={false} /><Lots of={flower('#ffd23f', '#ff9a3c')} at={w.gold} cast={false} /><Lots of={flower('#ff7fa8', '#fff3b0')} at={w.rose} cast={false} /><Lots of={flower('#8f8cff', '#fff3b0')} at={w.blue} cast={false} />
      <Lots of={mushroom('#e8554a')} at={w.mush} cast={false} />
    </>
  )
}

/** Butterflies over the meadow and gulls over the shore. */
function Wings() {
  const ref = useRef<THREE.Group>(null!)
  const wing = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1, 0, -0.75, 0, 0, 0.1, 1, 0, -0.75, 0.75, 0, 0.35, 0, 0, 0.1, 0, 0, 0.1, 0.75, 0, 0.35, 0.3, 0, 0.7], 3)); g.computeVertexNormals(); return g }, [])
  const gull = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 1.1, 0.12, -0.12, 0, 0, 0.25, 1.1, 0.12, -0.12, 2.3, -0.02, 0.35, 0, 0, 0.25], 3)); g.computeVertexNormals(); return g }, [])
  const list = useMemo(() => Array.from({ length: 26 }, (_, i) => { const bird = i > 17, a = seeded(i, 1) * 6.28, r = bird ? 38 + seeded(i, 2) * 25 : 5 + seeded(i, 2) * 26; return { bird, x: Math.cos(a) * r, z: Math.sin(a) * r, c: bird ? '#ffffff' : ['#ffb52e', '#7dd8ff', '#ff8fb4', '#fff3c0'][i % 4], k: seeded(i, 5) * 9 } }), [])
  useFrame(s => {
    const t = s.clock.elapsedTime
    ref.current.children.forEach((g, i) => { const q = list[i], v = q.bird ? 0.16 : 0.5, R = q.bird ? 12 : 2.4, a = t * v + q.k, x = q.x + Math.cos(a) * R, z = q.z + Math.sin(a * (q.bird ? 1 : 1.7)) * R, y = q.bird ? 13 + Math.sin(a * 2) * 2.5 : Math.max(0.6, height(x, z)) + 1 + Math.sin(t * 2.2 + q.k) * 0.45
      g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); g.position.set(x, y, z); const f = q.bird ? Math.sin(t * 4 + q.k) * 0.35 * Math.max(0, Math.sin(t * 0.7 + q.k)) + 0.12 : Math.sin(t * 15 + q.k) * 0.95 + 0.25; g.children[0].rotation.z = f; g.children[1].rotation.z = -f })
  })
  return <group ref={ref}>{list.map((q, i) => <group key={i} scale={q.bird ? 0.62 : 0.17}><mesh geometry={q.bird ? gull : wing} material={mat({ c: q.c, two: true, glow: 1 })} raycast={() => null} /><group scale={[-1, 1, 1]}><mesh geometry={q.bird ? gull : wing} material={mat({ c: q.c, two: true, glow: 1 })} raycast={() => null} /></group></group>)}</group>
}

function Shrine({ id }: { id: ModuleId }) {
  const s = SHRINES[id], m = MODULES[id], done = useRelic(id), B = SHRINE[id], y = height(s.x, s.z)
  return (
    <group position={[s.x, y, s.z]} rotation={[0, s.face, 0]}>
      <Plaza accent={m.theme.accent} done={done} />
      <group name="wall"><B /><group position={id === 'math' ? [1.75, 0.14, 3.1] : [2.45, 0.14, 2.5]} rotation={[0, -0.5, 0]}><Sitter coat={m.guide.coat} scale={1.05} /></group></group>
      <Billboard y={id === 'reading' ? 12.6 : 9.8}><Sign text={m.section} w={6} h={1.5} max={1.4} font="display" /><Sign text={done ? 'Relic won' : m.shrine} w={6} h={0.6} max={0.5} position={[0, -0.95, 0]} /></Billboard>
    </group>
  )
}
function Billboard({ y, children }: { y: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null!), q = useMemo(() => new THREE.Quaternion(), [])
  useFrame(s => { ref.current.parent!.getWorldQuaternion(q).invert(); ref.current.quaternion.copy(q.multiply(s.camera.quaternion)) })
  return <group ref={ref} position={[0, y, 0]}>{children}</group>
}

const fishGeo = (c: string) => sculpt('fish', [{ p: [0, 0, 0.05], r: [0.13, 0.22, 0.34], c }, { s: 'cap', p: [0, 0, -0.18], b: [0, 0, -0.36], r: [0.09, 0.03], c, k: 0.08, sq: [0.7, 1, 1] }, { s: 'cap', p: [0, 0, -0.34], b: [0, 0.22, -0.56], r: [0.06, 0.012], c, k: 0.03, sq: [0.6, 1, 1] }, { s: 'cap', p: [0, 0, -0.34], b: [0, -0.2, -0.55], r: [0.06, 0.012], c, k: 0.03, sq: [0.6, 1, 1] }, { s: 'cap', p: [0, 0.16, 0.08], b: [0, 0.34, -0.12], r: [0.07, 0.012], c, k: 0.05, sq: [0.5, 1, 1] }, { p: [0, -0.16, 0.12], r: [0.14, 0.12, 0.26], c: '#ffffff', paint: 0.06 }], 0.024)
function FishModel({ hidden }: { hidden?: boolean }) {
  const c = hidden ? '#a878ff' : '#38b4ff', hi = hidden ? '#dcc6ff' : '#a6e8ff'
  return <Bob spin={1.8} h={0.15}><mesh geometry={fishGeo(c)} material={gem} castShadow raycast={() => null} />{[-1, 1].map(k => <M key={k} g="ball" a={[0.035, 10, 8]} c="#1b1230" p={[k * 0.105, 0.05, 0.26]} />)}<M g="torus" a={[0.6, 0.02, 6, 36]} c={hi} glow={1.5} r={[0, Math.PI / 2, 0]} /><group rotation={[0.9, 0.5, 0]}><M g="torus" a={[0.66, 0.011, 6, 36]} c={hi} glow={1.3} /></group></Bob>
}
function School() {
  const got = useGame(s => s.fish), lens = useRelic('reading')
  return <>{FISH.filter(f => !got.includes(f.id) && (!f.hidden || lens)).map(f => <group key={f.id} position={[f.x, f.y, f.z]}><FishModel hidden={f.hidden} /></group>)}</>
}

function Camp() {
  const prog = useGame(s => s.progress), y = height(0, 0)
  const cleared = MODULE_IDS.filter(id => prog[id].trial !== null).length
  return (
    <group name="wall" position={[FIRE.x, y, FIRE.z]}>
      <Hearth />
      {MODULE_IDS.map((id, i) => { const a = -Math.PI / 2 + (i - 2) * 0.5, won = prog[id].trial !== null; return (
        <group key={id} position={[Math.cos(a) * 5.4, -0.1, Math.sin(a) * 5.4]} rotation={[0, i * 0.7, 0]}><Model of={menhir()} o={0.025} />{won ? <Bob position={[0, 1.85, 0]} spin={1.2}><M g="oct" a={[0.32, 0]} c={MODULES[id].theme.accent} glow={1.8} s={[0.8, 1.3, 0.8]} /></Bob> : <M g="oct" a={[0.17, 0]} c={MODULES[id].theme.accent} p={[0, 1.5, 0]} o={0.012} s={[0.8, 1.3, 0.8]} />}</group>) })}
      <group position={[TAILOR.x, 0, TAILOR.z]} rotation={[0, -2.2, 0]}><Tailoring /><Billboard y={4.9}><Sign text="Tailor" w={3} h={0.8} max={0.7} font="display" /></Billboard></group>
      <group position={[FAIR.x, 0, FAIR.z]} rotation={[0, -0.7, 0]}><group position={[0, 0, -0.6]}><Tent /></group><Billboard y={6.2}><Sign text="Festival" w={4} h={0.8} max={0.7} font="display" /></Billboard></group>
      <group position={[GATE.x, 0, GATE.z]} rotation={[0, 0.7, 0]}><MoonGate awake={cleared >= 2} /><Billboard y={7.4}><Sign text="Moon Gate" w={4} h={0.8} max={0.7} font="display" /></Billboard></group>
    </group>
  )
}

/** A mossy column of rock, worth a fish if you can get up there. */
const stack = () => build('stack', k => k.raw(moss(sculpt('stack', [{ s: 'cap', p: [0, -0.6, 0], b: [0, 2.6, 0], r: [1.35, 1.02], c: '#a89a94' }, { p: [0, 3.12, 0], r: [1.36, 0.28, 1.36], c: '#a89a94', k: 0.2 }, ...[0, 1, 2, 3, 4].map((i): Blob => ({ s: 'box', p: [Math.sin(i * 1.3) * 0.95, 0.3 + i * 0.5, Math.cos(i * 1.3) * 0.95], r: [0.45, 0.4, 0.4], e: 0.12, t: [0.2 * i, i, 0.2], c: i % 2 ? '#bcaea4' : '#988a88', k: 0.12 }))], 0.17, (x, y, z) => Math.sin(y * 5 + x) * 0.03 + Math.sin(x * 5) * Math.sin(z * 5) * 0.03), '#7cc84a', 0.6), null))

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
const SOLID = [...TRUNKS, ...WALLS, ...PILLARS.map(p => ({ ...p, r: p.r + 0.15 }))]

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
    g.position.x += dx * e; g.position.z += dz * e; keepOut(g.position, 0.28)
    const floor = ground(g.position.x, g.position.z, Math.max(goal.y, g.position.y)), up = Math.max(floor, goal.y)
    g.position.y += (up - g.position.y) * (1 - Math.exp(-10 * dt))
    const A = anim.current, v = d * e / Math.max(dt, 0.001); A.speed += (Math.min(9, v) - A.speed) * 0.2; A.air = g.position.y > floor + 0.5; A.glide = A.air && me.y - ground(me.x, me.z, me.y) > 1.5
    if (d > 0.25) { let turn = Math.atan2(dx, dz) - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); g.rotation.y += turn * (1 - Math.exp(-9 * dt)) }
  })
  return <group ref={ref} scale={0.58}><Hero anim={anim} coat={coat} cape={cape} hat="none" /></group>
}

function Player() {
  const root = useRef<THREE.Group>(null!), shade = useRef<THREE.Mesh>(null!), sun = useRef<THREE.DirectionalLight>(null!), trail = useRef<THREE.Group>(null!)
  const anim = useRef(restAnim()), { camera, gl, scene } = useThree()
  const st = useRef({ vy: 0, jumps: 0, on: true, dash: 0, cool: 0, dir: Math.PI, safe: me.clone(), look: me.clone(), slip: 0, first: true, stride: 0, puff: 0, fly: false, hear: 0 })

  useEffect(() => {
    readWalls(scene)
    const spot = useGame.getState().spot
    if (spot && !blocked(spot[0], spot[1], height(...spot), 0.35)) { me.set(spot[0], height(...spot) + 0.1, spot[1]); st.current.look.copy(me); st.current.safe.copy(me)
      input.yaw = Math.atan2(-spot[0], -spot[1]); st.current.dir = input.yaw + Math.PI }
    if (import.meta.env.DEV) Object.assign(window, { cat: { me, input, SOLID, ground, blocked } }) // for poking at in the console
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
    const pd = (e: PointerEvent) => { drag = e.pointerId; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId) } // any button; held even outside the window
    const pm = (e: PointerEvent) => { if (drag !== e.pointerId) return; input.yaw -= (e.clientX - px) * 0.0052; input.pitch = Math.min(DOWN, Math.max(UP, input.pitch + (e.clientY - py) * 0.004)); px = e.clientX; py = e.clientY }
    const pu = (e: PointerEvent) => { if (drag === e.pointerId) drag = null }
    const wh = (e: WheelEvent) => { e.preventDefault(); input.dist = Math.min(18, Math.max(5, input.dist + e.deltaY * 0.008)) }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear)
    el.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); el.addEventListener('wheel', wh, { passive: false })
    return () => {
      clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear)
      el.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); el.removeEventListener('wheel', wh)
      island(null); useGame.setState({ spot: [me.x, me.z] })
    }
  }, [gl, scene])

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
    if (input.dash) { input.dash = false; if (hasRelic('writing') && s.cool <= 0 && !paused) { s.dash = 0.32; s.cool = 0.8; sfx('dash'); emit('ring', [me.x, me.y + 0.5, me.z], { c: '#ffb04a' }) } }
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
    // in short steps, so that a dash cannot jump through a wall
    const bits = Math.ceil(v * dt / 0.2)
    for (let i = 0; i < bits; i++) { move(dx * v * dt / bits, 0); move(0, dz * v * dt / bits); keepOut(me, 0.35) }
    for (const b of SOLID) {
      const ox = me.x - b.x, oz = me.z - b.z, d = Math.hypot(ox, oz), r = b.r + 0.35
      if (d < r && me.y < b.top - 0.35 && d > 0.001 && b.top > 0) { me.x = b.x + (ox / d) * r; me.z = b.z + (oz / d) * r }
    }

    if (input.jump) {
      input.jump = false
      if (!paused && (s.on || s.jumps < (hasRelic('math') ? 2 : 1))) { s.vy = s.on ? 9.6 : 9; s.jumps = s.on ? 1 : 2; sfx(s.on ? 'jump' : 'double'); emit(s.on ? 'dust' : 'ring', [me.x, me.y + 0.1, me.z], s.on ? { n: 5 } : { c: '#ffe27a', n: 26, v: 0.55 }); s.on = false }
    }
    const holding = k.has('Space') || k.has('glide')
    A.glide = !s.on && s.vy < 0 && holding && hasRelic('science')
    if (A.glide && !s.fly) sfx('glide')
    s.fly = A.glide; s.puff -= dt
    if (s.puff <= 0 && (A.glide || s.dash > 0)) { s.puff = s.dash > 0 ? 0.016 : 0.05; if (s.dash > 0) emit('ember', [me.x, me.y + 0.5, me.z], { n: 3 }); else emit('trail', [me.x, me.y + 0.5, me.z]) }
    s.vy -= 25 * dt
    if (A.glide) s.vy = Math.max(s.vy, -1.5)
    me.y += s.vy * dt
    const g = ground(me.x, me.z, me.y)
    if (me.y <= g || (s.on && me.y - g < 0.45 && s.vy <= 0)) {
      if (!s.on && s.vy < -5) { sfx('land'); emit('dust', [me.x, g + 0.12, me.z], { n: 9 }) }
      me.y = g; s.vy = 0; s.on = true; s.jumps = 0
      if (g > 0.9) s.safe.copy(me)
    } else if (s.on && me.y - g >= 0.45) { s.on = false; s.jumps = 1 }
    if (me.y < -0.55) { sfx('splash'); emit('splash', [me.x, 0.1, me.z], { n: 60 }); emit('bubble', [me.x, 0, me.z]); useGame.getState().say('Cats and water do not mix.'); me.copy(s.safe); s.vy = 0; s.slip = 0.5; emit('splash', [me.x, me.y + 0.6, me.z], { n: 24, v: 0.6 }) }

    // paws on grass, sand or stone, and how much of the wind, the sea and the fire can be heard
    if (s.on && moving && !s.dash) {
      s.stride += v * Math.min(1, L) * dt
      if (s.stride > 2.05) { s.stride = 0; const raw = height(me.x, me.z), hard = g > raw + 0.3 || Object.values(SHRINES).some(q => Math.hypot(q.x - me.x, q.z - me.z) < 4.8); sfx(hard ? 'stone' : g < 1.1 ? 'sand' : 'step'); if (!hard) emit('dust', [me.x, g + 0.08, me.z], { n: 2, size: 0.62, v: 0.5, c: g < 1.1 ? ['#fff0cc'] : ['#e9f0c4', '#cfe09a'] }) }
    }
    if ((s.hear -= dt) < 0) { s.hear = 0.4; const out = Math.hypot(me.x, me.z); island({ wind: Math.min(1, 0.4 + me.y * 0.07), sea: Math.min(1, Math.max(0.05, (out - 24) / 24)), fire: Math.max(0, 1 - Math.hypot(me.x - FIRE.x, me.z - FIRE.z) / 9) ** 2 }) }

    A.speed = moving || s.dash > 0 ? v * Math.min(1, L || 1) : 0; A.air = !s.on; A.hurt = s.slip > 0.2
    root.current.position.copy(me)
    let turn = s.dir - root.current.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); root.current.rotation.y += turn * (1 - Math.exp(-14 * dt))
    shade.current.position.set(me.x, g + 0.05, me.z); shade.current.scale.setScalar(Math.max(0.3, 1 - (me.y - g) * 0.1))
    sun.current.position.set(me.x + 16, me.y + 30, me.z + 14); sun.current.target.position.copy(me); sun.current.target.updateMatrixWorld()

    // third-person camera
    s.look.lerp(me, s.first ? 1 : 1 - Math.exp(-9 * dt))
    const aim = new THREE.Vector3(), want = stand(s.look, input.yaw, input.pitch, input.dist)
    camera.position.lerp(aim.set(want.x, want.y, want.z), s.first ? 1 : 1 - Math.exp(-12 * dt)); camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 0.9) // the glide between two safe spots can still cross a hill
    camera.lookAt(s.look.x, s.look.y + 2.3, s.look.z); camera.rotateX(want.tilt); s.first = false

    // pickups and doorways
    const game = useGame.getState()
    for (const f of FISH) if (Math.hypot(f.x - me.x, f.y - me.y - 0.7, f.z - me.z) < 1.35 && !game.fish.includes(f.id) && (!f.hidden || hasRelic('reading'))) { game.pick(f.id); sfx('fish'); emit('star', [f.x, f.y, f.z], { c: f.hidden ? '#dcc6ff' : '#9fe0ff' }); emit('bubble', [f.x, f.y, f.z], { n: 10 }); emit('ring', [f.x, f.y, f.z], { c: '#ffffff', n: 28, v: 0.7 }) }
    let near: Near = MODULE_IDS.find(id => Math.hypot(SHRINES[id].x - me.x, SHRINES[id].z - me.z) < 6.4) ?? null
    if (!near) near = Math.hypot(me.x - TAILOR.x, me.z - TAILOR.z) < 4.2 ? 'tailor' : Math.hypot(me.x - GATE.x, me.z - GATE.z) < 4.2 ? 'gate' : Math.hypot(me.x - FAIR.x, me.z - FAIR.z) < 4.4 ? 'fair' : Math.hypot(me.x, me.z) < 3.6 ? 'fire' : null
    if (near && near !== game.near) sfx('near')
    if (near !== game.near) useGame.setState({ near })
  })
  return (
    <>
      <group ref={root} rotation={[0, Math.PI, 0]}><Hero anim={anim} /><group ref={trail} visible={false}>{[0, 1, 2, 3].map(i => <group key={i} position={[0, 0.7, -0.3 - i * 0.6]} rotation={[-Math.PI / 2, 0, 0]}><Flame s={0.95 - i * 0.16} /></group>)}</group></group>
      <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]} geometry={geo('circle', [0.42, 20])} material={mat({ c: '#16321c', op: 0.35, glow: 1 })} raycast={() => null} />
      <directionalLight ref={sun} intensity={2.8} color="#ffeccb" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.08}><orthographicCamera attach="shadow-camera" args={[-34, 34, 34, -34, 1, 90]} /></directionalLight>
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
      <directionalLight position={[16, 30, 24]} intensity={2.8} color="#ffeccb" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.08}><orthographicCamera attach="shadow-camera" args={[-34, 34, 34, -34, 1, 90]} /></directionalLight>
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
      <Sky top="#2f7fe0" low={HAZE} sun={SUN} /><fog attach="fog" args={[HAZE, 80, 290]} />
      <hemisphereLight args={['#cfe4ff', '#93a070', 1.3]} />
      <Ridges /><Clouds n={15} r={210} y={34} size={3.1} />
      <Land /><Sea /><Wings /><Grass key={high ? 'h' : 'l'} n={high ? (touchy() ? 11000 : 22000) : 4000} /><Woods /><Span whole={useRelic('english')} /><Camp /><School />
      {MODULE_IDS.map(id => <Shrine key={id} id={id} />)}
      {PILLARS.map((p, i) => <group key={i} position={[p.x, p.top - 3.4, p.z]}><Model of={stack()} o={0.04} /></group>)}
      {ISLES.slice(1).map(([x, z, , y], i) => <Beam key={i} c="#9fe0ff" r={0.8} h={26} op={0.4} position={[x, y + 13, z]} />)}
      <Particles kind="pollen" n={260} r={46} h={9} position={[0, 0.8, 0]} /><Particles kind="petals" n={260} r={34} h={9} position={[0, 1.4, 0]} /><Particles kind="leaves" n={170} r={42} h={9} position={[0, 1.6, 0]} /><Particles kind="glitter" n={420} r={120} h={0.5} position={[0, 0.1, 0]} />
      {title ? <Flyby /> : <><Player /><Litter /><Pace /></>}
    </>
  )
}
