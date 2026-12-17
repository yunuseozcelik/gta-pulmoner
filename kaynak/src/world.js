// Vice City sahil şeridi: yol, kordon, oteller, kumsal, deniz, palmiyeler
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, BOX, CYL, SPH, canvasTex, geo, grayTex, heightField, mat4, normalTex, pick, rnd, rr } from './kit.js';

export const ROUTE = [[-7.2, 12], [-7.2, 7], [-7.1, 2.2], [-4, .3], [5, 0], [9, -3], [9.4, -12], [9.2, -22], [9.2, -32]].map(p => new THREE.Vector3(p[0], 0, p[1]));
export const FINISH = ROUTE[ROUTE.length - 1];
const CROSS = [-62, 0, 62];

function wind(mat, amp) {
  mat.userData.t = { value: 0 };
  mat.onBeforeCompile = s => { s.uniforms.uT = mat.userData.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute float flex;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 wp = (instanceMatrix * vec4(position,1.)).xyz; float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .35;
    transformed.xz += vec2(.8,.5) * sin(uT * 1.15 + ph) * flex * ${amp.toFixed(3)}; transformed.y += sin(uT * 2.1 + ph + position.x * 1.7 + position.z * 1.3) * flex * ${(amp * .45).toFixed(3)};`); };
  return mat;
}

function palmGeometry(lite) {
  const trunk = [], N = 15, top = new THREE.Vector3(); const H = 7.4, bend = t => new THREE.Vector3(Math.pow(t, 1.7) * 1.25, t * H, Math.sin(t * 2) * .12);
  const pos = [], nor = [], col = [], fl = [], idx = [];
  const A = new THREE.Color('#a08a78'), Bc = new THREE.Color('#75604f');
  for (let i = 0; i <= N * 2; i++) { const t = i / (N * 2), c = bend(t), r = (.2 - .075 * t + .1 * Math.exp(-t * 14)) * (i % 2 ? 1.1 : .94), k = i % 2 ? A : Bc;
    for (let j = 0; j < 9; j++) { const a = j / 8 * Math.PI * 2; pos.push(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); nor.push(Math.cos(a), i % 2 ? .25 : -.3, Math.sin(a)); col.push(k.r, k.g, k.b); fl.push(t * t * .25); if (i < N * 2 && j < 8) { const p = i * 9 + j; idx.push(p, p + 9, p + 1, p + 1, p + 9, p + 10); } } }
  top.copy(bend(1));
  const L = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const frond = (yaw, el, len, tone) => {
    const dir = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)), side = new THREE.Vector3(-dir.z, 0, dir.x), S = lite ? 13 : 18;
    const P = t => top.clone().addScaledVector(dir, len * (t * Math.cos(el * .6) * (1 - .1 * t))).add(new THREE.Vector3(0, len * (Math.sin(el) * t * .95 - t * t * (.62 + (1 - el) * .12)), 0));
    for (let i = 0; i < S; i++) { const t = (i + .6) / S, c = P(t), c2 = P(Math.min(1, t + .07)), tan = c2.clone().sub(c).normalize(), w = len * .3 * Math.sin(Math.PI * Math.pow(t, .62) * .93 + .12) + .05;
      for (const s of [-1, 1]) {
        const out = side.clone().multiplyScalar(s).addScaledVector(tan, .55 + t * .5).normalize(), tip = c.clone().addScaledVector(out, w).add(new THREE.Vector3(0, -w * (.42 + .25 * rnd()), 0)), mid = c.clone().lerp(tip, .45).add(new THREE.Vector3(0, w * .1, 0)), wd = tan.clone().multiplyScalar((lite ? .085 : .064) * len / 3);
        const b = pos.length / 3, n = up.clone().addScaledVector(out, .35 * 1).addScaledVector(side, -s * .25).normalize();
        L.setHSL(.27 + tone * .05 + rnd() * .02, .5 + tone * .08, .17 + tone * .12 + t * .05);
        [[c.clone().sub(wd), .7], [c.clone().add(wd), .7], [mid.clone().add(wd), .95], [mid.clone().sub(wd.clone().multiplyScalar(.7)), .95], [tip, 1.15]].forEach(([v, d]) => { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(L.r * d, L.g * d, L.b * d); fl.push(.25 + t * t * .9); });
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 3, b + 2, b + 4);
      } }
  };
  for (let i = 0; i < (lite ? 14 : 17); i++) frond(i * 2.399 + rnd() * .3, 1.15 - i * .085, 2.9 + rnd() * .5, 1 - i / 22);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, g = new THREE.IcosahedronGeometry(.13, 1), p = g.attributes.position, b = pos.length / 3; for (let k = 0; k < p.count; k++) { pos.push(top.x + Math.cos(a) * .2 + p.getX(k), top.y - .2 + p.getY(k), top.z + Math.sin(a) * .2 + p.getZ(k)); nor.push(p.getX(k) / .13, p.getY(k) / .13, p.getZ(k) / .13); col.push(.22, .16, .06); fl.push(.25); idx.push(b + k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('flex', new THREE.Float32BufferAttribute(fl, 1)); g.setIndex(idx); return g;
}
function bushGeometry() {
  const pos = [], nor = [], col = [], fl = [], idx = [], c = new THREE.Color();
  for (let i = 0; i < 210; i++) { const a = rnd() * 6.28, e = Math.acos(rnd()) , r = .5 + rnd() * .12, d = new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e) * .95 + .12, Math.sin(e) * Math.sin(a)), p = d.clone().multiplyScalar(r), t = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize(), u = t.clone().cross(d).normalize().addScaledVector(d, .5).normalize(), b = pos.length / 3, flw = i > 186, s = flw ? .085 : .13;
    flw ? c.set(pick(['#ff3d7f', '#ff5a4f', '#ff86b0'])) : c.setHSL(.29 + rnd() * .05, .5, .12 + rnd() * .12 + d.y * .07);
    const q = flw ? p.multiplyScalar(1.08) : p;
    [[-.5, 0], [0, -.3], [.5, 0], [0, 1.1]].forEach(([x, y], k) => { const v = q.clone().addScaledVector(t, (flw ? [-.8, 0, .8, 0][k] : x) * s).addScaledVector(u, (flw ? [0, -.8, 0, .8][k] : y) * s); pos.push(v.x, v.y, v.z); nor.push(d.x, d.y, d.z); col.push(c.r, c.g, c.b); fl.push(.12); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const s = new THREE.IcosahedronGeometry(.46, 2), p = s.attributes.position, b = pos.length / 3; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k), Math.max(-.1, p.getY(k) + .08), p.getZ(k)); nor.push(p.getX(k) * 2, p.getY(k) * 2, p.getZ(k) * 2); col.push(.02, .05, .02); fl.push(0); idx.push(b + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('flex', new THREE.Float32BufferAttribute(fl, 1)); g.setIndex(idx); return g;
}

export function neonSign(text, color, { font = '400 120px Pacifico', h = 1.4, vertical = false, bg = null, glow = 1 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); let W, Hh;
  if (vertical) { W = 150; Hh = text.length * 112 + 60; } else { x.font = font; W = Math.ceil(x.measureText(text).width) + 120; Hh = 230; }
  c.width = W; c.height = Hh; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, Hh); }
  const put = (f) => { if (vertical) [...text].forEach((ch, i) => f(ch, W / 2, 86 + i * 112)); else f(text, W / 2, Hh / 2 + 4); };
  x.shadowColor = color; x.shadowBlur = 34; x.fillStyle = color; x.globalAlpha = .55; put((a, b, d) => x.fillText(a, b, d)); x.globalAlpha = 1; x.shadowBlur = 14; x.strokeStyle = color; x.lineWidth = 7; put((a, b, d) => x.strokeText(a, b, d)); x.shadowBlur = 0; x.fillStyle = '#fff'; put((a, b, d) => x.fillText(a, b, d));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: !bg, depthWrite: !!bg, side: THREE.DoubleSide, toneMapped: true }); m.userData.glow = glow;
  const hh = vertical ? h * text.length * .75 : h; return new THREE.Mesh(new THREE.PlaneGeometry(hh * W / Hh, hh), m);
}

export function carGeometry(type) { // x ileri
  const sh = pts => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) pts[i].length === 2 ? s.lineTo(...pts[i]) : s.quadraticCurveTo(...pts[i]); return s; };
  const ext = (s, w, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8, steps: 1 }); g.translate(0, 0, -(w - b * 2) / 2); return g; };
  const wheel = x => [[x + .4, .3], [x + .4, .72, x, .72], [x - .4, .72, x - .4, .3]];
  const body = sh([[2.28, .32], [2.4, .5, 2.34, .72], [2.2, .86, 1.5, .92], [.85, .96], [-1.35, .98], [-2.1, .98, -2.42, 1.02], [-2.5, .7, -2.36, .32], [-1.86 + .0, .3], [-1.82, .7, -1.42, .7], [-1.02, .7, -1.0, .3], [.98, .3], [1.02, .7, 1.42, .7], [1.82, .7, 1.84, .3]]);
  const B = []; B.push(ext(body, 1.84, .1));
  const cab = type === 'conv' ? null : sh([[.78, .95], [.35, 1.42, .05, 1.44], [-.85, 1.44], [-1.2, 1.42, -1.5, .97]]);
  const glass = [], chrome = [], dark = [], lightF = [], lightR = [];
  if (cab) { const c = ext(cab, 1.5, .1); glass.push(c); const roof = new THREE.BoxGeometry(1.0, .07, 1.4); roof.translate(-.42, 1.46, 0); B.push(roof); for (const x of [.42, -.42, -1.28]) for (const s of [-1, 1]) { const p = new THREE.BoxGeometry(.07, .56, .05); p.applyMatrix4(mat4(x * .95 + (x > 0 ? .0 : 0), 1.2, s * .745, 0, 0, x > 0 ? .72 : x < -1 ? -.55 : 0)); B.push(p); } }
  else { const w = new THREE.BoxGeometry(.04, .44, 1.4); w.applyMatrix4(mat4(.62, 1.14, 0, 0, 0, .55)); glass.push(w); for (const x of [-.1, -.95]) { const s = new THREE.BoxGeometry(.5, .34, 1.35); s.translate(x, 1.0, 0); dark.push(s); const k = new THREE.BoxGeometry(.14, .5, 1.35); k.applyMatrix4(mat4(x - .28, 1.16, 0, 0, 0, .15)); dark.push(k); } }
  for (const x of [2.36, -2.46]) { const b = new THREE.CapsuleGeometry(.075, 1.7, 4, 8); b.applyMatrix4(mat4(x, .44, 0, Math.PI / 2)); chrome.push(b); }
  { const g = new THREE.BoxGeometry(.06, .2, 1.1); g.translate(2.36, .64, 0); chrome.push(g); for (const s of [-1, 1]) { const t = new THREE.BoxGeometry(3.4, .035, .02); t.translate(0, .78, s * .925); chrome.push(t); } }
  for (const s of [-1, 1]) { const l = new THREE.CylinderGeometry(.13, .13, .08, 16); l.applyMatrix4(mat4(2.34, .7, s * .7, 0, 0, Math.PI / 2)); lightF.push(l); const r = new THREE.BoxGeometry(.06, .16, .3); r.translate(-2.47, .8, s * .68); lightR.push(r); }
  for (const x of [1.42, -1.42]) for (const s of [-1, 1]) { const w = new THREE.CylinderGeometry(.35, .35, .24, 20); w.applyMatrix4(mat4(x, .35, s * .8, Math.PI / 2)); dark.push(w); const h = new THREE.CylinderGeometry(.2, .2, .26, 14); h.applyMatrix4(mat4(x, .35, s * .8, Math.PI / 2)); chrome.push(h); }
  { const u = new THREE.BoxGeometry(4.2, .2, 1.5); u.translate(0, .32, 0); dark.push(u); }
  const M = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));
  return { body: M(B), glass: M(glass), chrome: M(chrome), dark: M(dark), lf: M(lightF), lr: M(lightR) };
}
let carMats;
export function makeCar(type, color) {
  carMats ||= { glass: new THREE.MeshStandardMaterial({ color: '#0d1a26', roughness: .05, metalness: .2, envMapIntensity: 1.6 }), chrome: new THREE.MeshStandardMaterial({ color: '#dfe5ea', roughness: .14, metalness: 1, envMapIntensity: 1.4 }), dark: new THREE.MeshStandardMaterial({ color: '#17161b', roughness: .8 }), lf: new THREE.MeshBasicMaterial({ color: '#fff3d0' }), lr: new THREE.MeshBasicMaterial({ color: '#ff2233' }) };
  const G = geo('car' + type, () => carGeometry(type)), g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color, roughness: .22, metalness: .15, envMapIntensity: 1.25 });
  for (const [k, m] of [['body', paint], ['glass', carMats.glass], ['chrome', carMats.chrome], ['dark', carMats.dark], ['lf', carMats.lf], ['lr', carMats.lr]]) { const me = new THREE.Mesh(G[k], m); me.castShadow = k === 'body' || k === 'dark'; me.receiveShadow = k === 'body'; g.add(me); }
  g.userData.mats = carMats; return g;
}

function cells(parent, g, m, list, set, cast) { // görünmeyen bölgeler çizilmesin
  const by = new Map(); list.forEach(e => { const k = Math.floor(e[1] / 34); (by.get(k) || by.set(k, []).get(k)).push(e); });
  for (const l of by.values()) { const im = new THREE.InstancedMesh(g, m, l.length); l.forEach((e, i) => set(im, i, e)); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 1; parent.add(im); }
}
export class World {
  constructor(scene, Q) {
    this.Q = Q; const g = this.g = new THREE.Group(); scene.add(g); this.signs = []; this.colliders = []; this.t = 0;
    const n1 = heightField(256, [8, 16, 32, 64, 128], 3), n2 = heightField(256, [4, 8, 16, 32, 64, 128], 9), gr = heightField(256, [32, 64, 128], 5);
    const stuccoN = normalTex(gr, 256, 1.4, [.45, .45]), grime = grayTex(n2, 256, .82, 1.04, [.11, .11], true);
    const M = this.M = {
      stucco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, normalMap: stuccoN, normalScale: new THREE.Vector2(.5, .5), map: grime }),
      smooth: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .05 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .85 }),
      glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .25, envMapIntensity: 1.7 }),
      lit: new THREE.MeshBasicMaterial({ vertexColors: true }), neon: new THREE.MeshBasicMaterial({ vertexColors: true }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    };
    this.B = { stucco: new Batch(M.stucco), smooth: new Batch(M.smooth), metal: new Batch(M.metal), glass: new Batch(M.glass, { cast: false }), lit: new Batch(M.lit, { cast: false, recv: false }), neon: new Batch(M.neon, { cast: false, recv: false }), paint: new Batch(M.paint, { cast: false }) };
    this.ground(n1, n2, gr); this.sea(); this.city(); this.beach(); this.furniture(); this.plants(); this.traffic(); this.pier(); this.gps();
    for (const k in this.B) this.B[k].build(g);
    this.lampPts = [];
  }
  ground(n1, n2, gr) {
    const g = this.g, add = (m, x, z, w, d, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; g.add(p); return p; };
    const aN = normalTex(gr, 256, 3.2), aR = grayTex(n2, 256, .28, .98);
    const asph = (rx, rz) => { const c = t => { t = t.clone(); t.repeat.set(rx, rz); t.needsUpdate = true; return t; }; return new THREE.MeshStandardMaterial({ color: '#6d6875', map: c(grayTex(n1, 256, .62, 1, null, true)), normalMap: c(aN), normalScale: new THREE.Vector2(.22, .22), roughnessMap: c(aR), roughness: 1, envMapIntensity: 1.15 }); };
    add(asph(3, 70), 0, -20, 10, 260); for (const z of CROSS) add(asph(16, 2.4), -33, z, 56, 8, .002);
    // kordon: dalga desenli taş
    const wave = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = '#efe0d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e58f98';
      for (let i = 0; i < 2; i++) { x.beginPath(); for (let y = 0; y <= h; y += 4) x.lineTo(i * 256 + 64 + Math.sin(y / h * Math.PI * 4) * 44, y); for (let y = h; y >= 0; y -= 4) x.lineTo(i * 256 + 164 + Math.sin(y / h * Math.PI * 4) * 44, y); x.fill(); }
      for (let y = 0; y < h; y += 16) for (let c = 0; c < w; c += 16) { const v = Math.random(); x.fillStyle = `rgba(${v > .5 ? 255 : 60},${v > .5 ? 245 : 30},${v > .5 ? 235 : 50},${Math.random() * .12})`; x.fillRect(c, y, 16, 16); x.strokeStyle = 'rgba(90,50,60,.2)'; x.lineWidth = 1; x.strokeRect(c + .5, y + .5, 16, 16); }
    }, { repeat: [1.6, 52], aniso: 16 });
    const rN = normalTex(heightField(128, [32, 64], 6), 128, .8, [10, 320]);
    add(new THREE.MeshStandardMaterial({ map: wave, roughness: .62, normalMap: rN, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: .9 }), 9, -20, 8, 260, .14);
    const slab = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#cdb9b4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() > .5 ? '255,240,235' : '70,50,60'},${Math.random() * .1})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } x.strokeStyle = 'rgba(80,50,60,.5)'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.strokeRect(0, i * 128, w, 128); } x.beginPath(); x.moveTo(128, 0); x.lineTo(128, h); x.stroke(); }, { repeat: [1, 1], aniso: 16 });
    const C = [-150, ...CROSS, 110]; for (let i = 0; i < C.length - 1; i++) { const a = C[i] + (i ? 4 : 0), b = C[i + 1] - (i < C.length - 2 ? 4 : 0), t = slab.clone(); t.repeat.set(2, (b - a) / 2); const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8 }); const w = 4.6; const p = new THREE.Mesh(new THREE.BoxGeometry(w, .14, b - a), m); p.position.set(-7.3, .07, (a + b) / 2); p.receiveShadow = true; g.add(p);
      const t2 = slab.clone(); t2.repeat.set(20, (b - a) / 2); const lot = new THREE.Mesh(new THREE.BoxGeometry(44, .12, b - a), new THREE.MeshStandardMaterial({ map: t2, roughness: .9, color: '#b9a5a8' })); lot.position.set(-31.6, .06, (a + b) / 2); lot.receiveShadow = true; g.add(lot); this.B.smooth.box('#e8dcd6', -5.05, .075, (a + b) / 2, .18, .16, b - a); }
    this.B.smooth.box('#e8dcd6', 5.06, .075, -20, .18, .16, 260); this.B.stucco.box('#f3dccf', 13.1, .1, -20, .35, .5, 260);
    const P = this.B.paint, dash = new THREE.PlaneGeometry(1, 1); const flat = (c, x, z, w, d, ry = 0) => P.add(dash, c, new THREE.Matrix4().multiplyMatrices(mat4(x, .012, z, 0, ry, 0), mat4(0, 0, 0, -Math.PI / 2, 0, 0, w, d, 1)));
    for (let z = -148; z < 108; z += 5) if (!CROSS.some(c => Math.abs(z - c) < 8)) { flat('#f7c948', -.12, z, .1, 5); flat('#f7c948', .12, z, .1, 5); }
    for (const c of CROSS) { for (let x = -4.4; x < 4.6; x += 1.1) flat('#f5f1ec', x, c, .62, 3.6); for (const s of [-1, 1]) flat('#f5f1ec', s * 2.5, c - s * 3.1, 4.4, .3); for (let z = c - 3.2; z < c + 3.4; z += 1.05) flat('#f5f1ec', -7.3, z, 3.2, .58); }
    // kumsal
    const sg = new THREE.PlaneGeometry(38, 300, 60, 200); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) + 32, z = sp.getZ(i) - 20, k = THREE.MathUtils.smoothstep(x, 25, 46); sp.setY(i, .12 + (Math.sin(x * .9 + z * .35) * .04 + Math.sin(z * .8 - x * .4) * .05 + Math.sin(x * 2.3 + z * 1.9) * .018) * (1 - k) * Math.min(1, (x - 13) * .6) - k * 1.35); } sg.computeVertexNormals();
    const sN = normalTex(n1, 256, 2.4, [9, 70]);
    const sand = new THREE.MeshStandardMaterial({ color: '#efcf9f', roughness: 1, normalMap: sN, normalScale: new THREE.Vector2(.8, .8), map: grayTex(gr, 256, .8, 1.03, [12, 90], true) });
    sand.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <roughnessmap_fragment>', 'float wet = smoothstep(.0, -.22, vW.y + sin(vW.z * .35) * .05 + sin(vW.z * .13) * .06); diffuseColor.rgb *= mix(1., .55, wet); float roughnessFactor = mix(1., .16, wet);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, wet * .85));'); };
    const sm = new THREE.Mesh(sg, sand); sm.position.set(32, 0, -20); sm.receiveShadow = true; g.add(sm);
    add(new THREE.MeshStandardMaterial({ color: '#8d7a80', roughness: 1 }), -130, -20, 240, 700, -.06);
  }
  sea() {
    const n = normalTex(heightField(256, [4, 8, 16, 32, 64], 21), 256, 5);
    this.seaU = { uT: { value: 0 }, tN: { value: n }, tC: { value: null }, sunDir: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, sea: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogD: { value: .004 }, sunI: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.seaU, transparent: true, vertexShader: `uniform float uT; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); float k = smoothstep(34., 70., w.x); w.y += (sin(w.x*.32 - uT*1.2 + w.z*.05) * .10 + sin(w.z*.21 + uT*.8 + w.x*.1) * .09) * (.25 + k); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT, fogD, sunI; uniform sampler2D tN; uniform samplerCube tC; uniform vec3 sunDir, sunC, sea, deep, fogC; varying vec3 vW;
      void main(){ vec3 V = cameraPosition - vW; float D = length(V); V /= D;
        vec2 p = vW.xz; vec3 a = texture2D(tN, p*.045 + vec2(uT*.012, uT*.02)).xyz*2.-1., b = texture2D(tN, p*.11 - vec2(uT*.028, -uT*.014)).xyz*2.-1., c = texture2D(tN, p*.013 + vec2(-uT*.004, uT*.006)).xyz*2.-1.;
        float fl = 1. / (1. + D*.006); vec3 N = normalize(vec3((a.xy*.9 + b.xy*.7*fl + c.xy*1.1) * .16, 1.).xzy);
        float F = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); F = min(F, .86);
        vec3 R = reflect(-V, N); R.y = abs(R.y) + .015; vec3 sky = textureCube(tC, R, 1.5).rgb;
        float sh = vW.x - 37.5 - sin(p.y*.35)*.5 - sin(p.y*.13)*1.1; float dep = smoothstep(0., 26., sh);
        vec3 base = mix(sea * 1.35, deep, dep) + sea * max(0., a.x + b.y) * .22;
        vec3 col = mix(base * (.35 + .5 * sunI * .25), sky, F);
        vec3 H = normalize(sunDir + V); float nh = max(dot(N, H), 0.); col += sunC * (pow(nh, 900.) * 9. + pow(nh, 140.) * .7) * sunI * .5;
        float w1 = sin(sh*1.15 + uT*.95 + sin(p.y*.22 + uT*.2)*1.4); float nz = texture2D(tN, p*.22 + uT*.01).x; float nz2 = texture2D(tN, p*.6 - uT*.02).y;
        float foam = smoothstep(.8, 1., w1) * smoothstep(13., 1., sh) * smoothstep(.38, .62, nz) + smoothstep(1.6 + sin(uT*.7 + p.y*.1)*1.1, .1, sh) * smoothstep(.3, .55, nz2 * .6 + nz * .5);
        col = mix(col, vec3(1.) * (.45 + sunI*.2) * mix(vec3(1.), sunC, .35), clamp(foam, 0., .9));
        float f = 1. - exp(-fogD*fogD*D*D*.55); col = mix(col, mix(fogC, sky, .35), f);
        gl_FragColor = vec4(min(col, vec3(30.)), smoothstep(-.9 + sin(uT*.6 + p.y*.2)*.7, 2.2, sh) * .5 + smoothstep(1., 9., sh) * .5 + foam * .4); }` });
    const gx = new THREE.PlaneGeometry(900, 1500, 150, 150); gx.rotateX(-Math.PI / 2); const p = gx.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 450) / 900; p.setX(i, Math.pow(u, 2.2) * 900); const v = p.getZ(i) / 750; p.setZ(i, Math.sign(v) * Math.pow(Math.abs(v), 1.8) * 750); }
    const s = new THREE.Mesh(gx, m); s.position.set(35, -.42, -20); s.renderOrder = 2; s.frustumCulled = false; this.g.add(s);
  }
  hotel(z0, W, floors, pal, name, opt = {}) {
    const { stucco: S, smooth: K, glass: Gl, lit: L, neon: N, metal: Me } = this.B, fx = -9.7, D = 13, fh = 3.15, gh = 3.9, H = gh + floors * fh, zc = z0 + W / 2, cx = fx - D / 2;
    const [wall, trim, acc, neon] = pal; this.colliders.push([fx - D, fx + .1, z0, z0 + W]);
    S.box(wall, cx, H / 2, zc, D, H, W - .3); S.box(trim, cx - .1, H + .35, zc, D - .4, .7, W - .8); K.box(trim, cx + .12, H + .02, zc, D + .5, .22, W + .05);
    const pz = opt.pyl === 'l' ? z0 + W * .2 : opt.pyl === 'r' ? z0 + W * .8 : zc, pw = 2.5; // orta kule
    S.box(trim, fx - .35, H / 2 + 1.5, pz, 1.7, H + 3, pw); S.box(acc, fx - .3, H / 2 + 2.4, pz, 1.9, H + 1.6, pw * .42); for (let i = 0; i < 3; i++) K.box(trim, fx - .35, H + 3.1 + i * .34, pz, 1.5 - i * .35, .34, pw * (.8 - i * .2)); K.cyl('#d8dde2', fx - .35, H + 5.4, pz, .04, 3, 6);
    for (const s of [-1, 1]) N.cyl(neon, fx + .56, H / 2 + 2, pz + s * pw * .36, .035, H - 1, 6);
    for (let f = 0; f < floors; f++) { const y = gh + f * fh; K.box(trim, fx + .28, y + fh - .42, zc, .95, .15, W - .5); N.box(neon, fx + .77, y + fh - .42, zc, .03, .055, W - .5); K.box(acc, fx + .03, y + .3, zc, .12, .34, W - .3);
      const n = Math.max(2, Math.round((W - 1.6) / 2.5)), st = (W - 1.2) / n; for (let i = 0; i < n; i++) { const z = z0 + .6 + st * (i + .5); if (Math.abs(z - pz) < pw / 2 + .75) continue; this.win(fx, y + 1.62, z, 1.55, 1.75, acc, rnd() < .42); if (opt.balc && i % 2 === f % 2) { K.box(trim, fx + .55, y + .42, z, 1.1, .14, 2.1); K.box('#f6f3ef', fx + 1.06, y + 1.32, z, .05, .06, 2.1); for (let k = -4; k <= 4; k++) Me.box('#e8ecef', fx + 1.06, y + .9, z + k * .25, .03, .85, .03); for (const s of [-1, 1]) K.box('#f6f3ef', fx + .8, y + 1.32, z + s * 1.03, .55, .06, .05); } }
    }
    // zemin kat: teras, kolonlar, vitrin
    K.box('#e9ddd5', fx + .25, .2, zc, 1.1, .16, W - .4); const n = Math.max(3, Math.round(W / 3)), st = (W - 1) / n; K.box(trim, fx + .5, gh - .25, zc, 1.9, .3, W - .3); N.box(neon, fx + 1.46, gh - .25, zc, .03, .07, W - .3); L.box('#ffcf94', fx + .5, gh - .42, zc, 1.3, .03, W - 1.2);
    for (let i = 0; i <= n; i++) K.cyl(trim, fx + 1.2, gh / 2, z0 + .5 + st * i, .13, gh - .4, 12); for (let i = 0; i < n; i++) { const z = z0 + .5 + st * (i + .5), door = Math.abs(i - (n - 1) / 2) < .6; (rnd() < .75 ? L : Gl).box(door ? '#ffdca8' : pick(['#ffc988', '#ffb5a0', '#ffe0b8']), fx + .02, door ? 1.6 : 1.85, z, .1, door ? 2.7 : 2.1, st * .78); for (const s of [-1, 0, 1]) K.box('#fbf7f2', fx + .09, door ? 1.6 : 1.85, z + s * st * .39, .08, door ? 2.8 : 2.2, .09); K.box('#fbf7f2', fx + .09, door ? 2.95 : 2.9, z, .08, .1, st * .82); }
    const sg = neonSign(name, neon, { h: 1.55 }); sg.rotation.y = Math.PI / 2; sg.position.set(fx + 1.6, gh + .62, opt.pyl ? zc + (opt.pyl === 'l' ? W * .12 : -W * .12) : zc); this.g.add(sg); this.signs.push(sg);
    if (floors > 1) { const v = neonSign(opt.v || 'OTEL', '#fff', { vertical: true, h: 1.25, font: '800 104px "Barlow Condensed"' }); for (const s of [1, -1]) { const q = v.clone(); q.position.set(fx + .66, H * .62 + 1, pz); q.rotation.y = Math.PI / 2; if (s > 0) { this.g.add(q); this.signs.push(q); } } }
    for (let i = 0; i < 3; i++) K.box('#c9c4c6', cx - 3 + i * 2.6, H + 1.1, z0 + rr(2, W - 2), 1.5, .9, 1.2);
    for (const s of [0, 1]) { const z = s ? z0 + W - .12 : z0 + .12; for (let f = 0; f < floors; f++) for (let k = 0; k < 3; k++) { const x = fx - 2.4 - k * 3.6, y = gh + f * fh + 1.6; K.box(acc, x, y, z + (s ? .02 : -.02), 1.5, 1.8, .1); (rnd() < .4 ? L : Gl).box(rnd() < .5 ? '#ffd9a0' : '#39506a', x, y, z + (s ? .05 : -.05), 1.25, 1.55, .1); } }
  }
  win(x, y, z, w, h, acc, lit) { const { smooth: K, glass: Gl, lit: L } = this.B; K.box('#fbf6f0', x + .03, y, z, .14, h + .22, w + .22); (lit ? L : Gl).box(lit ? pick(['#ffd08a', '#ffbf8f', '#ffe3b5', '#ff9fb5']) : pick(['#22384f', '#2a4560', '#1c3046']), x + .08, y, z, .09, h, w); K.box('#fbf6f0', x + .12, y, z, .06, h, .07); K.box('#fbf6f0', x + .12, y + h * .18, z, .06, .06, w); K.box(acc, x + .14, y - h / 2 - .14, z, .3, .1, w + .4); if (lit && rnd() < .6) for (const s of [-1, 1]) L.box('#c96a58', x + .135, y, z + s * w * .4, .02, h, w * .16); }
  city() {
    const { stucco: S, smooth: K, glass: Gl, lit: L, neon: N } = this.B;
    const P = [['#f7b6a8', '#fff3ea', '#35b3ae', '#ff4f8b'], ['#8fd6cf', '#fffaf2', '#ff8f7a', '#3fe0d0'], ['#fde3b0', '#ffffff', '#f0728f', '#ff9440'], ['#e9a9c9', '#fff4f7', '#6a8fd8', '#b06bff'], ['#b9d8f2', '#ffffff', '#f5a04c', '#3fe0d0'], ['#fffaf0', '#f8c8b4', '#2aa7b8', '#ffd23f'], ['#f29d84', '#fff1e4', '#7c5bb5', '#ff4f8b'], ['#c9e6c5', '#fffdf5', '#ee7c94', '#ffd23f']];
    const row = [[-58, 14, 4, 0, 'Alveol', { v: 'OTEL', balc: 1 }], [-44, 12, 3, 1, 'Diyafram', { pyl: 'l', v: 'CLUB' }], [-32, 14, 5, 2, 'Bronş Palas', { v: 'PALAS', balc: 1 }], [-18, 14, 3, 3, 'Café Mola', { pyl: 'r', v: 'CAFE' }], [28, 14, 4, 4, 'Nefes', { balc: 1 }], [42, 16, 3, 5, 'Plevra', { pyl: 'l', v: 'SUITE' }], [66, 16, 5, 6, 'Trakea', {}], [82, 16, 3, 7, 'Surfaktan', { v: 'DANS' }], [-80, 14, 5, 5, 'Tidal', { pyl: 'r', v: 'OTEL' }], [-94, 14, 3, 6, 'Sinüs', { v: 'BAR' }], [-108, 14, 6, 1, 'Flamingo', { balc: 1 }], [-122, 14, 4, 4, 'Sahil', {}], [-138, 16, 6, 3, 'Okyanus', { v: 'PALAS' }]];
    for (const [z, w, f, p, n, o] of row) this.hotel(z, w, f, P[p], n, o);
    // Mehmet'in evi
    { const x = -13.6, z = 18; S.box('#ff9fb0', x, 1.75, z, 7.4, 3.3, 9); this.colliders.push([-17.4, -9.8, 13.4, 22.6]); const roof = new THREE.CylinderGeometry(.01, 1, 1, 4, 1); roof.rotateY(Math.PI / 4); this.B.stucco.add(roof, '#c8553d', mat4(x, 4.35, z, 0, 0, 0, 6.2, 1.9, 7.2)); K.box('#fff6ee', x, 3.45, z, 8, .18, 9.7); K.box('#fff6ee', -9.5, .22, z, 1.4, .2, 3); K.box('#2aa7b8', -9.86, 1.45, z, .12, 2.3, 1.15); K.box('#fff6ee', -9.9, 1.5, z, .1, 2.6, 1.45); K.sph('#ffd23f', -9.76, 1.4, z - .42, .05, 8); for (const s of [-1, 1]) { this.win(-9.9, 1.85, z + s * 2.7, 1.5, 1.4, '#2aa7b8', true); K.box('#c8553d', -9.55, 1.0, z + s * 2.7, .4, .28, 1.7); } for (const s of [-1, 1]) K.cyl('#fff6ee', -9, 1.75, z + s * 1.4, .09, 3.2, 10); K.box('#c8553d', -9.3, 3.28, z, 1.8, .14, 3.6); N.box('#ff4f8b', -8.39, 3.28, z, .04, .07, 3.6); const s = neonSign('Ev', '#ff4f8b', { h: 1.3 }); s.position.set(-8.95, 4.05, z); s.rotation.y = Math.PI / 2; this.g.add(s); this.signs.push(s);
      for (const q of [6, 26]) { S.box('#fff3ea', -9.75, .55, q === 6 ? 8.8 : 25.3, .25, .9, q === 6 ? 8.8 : 5); } }
    // arka sıra ve uzak siluet
    for (let z = -140; z < 100; z += 15) for (const x of [-34, -50]) { if (CROSS.some(c => Math.abs(z + 7 - c) < 11)) continue; const h = rr(10, 26) + (x < -40 ? 12 : 0), c = pick(P)[0]; S.box(c, x, h / 2, z + 7, 13, h, 12); K.box('#fff4ec', x, h + .2, z + 7, 13.4, .4, 12.4); for (let y = 3; y < h - 1; y += 3) for (let k = -2; k <= 2; k++) if (rnd() < .8) (rnd() < .5 ? L : Gl).box(rnd() < .6 ? '#ffd39a' : '#2b4058', x + 6.5, y, z + 7 + k * 2.2, .08, 1.5, 1.3); }
    const wt = canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(40,40,80,${.25 + Math.random() * .4})`; x.fillRect(4 + i * 10.4, 4 + j * 7.9, 7, 4.4); } }), we = canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let j = 0; j < 32; j++) for (let i = 0; i < 12; i++) if (Math.random() < .42) { x.fillStyle = pick(['#ffcf8a', '#ffe7c0', '#ff9fc0', '#9feaff']); x.fillRect(4 + i * 10.4, 4 + j * 7.9, 7, 4.4); } });
    const tm = this.towerM = new THREE.MeshStandardMaterial({ map: wt, emissiveMap: we, emissive: '#ffffff', emissiveIntensity: 1, roughness: .35, metalness: .3 }), n = 62, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), tm, n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { let x, z; if (i < 34) { x = rr(-120, 10) - (i % 3) * 18; z = rr(-250, -170); } else if (i < 46) { x = rr(-190, -85); z = rr(-160, 120); } else { x = rr(120, 320); z = rr(-430, -330); } const k = i < 46 ? 1 : .8; im.setMatrixAt(i, mat4(x, -1, z, 0, rr(-.1, .1), 0, rr(13, 24), rr(34, 105) * k, rr(13, 24))); im.setColorAt(i, c.set(pick(['#d9b7c9', '#b7c4dd', '#e8c9b4', '#a9b7d1', '#c9a9c9']))); } this.g.add(im);
    const isl = new THREE.Mesh(SPH(20), new THREE.MeshStandardMaterial({ color: '#3d5a4a', roughness: 1 })); isl.scale.set(140, 7, 60); isl.position.set(220, -2, -380); this.g.add(isl);
  }
  beach() {
    const { smooth: K, stucco: S, neon: N } = this.B;
    for (let i = 0; i < 16; i++) { const z = 34 - i * 8 + rr(-1.5, 1.5), x = rr(18.5, 27), c = pick(['#ff4f8b', '#2ac3b8', '#ffd23f', '#ff8a4c', '#5b7be0']); if (Math.abs(z + 30) < 6) continue; K.cyl('#fff', x, 1.25, z, .03, 2.5, 6); const g = geo('umb', () => new THREE.ConeGeometry(1, 1, 12, 1, true)); const seg = geo('umbs', () => { const a = []; for (let k = 0; k < 2; k++) { const l = []; for (let j = k; j < 12; j += 2) l.push(new THREE.CylinderGeometry(.02, 1, 1, 2, 1, true, j * Math.PI / 6, Math.PI / 6)); a.push(mergeGeometries(l)); } return a; }); K.add(seg[0], c, mat4(x, 2.6, z, 0, 0, .08, 1.45, .55, 1.45)); K.add(seg[1], '#fffaf2', mat4(x, 2.6, z, 0, 0, .08, 1.45, .55, 1.45)); for (const s of [-1, 1]) { const q = z + s * 1.05; K.box(s > 0 ? c : '#fffaf2', x + .2, .42, q, 1.3, .07, .6); K.add(BOX, s > 0 ? c : '#fffaf2', mat4(x - .72, .68, q, 0, 0, -.75, .75, .07, .6)); for (const u of [-.5, .75]) K.box('#e8e0d8', x + u, .27, q, .05, .32, .56); } }
    { // cankurtaran kulübesi
      const x = 23, z = -30; for (const a of [-1.3, 1.3]) for (const b of [-1.2, 1.2]) K.cyl('#fff', x + a, .9, z + b, .08, 2.2, 8); K.box('#fff6ee', x, 1.95, z, 4.4, .14, 3.9); S.box('#ffd23f', x - .2, 3, z, 2.6, 2, 2.6); for (let i = 0; i < 4; i++) K.box(i % 2 ? '#ff4f8b' : '#3fd5cb', x - .2, 2.2 + i * .5, z, 2.66, .24, 2.66); K.add(BOX, '#ff6f61', mat4(x - .2, 4.2, z, 0, 0, .12, 3.6, .14, 3.4)); K.box('#1d2747', x - 1.56, 3.1, z, .05, .95, 1.5); for (const s of [-1, 1]) { K.box('#fff', x, 2.75, z + s * 1.9, 4.4, .07, .07); for (let k = -2; k <= 2; k++) K.box('#fff', x + k, 2.38, z + s * 1.9, .06, .8, .06); } K.add(BOX, '#fff6ee', mat4(x - 3.4, 1.1, z, 0, 0, .58, 3.1, .1, 1)); const s = neonSign('112', '#ff4f8b', { h: .8, font: '800 130px "Barlow Condensed"' }); s.position.set(x - 1.62, 3.95, z); s.rotation.y = -Math.PI / 2; this.g.add(s); this.signs.push(s); }
    // yelkenliler
    this.boats = [[95, -120, '#fff'], [140, -190, '#ffd9c9'], [78, -60, '#fff'], [170, -90, '#ffe9d9']].map(([x, z, c], i) => { const b = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: .7 }), h = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, 6.3, 1.57, 1.57), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c1272d' : '#1d2747', roughness: .3 })); h.scale.set(1.2, 1.1, 4.4); h.position.y = .7; b.add(h); const sl = (p) => { const s = new THREE.Shape(); p.forEach((q, k) => k ? s.lineTo(...q) : s.moveTo(...q)); const me = new THREE.Mesh(new THREE.ShapeGeometry(s), m); me.rotation.y = Math.PI / 2; b.add(me); }; sl([[.3, 1.6], [.3, 10], [-3.4, 1.8]]); sl([[-.1 + .6, 1.4], [.6, 8.6], [3.9, 1.2]]); b.position.set(x, -.5, z); b.rotation.y = rr(0, 6); b.scale.setScalar(1.25); this.g.add(b); return b; });
  }
  furniture() {
    const { smooth: K, metal: Me, neon: N, lit: L, stucco: S } = this.B; this.lamps = [];
    for (let z = -140; z < 100; z += 14) { for (const s of [1, -1]) { const x = s > 0 ? 5.7 : -5.55, zz = z + (s > 0 ? 0 : 7); if (CROSS.some(c => Math.abs(zz - c) < 5)) continue; Me.cyl('#2d6f74', x, 2.5, zz, .06, 5, 10); Me.cyl('#2d6f74', x, .4, zz, .13, .8, 10); Me.box('#2d6f74', x - s * .6, 5, zz, 1.3, .07, .07); L.sph('#ffe2b0', x - s * 1.2, 4.82, zz, .2, 12); Me.cyl('#2d6f74', x - s * 1.2, 5.0, zz, .17, .12, 12); this.lamps.push([x - s * 1.2, 4.8, zz]); } }
    this.benches = []; for (let z = -84; z < 60; z += 14) if (Math.abs(z) > 4) { const x = 12.2; for (let i = 0; i < 4; i++) K.box(i % 2 ? '#ff6f8f' : '#ffb0a0', x - .28 + i * .16, .6, z, .13, .05, 1.8); for (let i = 0; i < 3; i++) K.box(i % 2 ? '#ff6f8f' : '#ffb0a0', x + .36, .8 + i * .17, z, .05, .13, 1.8); for (const s of [-1, 1]) { Me.box('#e8ecef', x, .37, z + s * .75, .62, .42, .06); Me.box('#e8ecef', x + .33, .85, z + s * .75, .05, .6, .06); } this.benches.push(new THREE.Vector3(x - .2, 0, z)); this.colliders.push([x - .4, x + .5, z - .95, z + .95]); }
    // bitiş kapısı
    const f = FINISH.z - 2.6; for (const s of [-1, 1]) { S.box('#ff9fb0', 9 + s * 3.6, 2.1, f, .7, 4.2, .7); K.box('#fff6ee', 9 + s * 3.6, 4.3, f, .95, .22, .95); N.box('#3fe0d0', 9 + s * 3.6, 2.1, f + .37, .06, 3.6, .04); this.colliders.push([9 + s * 3.6 - .4, 9 + s * 3.6 + .4, f - .4, f + .4]); } K.box('#fff6ee', 9, 4.85, f, 8.4, .9, .5); N.box('#ff4f8b', 9, 5.34, f + .2, 8.4, .06, .06); N.box('#ff4f8b', 9, 4.38, f + .2, 8.4, .06, .06); const s = neonSign('Kurtuluş Parkı', '#ff4f8b', { h: 1.12 }); s.position.set(9, 4.88, f + .28); this.g.add(s); this.signs.push(s);
    // trafik lambası (büyük, güvenlik görevi için)
    const T = this.light = new THREE.Group(); T.position.set(11.6, 0, -6); const dm = new THREE.MeshStandardMaterial({ color: '#20222c', roughness: .4, metalness: .4 }), bx = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.7, .7), dm); bx.position.y = 3.6; bx.castShadow = true; T.add(bx); const po = new THREE.Mesh(CYL(12), dm); po.scale.set(.1, 2.4, .1); po.position.y = 1.2; po.castShadow = true; T.add(po); this.bulbs = ['#ff2b3d', '#ffc21f', '#2bf28a'].map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c }), b = new THREE.Mesh(new THREE.SphereGeometry(.33, 20, 12, 0, 6.3, 0, 1.57).rotateX(Math.PI / 2), m); b.position.set(0, 4.42 - i * .82, .33); b.scale.z = .45; T.add(b); const v = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .45, 20, 1, true, Math.PI / 2 , Math.PI).rotateX(Math.PI / 2), dm); v.material.side = THREE.DoubleSide; v.position.set(0, 4.46 - i * .82, .55); T.add(v); return { m, c: new THREE.Color(c) }; }); T.rotation.y = -.25; this.g.add(T); this.colliders.push([11.3, 11.9, -6.3, -5.7]); this.setLight(2);
  }
  setLight(i, p = 1) { this.bulbs.forEach((b, k) => b.m.color.copy(b.c).multiplyScalar(k === i ? 1.9 * p : .07)); }
  plants() {
    const pm = wind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide, envMapIntensity: .7 }), .22), pg = palmGeometry(this.Q?.lite), P = [];
    const park = z => z < FINISH.z - 3.4 && z > -97;
    for (let z = -146; z < 100; z += 9.5) { if (!park(z) && !CROSS.some(c => Math.abs(z - c) < 4)) P.push([6.3, z, .95]); if (!park(z + 4.5)) P.push([14.6 + rr(-.3, .5), z + 4.5, 1.12]); if (!CROSS.some(c => Math.abs(z + 3 - c) < 5.5) && Math.abs(z + 3 - 18) > 5) P.push([-6.0, z + 3, 1]); }
    for (let i = 0; i < 12; i++) P.push([rr(17, 30), rr(-110, 60), rr(1, 1.25)]); for (const z of [9, 27]) P.push([-12, z, .9]);
    const c = new THREE.Color(); for (const [x, z] of P) if (x < 15) this.colliders.push([x - .25, x + .25, z - .25, z + .25]); cells(this.g, pg, pm, P, (im, i, [x, z, s]) => { im.setMatrixAt(i, mat4(x, .05, z, 0, rnd() * 6.28, 0, s * rr(.92, 1.08), s * rr(.9, 1.2), s)); im.setColorAt(i, c.setHSL(.1, .15 + rnd() * .2, .85 + rnd() * .15)); }, true); this.palmM = pm;
    const bm = wind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }), .12), bg = bushGeometry(), Q = [];
    for (let z = -146; z < 100; z += 1.05) { if (rnd() < .86) Q.push([13.75, z, rr(.8, 1.15)]); if (!CROSS.some(c => Math.abs(z - c) < 5) && !(z > 12 && z < 24)) if (rnd() < .55) Q.push([-9.1 + rr(-.1, .15), z, rr(.55, .8)]); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) Q.push([-9.1, 18 + s * (2 + k * .9), .9]);
    // Kurtuluş Parkı: çim şeritleri ve yapraklı ağaçlar
    const T = []; for (let z = FINISH.z - 4.5; z > -96; z -= 5.2) for (const x of [6.15, 12.1]) { if (CROSS.some(c => Math.abs(z - c) < 4.6) && x < 8) continue; const h = rr(2.7, 3.4), zz = z + rr(-.6, .6) - (x > 8 ? 2.2 : 0); this.B.smooth.cyl('#6b4a36', x, h / 2 + .1, zz, .15, h, 9); T.push([x, zz, rr(1.9, 2.5), h]); T.push([x + rr(-.7, .7), zz + rr(-.8, .8), rr(1.3, 1.8), h + .9]); this.colliders.push([x - .25, x + .25, zz - .25, zz + .25]); }
    { const a = FINISH.z - 3.4, b = -96; for (const x of [6.15, 12.1]) { this.B.smooth.box('#5d9a48', x, .16, (a + b) / 2, 1.7, .07, a - b); for (const s of [-1, 1]) this.B.smooth.box('#efe4da', x + s * .9, .18, (a + b) / 2, .1, .12, a - b); } }
    for (let z = FINISH.z - 6; z > -94; z -= 2.6) for (const x of [6.15, 12.1]) if (rnd() < .7) Q.push([x + rr(-.4, .4), z, rr(.35, .55)]);
    cells(this.g, bg, bm, T, (im, i, [x, z, s, h]) => im.setMatrixAt(i, mat4(x, h, z, 0, rnd() * 6.28, 0, s)), true);
    cells(this.g, bg, bm, T, (im, i, [x, z, s, h]) => im.setMatrixAt(i, mat4(x, h + .12 * s, z, Math.PI, rnd() * 6.28, 0, s * .97, s * .72, s * .97)), false);
    cells(this.g, bg, bm, Q, (im, i, [x, z, s]) => im.setMatrixAt(i, mat4(x, .12 + s * .1, z, 0, rnd() * 6.28, 0, s)), false); this.bushM = bm;
  }
  traffic() {
    this.cars = []; const C = [['conv', '#ff6fa0'], ['sedan', '#35c4bb'], ['sedan', '#f6c945'], ['conv', '#f4f1ea'], ['sedan', '#e8553f'], ['sedan', '#7a62d6']];
    C.forEach(([t, c], i) => { const g = makeCar(t, c), dir = i % 2 ? 1 : -1; g.position.set(dir < 0 ? 2.55 : -2.55, 0, -120 + i * 38); g.rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2; this.g.add(g); this.cars.push({ g, dir, v: 7, max: rr(6.5, 8.5), honk: 0 }); });
    for (const [x, z, t, c, r] of [[-24, 1.9, 'conv', '#ff9fb0', 0], [-30, -1.9, 'sedan', '#9fd8e8', Math.PI], [-20.5, 60.2, 'sedan', '#f7e3c0', Math.PI]]) { const g = makeCar(t, c); g.position.set(x, 0, z); g.rotation.y = r; this.g.add(g); this.colliders.push([x - 2.4, x + 2.4, z - .95, z + .95]); this.parked ||= g; }
    const gm = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .8, side: THREE.DoubleSide }), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.1, 0, 0, .14, .42, .03, 0, .42, .03, 0, 0, 0, .14, .8, -.02, .12], 3)); wing.computeVertexNormals();
    this.gulls = [...Array(14)].map((_, i) => { const g = new THREE.Group(), b = new THREE.Mesh(SPH(8), gm); b.scale.set(.09, .09, .26); g.add(b); const a = new THREE.Mesh(wing, gm), c = new THREE.Mesh(wing, gm); c.scale.x = -1; g.add(a, c); this.g.add(g); return { g, a, c, r: rr(8, 28), h: rr(7, 17), s: rr(.12, .3) * (i % 2 ? 1 : -1), p: rr(0, 6.3), x: rr(20, 60), z: rr(-110, 10) }; });
  }
  pier() {
    const { smooth: K, neon: N, lit: L, stucco: S } = this.B, z = -104; K.box('#b98d72', 62, 1.0, z, 74, .3, 10); for (let x = 30; x < 98; x += 6) for (const s of [-4, 4]) K.cyl('#8a6653', x, -.6, z + s, .28, 3.4, 8); for (const s of [-1, 1]) { K.box('#fff', 62, 2.05, z + s * 4.9, 74, .08, .08); N.box(s < 0 ? '#3fe0d0' : '#ff4f8b', 62, 1.16, z + s * 5.02, 74, .06, .04); for (let x = 26; x < 99; x += 2) K.box('#fff', x, 1.6, z + s * 4.9, .07, .9, .07); }
    [['#ff9fb0', 40], ['#8fd6cf', 48], ['#fde3b0', 88]].forEach(([c, x], i) => { S.box(c, x, 2.7, z - 1, 5, 3.2, 4.4); K.add(geo('pr', () => { const g = new THREE.CylinderGeometry(.02, 1, 1, 4); g.rotateY(Math.PI / 4); return g; }), '#fff6ee', mat4(x, 5, z - 1, 0, 0, 0, 4, 1.5, 3.6)); L.box('#ffcf94', x, 2.6, z + 1.23, 3.6, 1.6, .06); });
    const W = this.wheel = new THREE.Group(); W.position.set(68, 18.5, z); const R = 15.5, st = new THREE.MeshStandardMaterial({ color: '#f4eef2', roughness: .35, metalness: .4 }), n1 = this.wheelN = [new THREE.MeshBasicMaterial({ color: '#ff4f8b' }), new THREE.MeshBasicMaterial({ color: '#3fe0d0' }), new THREE.MeshBasicMaterial({ color: '#ffd23f' })]; this.wheelN.forEach(m => m.userData.c = m.color.clone());
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(R, .13, 8, 72), n1[0]); a.position.z = s; W.add(a); const b = new THREE.Mesh(new THREE.TorusGeometry(R * .72, .08, 6, 60), n1[1]); b.position.z = s; W.add(b); } const sp = [], sn = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (const s of [-1, 1]) { sp.push(new THREE.CylinderGeometry(.07, .07, R, 5).applyMatrix4(mat4(Math.cos(a) * R / 2, Math.sin(a) * R / 2, s, 0, 0, a - Math.PI / 2))); sn.push(new THREE.CylinderGeometry(.045, .045, R * .9, 5).applyMatrix4(mat4(Math.cos(a) * R / 2, Math.sin(a) * R / 2, s * 1.12, 0, 0, a - Math.PI / 2))); } sp.push(new THREE.CylinderGeometry(.06, .06, 2, 5).applyMatrix4(mat4(Math.cos(a) * R, Math.sin(a) * R, 0, Math.PI / 2))); } W.add(new THREE.Mesh(mergeGeometries(sp), st), new THREE.Mesh(mergeGeometries(sn), n1[2])); const hub = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 20).rotateX(Math.PI / 2), st); W.add(hub);
    this.cabs = [...Array(16)].map((_, i) => { const c = new THREE.Mesh(geo('cab', () => new THREE.SphereGeometry(1.05, 14, 10)), new THREE.MeshStandardMaterial({ color: ['#ff6fa0', '#35c4bb', '#f6c945', '#ff8a4c'][i % 4], roughness: .3 })); c.userData.a = i / 16 * Math.PI * 2; W.add(c); return c; }); this.g.add(W);
    for (const s of [-1, 1]) for (const k of [-1, 1]) { const a = new THREE.Vector3(68, 18.5, z + s * 1.7), b = new THREE.Vector3(68 + k * 8.5, 1, z + s * 3.6), m = new THREE.Mesh(CYL(8), st); m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(.3, a.distanceTo(b), .3); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); this.g.add(m); }
  }
  gps() { // yerdeki pembe rota çizgisi
    this.curve = new THREE.CatmullRomCurve3(ROUTE, false, 'centripetal', .3); const n = 180, pts = this.curve.getSpacedPoints(n); this.path = pts; this.pathLen = this.curve.getLength(); const pos = [], uv = [], idx = [], t = new THREE.Vector3();
    pts.forEach((p, i) => { t.copy(pts[Math.min(n, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); const y = Math.abs(p.x) < 5 ? .03 : .16; for (const s of [-1, 1]) { pos.push(p.x - t.z * s * .42, y, p.z + t.x * s * .42); uv.push(s * .5 + .5, i / n * this.pathLen); } if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.gpsM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uT: { value: 0 }, uP: { value: 0 }, uO: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform float uT,uP,uO; void main(){ float e = abs(vUv.x-.5)*2.; float a = smoothstep(1.,.8,e); float ch = fract(vUv.y*.55 + e*.3 - uT*.9); float c = smoothstep(.5,.56,ch)*smoothstep(1.,.94,ch); float k = smoothstep(uP-.5,uP+1.5,vUv.y) * smoothstep(uP+34.,uP+16.,vUv.y); gl_FragColor = vec4(mix(vec3(1.,.16,.5), vec3(2.6,1.2,1.9), c), a*(.34+c*.6)*k*uO); }' });
    const m = this.gpsMesh = new THREE.Mesh(g, this.gpsM); m.renderOrder = 3; this.g.add(m);
    this.marker = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 40, 1, true).translate(0, 1.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, col: { value: new THREE.Color('#ff3d8f') } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform float uT; uniform vec3 col; void main(){ float a = pow(max(0.,1.-vUv.y),2.2)*.42 + .25*smoothstep(.04,0.,abs(fract(vUv.y*2.-uT*.5)-.5))*(1.-vUv.y); gl_FragColor = vec4(col*1.9, a); }' })); this.marker.renderOrder = 4; this.g.add(this.marker);
  }
  applyTime(T, cube) {
    this.T = T; const U = this.seaU; U.tC.value = cube; U.sunDir.value.copy(T.sunDir); U.sunC.value.copy(T.sunC); U.sea.value.copy(T.sea); U.deep.value.copy(T.deep); U.fogC.value.copy(T.fog); U.fogD.value = T.fogD; U.sunI.value = T.sunI;
    this.M.neon.color.setScalar(T.neon); this.M.lit.color.setScalar(T.lit * .72 + .3); this.signs.forEach(s => s.material.color.setScalar(Math.max(.9, T.neon * .85 * s.material.userData.glow))); this.towerM.emissiveIntensity = T.lit * .55; this.wheelN.forEach(m => m.color.copy(m.userData.c).multiplyScalar(Math.max(.8, T.neon)));
    const cm = this.cars[0].g.userData.mats; cm.lf.color.set('#fff3d0').multiplyScalar(1 + T.neon); cm.lr.color.set('#ff2233').multiplyScalar(.8 + T.neon);
  }
  collide(p, r = .35) {
    for (const [a, b, c, d] of this.colliders) if (p.x > a - r && p.x < b + r && p.z > c - r && p.z < d + r) { const l = p.x - a + r, R = b + r - p.x, t = p.z - c + r, o = d + r - p.z, m = Math.min(l, R, t, o); if (m === l) p.x = a - r; else if (m === R) p.x = b + r; else if (m === t) p.z = c - r; else p.z = d + r; }
    p.x = Math.min(33, Math.max(-28, p.x)); p.z = Math.min(58, Math.max(-96, p.z)); if (p.x < -9.4 && !CROSS.some(c => Math.abs(p.z - c) < 3.7)) p.x = -9.4;
  }
  floor(x, z) { if (Math.abs(x) < 5 || (x < -5 && CROSS.some(c => Math.abs(z - c) < 4))) return 0; if (x < 13) return .14; return .13 - THREE.MathUtils.smoothstep(x, 25, 46) * 1.35; }
  update(dt, who, hooks) {
    const t = this.t += dt; this.palmM.userData.t.value = this.bushM.userData.t.value = t; this.seaU.uT.value = t; this.gpsM.uniforms.uT.value = t; this.marker.material.uniforms.uT.value = t;
    this.wheel.rotation.z = t * .06; for (const c of this.cabs) { const a = c.userData.a; c.position.set(Math.cos(a) * 15.5, Math.sin(a) * 15.5, 0); }
    this.boats.forEach((b, i) => { b.position.y = -.5 + Math.sin(t * .8 + i) * .15; b.rotation.z = Math.sin(t * .6 + i * 2) * .04; b.position.z += Math.sin(i + 1) * dt * .35; });
    for (const g of this.gulls) { const a = g.p + t * g.s; g.g.position.set(g.x + Math.cos(a) * g.r, g.h + Math.sin(t * .5 + g.p) * 1.2, g.z + Math.sin(a) * g.r); g.g.rotation.set(0, -a + (g.s > 0 ? 0 : Math.PI), g.s > 0 ? -.3 : .3); const f = Math.sin(t * 7 + g.p * 9) * Math.max(.15, Math.sin(t * .7 + g.p)); g.a.rotation.z = f * .6; g.c.rotation.z = -f * .6; }
    for (const c of this.cars) { const z = c.g.position.z, x = c.g.position.x; let go = c.max; if (who && Math.abs(who.x - x) < 3.4 && Math.abs(who.x) < 5.2) { const d = (who.z - z) * c.dir; if (d > -1 && d < 13) { go = d < 5.2 ? 0 : (d - 5) * .9; if (d < 8 && c.honk <= 0 && go < 1) { c.honk = 9; hooks?.honk?.(c); } } } for (const o of this.cars) if (o !== c && o.dir === c.dir) { const d = (o.g.position.z - z) * c.dir; if (d > 0 && d < 10) go = Math.min(go, Math.max(0, o.v - .5 + (d - 7))); } c.honk -= dt; c.v += (go - c.v) * Math.min(1, dt * (go < c.v ? 5 : 1.2)); c.g.position.z += c.dir * c.v * dt; if (c.g.position.z * c.dir > 104 + (c.dir < 0 ? 40 : 0)) c.g.position.z = c.dir > 0 ? -144 : 104; c.g.position.y = Math.sin(t * 9 + x) * .006 * c.v; }
  }
}
