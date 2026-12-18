// İskeletli karakterler: geometri bir kez çözülür, her kopya kendi renk paletini taşır.
import * as THREE from 'three';
import DATA from './humans.data.js';

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const cache = {};
export const LIFT = { value: new THREE.Color(.16, .14, .18) }; // karakterler gölgede de okunur kalsın

function geometry(kind) {
  if (cache[kind]) return cache[kind];
  const d = DATA[kind], g = new THREE.BufferGeometry();
  const q = new Int16Array(bytes(d.pos).buffer), pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] / 16000;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.nor).buffer), 3, true));
  g.setAttribute('pa', new THREE.BufferAttribute(Float32Array.from(bytes(d.pa)), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(d.si), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(d.sw), 4, true));
  const t = bytes(d.tri);
  g.setIndex(new THREE.BufferAttribute(d.n < 65536 ? new Uint16Array(t.buffer) : new Uint32Array(t.buffer), 1));
  return (cache[kind] = { g, d });
}

const PATTERN = /* glsl */`
  int part = int(vPart + .5);
  vec3 b = vBP; float ax = abs(b.x);
  vec3 base = uPal[part]; float rgh = .72;
  float px = fwidth(b.y) + fwidth(b.x) + 1e-5;
  #define BAND(v,c,w) (1. - smoothstep((w) - px, (w) + px, abs((v) - (c))))
  if (part == 0) { // ten: yanak, burun ve dudakta hafif kızarıklık
    vec3 h = (b - uHead) / uHS; h.x = abs(h.x);
    float ch = exp(-dot(h - vec3(.05,.075,.075), h - vec3(.05,.075,.075)) * 1100.);
    float ns = exp(-dot(h - vec3(.0,.085,.112), h - vec3(.0,.085,.112)) * 2200.);
    float lp = exp(-pow(max(abs(h.y - .042) - .004, 0.) * 190., 2.)) * smoothstep(.026, .018, h.x) * smoothstep(.07, .08, h.z);
    base = mix(base, base * vec3(1.08,.72,.66), clamp(ch * .5 + ns * .45 + lp * .75, 0., 1.));
    float stubble = uStub * smoothstep(.085, .04, h.y) * smoothstep(-.02, .03, h.z) * step(-.03, h.y);
    base = mix(base, base * vec3(.86,.85,.87), stubble * .55); rgh = .52;
    if (uStub < .5) { float sm = h.y - (.0395 + 12. * h.x * h.x); base = mix(base, vec3(.2,.05,.05), (1. - smoothstep(.0012, .0028, abs(sm))) * smoothstep(.028, .023, h.x) * smoothstep(.05, .06, h.z)); }
  } else if (part == 1 || part == 8) { rgh = .5;
    base *= .86 + .28 * (sin(b.x * 900. + b.z * 260. + sin(b.y * 90.) * 3.) * .5 + .5);
  } else if (part == 2 && uTrack > .5) { // eşofman üstü
    
    float edge = 1.215 + ax * (b.z > 0. ? .62 : .12);
    float yoke = smoothstep(edge - px, edge + px, b.y);
    float sm = .197 + max(0., 1.36 - b.y) * .1; float arm = smoothstep(sm - px, sm + px, ax);
    vec2 e = ax < .295 ? mix(vec2(.18,1.405), vec2(.295,1.155), clamp((1.405 - b.y) / .25, 0., 1.)) : mix(vec2(.295,1.155), vec2(.385,.93), clamp((1.155 - b.y) / .225, 0., 1.));
    float side = step(0., dot(vec2(ax, b.y) - e, vec2(.9,.42)));
    float zc = b.z + .004;
    base = mix(base, uRed, yoke * (1. - arm));
    base = mix(base, vec3(.93), BAND(b.y, edge, .0052) * (1. - arm));
    base = mix(base, uRed, BAND(zc, 0., .02) * side * smoothstep(.135, .15, ax));
    base = mix(base, vec3(.93), (BAND(zc, .024, .0042) + BAND(zc, -.024, .0042)) * side * smoothstep(.135, .15, ax));
    if (b.z > 0.) { base = mix(base, vec3(.78,.8,.84), BAND(b.x, 0., .0034) * step(b.y, 1.5)); if (abs(b.x) < .0034) rgh = .25; }
    base = mix(base, base * .78, smoothstep(.972, .968, b.y));
    rgh = .58;
  } else if (part == 2) { // tişört
    float st = uTee * (smoothstep(.0, px * 2., sin((b.y - .02) * 44.)));
    base = mix(base, uRed, st); rgh = .8;
  } else if (part == 3 && uTrack > .5) {
    float o = smoothstep(.1, .112, ax + (b.y < .9 ? 0. : -.02)) ;
    base = mix(base, vec3(.93), (BAND(b.z, .011, .0042) + BAND(b.z, -.011, .0042)) * o); rgh = .6;
  } else if (part == 4) {
    base = mix(base, vec3(.95), BAND(b.z - b.y * .5, .03, .005) + BAND(b.z - b.y * .5, .008, .005)); rgh = .55;
    if (b.z > .03 && b.z < .1 && b.y > .07) base = mix(base, vec3(.96), step(.5, fract(b.z * 60.)));
  } else if (part == 5) { rgh = .6; }
  else if (part == 7) {
    vec3 h = (b - uHead) / uHS; h.x = abs(h.x); vec2 c = h.xy - vec2(.0335,.1155); float r = length(c);
    base = vec3(.93,.92,.9);
    base = mix(base, uEye, smoothstep(.0086, .0078, r)); base = mix(base, vec3(.015), smoothstep(.0044, .0038, r));
    base = mix(base, vec3(.02), smoothstep(.0012, 0., abs(r - .0083)) * .6);
    base = mix(base, vec3(1.6), smoothstep(.0022, .0014, length(c - vec2(.0028,.0034))));
    if (uBlink > .5) { base = uPal[0] * .8; }
    rgh = .12;
  }
  float ao = vAO;
  diffuseColor.rgb = base * mix(part == 7 ? .75 : .42, 1., ao);
`;

