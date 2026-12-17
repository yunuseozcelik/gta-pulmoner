// Yardımcılar: dokular, geometri birleştirme
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const rnd = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296))(7331);
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = a => a[rnd() * a.length | 0];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const G = {};
export const geo = (k, f) => G[k] || (G[k] = f());
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = (n = 12) => geo('c' + n, () => new THREE.CylinderGeometry(1, 1, 1, n));
export const SPH = (n = 12) => geo('s' + n, () => new THREE.SphereGeometry(1, n, Math.ceil(n * .7)));

export class Batch { // aynı malzemeli her şeyi bölge bölge tek çizime toplar
  constructor(mat, { cast = true, recv = true, cell = 46 } = {}) { this.mat = mat; this.o = { cast, recv }; this.cell = cell; this.b = new Map(); }
  add(g, color, m) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = new Float32Array(N * 3), uv = new Float32Array(N * 2), C = new THREE.Color(color);
    for (let i = 0; i < N; i++) {
      c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b;
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ay > ax && ay > az) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); } else if (ax > az) { uv[i * 2] = p.getZ(i); uv[i * 2 + 1] = p.getY(i); } else { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); }
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const k = Math.floor(m.elements[14] / this.cell); (this.b.get(k) || this.b.set(k, []).get(k)).push(g); return this;
  }
  box(c, x, y, z, w, h, d, ry = 0) { return this.add(BOX, c, mat4(x, y, z, 0, ry, 0, w, h, d)); }
  cyl(c, x, y, z, r, h, n = 12, rx = 0, ry = 0, rz = 0) { return this.add(CYL(n), c, mat4(x, y, z, rx, ry, rz, r, h, r)); }
  sph(c, x, y, z, r, n = 12, sy = 1) { return this.add(SPH(n), c, mat4(x, y, z, 0, 0, 0, r, r * sy, r)); }
  build(parent) { const out = []; for (const l of this.b.values()) { const me = new THREE.Mesh(mergeGeometries(l), this.mat); me.castShadow = this.o.cast; me.receiveShadow = this.o.recv; parent.add(me); out.push(me); } this.b.clear(); return out; }
}
export function canvasTex(w, h, draw, { srgb = true, repeat, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
// döşenebilir değer gürültüsü -> yükseklik alanı
export function heightField(n, octs, seed = 1) {
  const H = new Float32Array(n * n); let amp = 1;
  for (const f of octs) {
    const g = new Float32Array(f * f); let s = seed * 999 + f; for (let i = 0; i < g.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0; g[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const I = (i + 1) % f, J = (j + 1) % f;
      H[y * n + x] += amp * ((g[j * f + i] * (1 - a) + g[j * f + I] * a) * (1 - b) + (g[J * f + i] * (1 - a) + g[J * f + I] * a) * b - .5);
    } amp *= .55;
  } return H;
}
export function normalTex(H, n, k, repeat) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], b = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x], l = 1 / Math.hypot(a * k, b * k, 1), i = (y * n + x) * 4;
    d[i] = (-a * k * l * .5 + .5) * 255; d[i + 1] = (-b * k * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (repeat) t.repeat.set(...repeat); t.needsUpdate = true; return t;
}
export function grayTex(H, n, lo, hi, repeat, srgb) {
  let a = 1e9, b = -1e9; for (const v of H) { a = Math.min(a, v); b = Math.max(b, v); }
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = Math.min(255, (lo + (hi - lo) * (H[i] - a) / (b - a)) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (repeat) t.repeat.set(...repeat); t.needsUpdate = true; return t;
}