function material(pal, o, d) {
  const C = pal.map(c => new THREE.Color(c));
  const U = {
    uPal: { value: C }, uRed: { value: new THREE.Color(o.accent || '#c0262f') }, uEye: { value: new THREE.Color(o.eye || '#4b2d17') },
    uHead: { value: new THREE.Vector3(...d.J[4]).multiplyScalar(1 / d.H) }, uHS: { value: d.S / d.H },
    uTrack: { value: d.short ? 0 : 1 }, uTee: { value: o.stripe ? 1 : 0 }, uStub: { value: o.stubble ? 1 : 0 }, uBlink: { value: 0 },
  };
  U.uLift = LIFT;
  const m = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, envMapIntensity: .9 });
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 pa; varying vec3 vBP; varying float vPart, vAO;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vBP = position / ${d.H.toFixed(4)}; vPart = pa.x; vAO = pa.y / 255.;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uPal[9], uRed, uEye, uHead; uniform vec3 uLift; uniform float uHS, uTrack, uTee, uStub, uBlink; varying vec3 vBP; varying float vPart, vAO;`)
      .replace('#include <color_fragment>', PATTERN)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;')
      .replace('#include <opaque_fragment>', `
        float rim = pow(clamp(1. - dot(normalize(vViewPosition), normal), 0., 1.), 3.2);
        outgoingLight += base * rim * vAO * .55 * (vec3(.55,.5,.62) + irradiance * .18);
        outgoingLight += base * vAO * uLift;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'human' + d.H;
  return m;
}

//              ten       saç       üst       alt       ayakkabı  taban     iç tişört göz    kaş/bıyık
const LOOK = {
  mehmet: { kind: 'mehmet', pal: ['#b97a52', '#b9bcc2', '#2a3a74', '#26346a', '#8b929e', '#e9ebee', '#f3f3f1', '#fff', '#8f9298'], accent: '#c1272d', stubble: 1 },
  ev: { kind: 'mehmet', pal: ['#b97a52', '#b9bcc2', '#2a3a74', '#26346a', '#8b929e', '#e9ebee', '#f3f3f1', '#fff', '#8f9298'], accent: '#c1272d', stubble: 1 },
  torun: { kind: 'kid', pal: ['#d19a72', '#241712', '#1fa7a0', '#274b8c', '#d8433b', '#f4f4f4', '#fff', '#fff', '#2a1a12'], accent: '#f2c230', stripe: 1 },
  kadin: { kind: 'woman', pal: ['#b87850', '#3a2018', '#ff5c8a', '#3b2a6b', '#f4f4f4', '#ff5c8a', '#fff', '#fff', '#2c1812'], accent: '#fff' },
  kadin2: { kind: 'woman', pal: ['#7d4a30', '#17100e', '#ffd23f', '#14606b', '#f4f4f4', '#3fe0d0', '#fff', '#fff', '#120c0a'], accent: '#fff' },
  adam: { kind: 'guy', pal: ['#c68b62', '#4a2c1a', '#f7efe2', '#e2725b', '#f4f4f4', '#222', '#fff', '#fff', '#3a2115'], accent: '#2aa7b8', stripe: 1 },
  adam2: { kind: 'guy', pal: ['#8a5636', '#14100e', '#5b3fb0', '#1c2233', '#ff9440', '#fff', '#fff', '#fff', '#14100e'], accent: '#5b3fb0' },
};
const REST = { hy: 0, hz: 0, hrx: 0, hrz: 0, sx: 0, cx: 0, cy: 0, nx: 0, ny: 0, nz: 0, aLx: 0, aLz: .34, aLy: 0, eL: .18, wL: 0, aRx: 0, aRz: .34, aRy: 0, eR: .18, wR: 0, tLx: 0, tLz: 0, kL: .02, fL: 0, tRx: 0, tRz: 0, kR: .02, fR: 0 };
const qx = new THREE.Vector3();

export class Human {
  constructor(look, { castShadow = true } = {}) {
    const o = LOOK[look], { g, d } = geometry(o.kind);
    this.d = d; this.H = d.H;
    this.root = new THREE.Group();
    this.bones = d.J.map(() => new THREE.Bone());
    d.J.forEach((p, i) => {
      const P = PARENT[i], b = this.bones[i];
      if (P < 0) { b.position.set(...p); this.root.add(b); } else { const r = d.J[P]; b.position.set(p[0] - r[0], p[1] - r[1], p[2] - r[2]); this.bones[P].add(b); }
    });
    this.root.updateMatrixWorld(true);
    this.mat = material(o.pal, o, d);
    this.mesh = new THREE.SkinnedMesh(g, this.mat);
    this.mesh.castShadow = castShadow; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.root.add(this.mesh); this.mesh.bind(new THREE.Skeleton(this.bones));
    this.p = { ...REST }; this.t = { ...REST };
    this.phase = Math.random() * 6; this.clock = Math.random() * 10; this.mode = 'idle'; this.speed = 0; this.tired = 0; this.lift = 0; this.look = 0;
    this.hipY = d.J[0][1];
  }
  get pos() { return this.root.position; }
  set yaw(v) { this.root.rotation.y = v; } get yaw() { return this.root.rotation.y; }
  bone(n) { return this.bones[this.d.names.indexOf(n)]; }
  snap() { this.update(0, true); }

  update(dt, snap) {
    this.clock += dt; const c = this.clock, t = Object.assign(this.t, REST), H = this.H;
    const br = Math.sin(c * (1.6 + this.tired * 3.2));
    t.sx = br * .012; t.cx = br * (.014 + this.tired * .03); t.nx = -br * .012; t.ny = this.look;
    let k = 9;
    if (this.mode === 'idle') {
      const w = Math.sin(c * .6); t.hrz = w * .025; t.tLz = -w * .025; t.tRz = -w * .025; t.aLx = .03 + w * .02; t.aRx = .03 - w * .02; t.ny += Math.sin(c * .37) * .18; t.hy = -.004;
    } else if (this.mode === 'walk') {
      const v = this.speed, s = Math.min(1, v / 3.4), run = THREE.MathUtils.smoothstep(v, 3.9, 5.6);
      this.phase += dt * (3.1 + v * 1.18) / Math.sqrt(H); const a = this.phase, S = Math.sin(a), C = Math.cos(a);
      const st = (.5 + run * .26) * s;
      t.tLx = -S * st - .06 - run * .1; t.tRx = S * st - .06 - run * .1;
      t.kL = .12 + Math.max(0, C) * (.95 + run * .55) * s; t.kR = .12 + Math.max(0, -C) * (.95 + run * .55) * s;
      t.fL = -.02 + Math.max(0, S) * -.25 * s + Math.max(0, -S) * .42 * s; t.fR = -.02 + Math.max(0, -S) * -.25 * s + Math.max(0, S) * .42 * s;
      t.aLx = S * (.5 + run * .25) * s; t.aRx = -S * (.5 + run * .25) * s; t.eL = .35 + run * 1.05 + Math.max(0, -S) * .25; t.eR = .35 + run * 1.05 + Math.max(0, S) * .25;
      t.aLz = t.aRz = .3; t.hy = (Math.abs(C) * .035 - .03) * s; t.hrx = .03 + run * .09; t.cy = S * .13 * s; t.hrz = C * .02; t.nx -= .02 + run * .05; t.ny -= t.cy * .6; k = 22;
      if (this.hold) { t.aLx = -.12; t.eL = .2; t.aLz = .52; t.wL = -.2; } if (this.holdR) { t.aRx = -.3; t.eR = .08; t.aRz = 1.62; t.wR = .3; }
    } else if (this.mode === 'rest') { // eller dizde, pursed lip ile nefes
      t.hrx = .62; t.sx += .2; t.cx += .12; t.nx = -.5 - br * .05; t.aLx = -.72; t.aRx = -.72; t.aLz = t.aRz = .25; t.eL = t.eR = .28; t.tLx = -1.02; t.tRx = -1.02; t.kL = t.kR = .62; t.fL = t.fR = -.2; t.tLz = .12; t.tRz = -.12; t.hy = -.075 + br * .006; t.hz = -.1;
    } else if (this.mode === 'sit') {
      t.hy = -.415; t.tLx = t.tRx = -1.5; t.kL = t.kR = 1.48; t.tLz = .09; t.tRz = -.09; t.hrx = -.04; t.sx += .06;
      const u = this.lift; t.aLx = -.74; t.eL = .86; t.aLz = .3; t.aLy = -.42; t.aRx = -.74 - u * .2; t.eR = .86 + u * .22; t.aRz = .26; t.aRy = .3; t.nx = .34; t.hrx = .1;
      if (this.relax) { t.nx = -.1; t.aRx = t.aLx = -.45; t.eL = t.eR = .9; t.hrx = -.12; t.cx += br * .025; }
      if (this.belt) { const x = this.exp || 0, u = this.ten || 0; t.aLy = t.aRy = 0; if (this.belt === 2) { t.aLz = t.aRz = 1 + u * .3; t.aLx = t.aRx = -.62; t.eL = t.eR = .55 - u * .3; } else { t.aRx = -.5; t.aRz = .62 + u * .35; t.eR = .45 - u * .2; t.aLx = -.5; t.aLz = .3; t.eL = .75; t.aLy = -.3; } t.cx -= x * .09; t.sx -= x * .05; t.nx = -.05 - x * .08; t.hrx = -.08; }
      if (this.lean) { t.sx += .32; t.cx += .2; t.nx = -.12; t.aLx = t.aRx = -.95; t.eL = t.eR = 1.25; t.aLy = -.5; t.aRy = .5; t.aLz = t.aRz = .32; t.hrx = .12; } k = 14;
    } else if (this.mode === 'fall') { // popo üstü düştü, elleri geride, başı dönüyor
      t.hy = -.8; t.hrx = -.5; t.tLx = t.tRx = -1.05; t.tLz = .16; t.tRz = -.16; t.kL = .3; t.kR = .55; t.fL = t.fR = .25; t.aLx = t.aRx = .95; t.aLz = t.aRz = .5; t.eL = t.eR = .12; t.nx = .3; t.ny = Math.sin(c * 6) * .35; t.nz = Math.sin(c * 3) * .12; k = 11;
    } else if (this.mode === 'lift') {
      const u = this.lift; t.aLx = -.12 - u * .12; t.aRx = -.12 - u * .12; t.eL = .3 + u * 1.85; t.eR = .3 + u * 1.85; t.aLz = t.aRz = .24; t.tLz = .1; t.tRz = -.1; t.kL = t.kR = .12; t.tLx = t.tRx = -.07; t.cx -= u * .06; t.hy = -.012; t.nx -= u * .06; k = 16;
    } else if (this.mode === 'wave') {
      t.aRx = -.15; t.aRz = 2.45 + Math.sin(c * 9) * .1; t.eR = .5 + Math.sin(c * 9) * .35; t.ny += .1; t.hy = Math.abs(Math.sin(c * 5)) * .035 * (H < .8 ? 1 : 0);
    } else if (this.mode === 'cheer') {
      const j = Math.abs(Math.sin(c * 6.5)); t.hy = j * .13; t.aLz = t.aRz = 2.5 + Math.sin(c * 13) * .12; t.eL = t.eR = .4; t.kL = t.kR = .5 * (1 - j); t.tLx = t.tRx = -.3 * (1 - j); t.nx = -.2; k = 18;
    } else if (this.mode === 'think') {
      t.aRx = -.95; t.eR = 2.25; t.aRz = .1; t.aRy = .5; t.aLx = -.3; t.eL = 1.5; t.aLy = -.9; t.aLz = .22; t.nx = .14; t.ny = .18 + Math.sin(c * .7) * .12; t.hrz = .03;
    } else if (this.mode === 'phone') {
      t.aRx = -.6; t.eR = 1.6; t.aRy = .45; t.aRz = .16; t.nx = .36; t.ny = -.1;
    } else if (this.mode === 'hips') {
      t.aLz = t.aRz = .85; t.eL = t.eR = 1.35; t.aLy = -1.1; t.aRy = 1.1; t.aLx = t.aRx = .25; t.cx -= .05; t.ny += Math.sin(c * .8) * .15; t.tLz = .07; t.tRz = -.07;
    }
    if (this.tired && this.mode !== 'rest') { t.sx += this.tired * .12; t.nx += this.tired * .1; }
    const f = snap ? 1 : 1 - Math.exp(-k * dt), p = this.p; for (const i in p) p[i] += (t[i] - p[i]) * f;
    const B = this.bones;
    B[0].position.set(0, this.hipY + p.hy * H, p.hz * H); B[0].rotation.set(p.hrx, 0, p.hrz);
    B[1].rotation.set(p.sx, p.cy * .4, -p.hrz * .6); B[2].rotation.set(p.cx, p.cy * .6, -p.hrz * .4); B[3].rotation.set(p.nx * .4, p.ny * .4, 0); B[4].rotation.set(p.nx * .6, p.ny * .6, p.nz);
    const arm = (i, s, x, z, y, e, w) => {
      B[i].rotation.set(x, y, s * (z - .43)); B[i + 1].quaternion.setFromAxisAngle(qx.set(.905, .425 * s, 0), -e); B[i + 2].rotation.x = -w - .1;
    };
    arm(5, 1, p.aLx, p.aLz - .18, p.aLy, p.eL, p.wL); arm(8, -1, p.aRx, p.aRz - .18, p.aRy, p.eR, p.wR);
    B[11].rotation.set(p.tLx, 0, p.tLz); B[12].rotation.x = p.kL; B[13].rotation.x = p.fL; B[14].rotation.set(p.tRx, 0, p.tRz); B[15].rotation.x = p.kR; B[16].rotation.x = p.fR;
    this.mat.userData.U.uBlink.value = (c % 3.7) < .13 ? 1 : 0;
  }
}
