// Gökyüzü: günün saatine göre küp dokuya pişirilir; deniz ve tüm yansımalar aynı dokuyu kullanır.
import * as THREE from 'three';
const C = h => new THREE.Color(h);
const SUN = h => new THREE.Vector3(.42, Math.sin(h), -1).normalize();
export const TIMES = {
  sabah: { top: C('#1b5fb4'), mid: C('#4aa3e6'), hor: C('#ffc894'), cloud: C('#fff3e6'), cloudD: C('#c9cfe8'), sunC: C('#ffe2b0'), sunDir: SUN(.36), sunI: 3.2, sunP: .38, hemiS: C('#bfdcff'), hemiG: C('#d9b48c'), hemiI: 1.15, fog: C('#e9c8b4'), fogD: .0028, env: .55, neon: .6, lit: .3, sea: C('#0f8f9c'), deep: C('#0a3f66'), key: new THREE.Vector3(.55, .72, -.28), keyC: C('#ffe6c4'), expo: .92 },
  ogle: { top: C('#1f6cc0'), mid: C('#74b7ea'), hor: C('#dff0f5'), cloud: C('#ffffff'), cloudD: C('#b5c4dc'), sunC: C('#fff6e0'), sunDir: SUN(.9), sunI: 3.2, sunP: .4, hemiS: C('#cfe6ff'), hemiG: C('#d9c09c'), hemiI: .8, fog: C('#d5e6ee'), fogD: .0035, env: .65, neon: .4, lit: .2, sea: C('#12a0a8'), deep: C('#0a4a78'), key: new THREE.Vector3(.5, .9, -.1), keyC: C('#fff2dc'), expo: .9 },
  gunbatimi: { top: C('#33276e'), mid: C('#b8488e'), hor: C('#ff9a4a'), cloud: C('#ff8f6b'), cloudD: C('#6a2f7a'), sunC: C('#ffb35c'), sunDir: SUN(.105), sunI: 3.2, sunP: 1.25, hemiS: C('#c98be0'), hemiG: C('#c9785c'), hemiI: 1.35, fog: C('#e57f72'), fogD: .0048, env: .85, neon: 1.9, lit: .85, sea: C('#274a86'), deep: C('#1c1f55'), key: new THREE.Vector3(.5, .42, -.42), keyC: C('#ffab6b'), expo: .95 },
  aksam: { top: C('#0d0f33'), mid: C('#43246f'), hor: C('#ff5f7c'), cloud: C('#b04a86'), cloudD: C('#25194f'), sunC: C('#ff6f61'), sunDir: SUN(.03), sunI: 1.5, sunP: .8, hemiS: C('#6f63c9'), hemiG: C('#6b3f74'), hemiI: 1.7, fog: C('#7c3a78'), fogD: .0055, env: 1.1, neon: 2.9, lit: 1.15, sea: C('#1c2f70'), deep: C('#12123f'), key: new THREE.Vector3(.4, .6, -.35), keyC: C('#ff9aa8'), expo: 1.05 },
};

const FRAG = /* glsl */`
precision highp float; varying vec3 vD; uniform vec3 top, mid, hor, cloud, cloudD, sunC, sunDir; uniform float sunP;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for(int i=0;i<6;i++){ s += a*n3(p); p = p*2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vD); float y = max(d.y, 0.);
  vec3 c = mix(hor, mid, smoothstep(.0, .24, y)); c = mix(c, top, smoothstep(.14, .72, y));
  float s = max(dot(d, sunDir), 0.);
  float warm = pow(max(dot(normalize(d.xz), normalize(sunDir.xz)) * .5 + .5, 0.), 3.) * exp(-y * 5.5);
  c = mix(c, hor * 1.12, warm * .75);
  c += sunC * (pow(s, 6.) * .16 + pow(s, 48.) * .34 + pow(s, 420.) * .75) * sunP;
  vec2 pl = d.xz / (y + .16);
  float w = fbm(vec3(pl * vec2(.85, 1.5), 1.)), f = fbm(vec3(pl * vec2(1.5, 2.9) + w * 1.6, 4.));
  float cov = smoothstep(.5, .78, f) * smoothstep(.015, .1, y) * smoothstep(1., .35, y);
  float f2 = fbm(vec3((pl + sunDir.xz * .12) * vec2(1.5, 2.9) + w * 1.6, 4.));
  float li = clamp((f - f2) * 3.2 + .55, 0., 1.);
  vec3 cc = mix(cloudD, cloud, li) + sunC * pow(s, 5.) * .55 * li;
  c = mix(c, cc, cov * .82);
  float st = smoothstep(.02, .18, fbm(vec3(d.x * 2.6, y * 34., d.z * 2.6)) - .5) * exp(-pow((y - .07) * 15., 2.));
  c = mix(c, mix(cloudD, cloud, .55) + sunC * pow(s, 9.) * .7, st * .55);
  if (d.y < 0.) c = mix(c, hor * .55, smoothstep(0., -.2, d.y));
  gl_FragColor = vec4(clamp(c, vec3(0.), vec3(20.)), 1.);
}`;

export class Sky {
  constructor(renderer, scene, size = 512) {
    this.r = renderer; this.scene = scene;
    this.U = { top: { value: C(0) }, mid: { value: C(0) }, hor: { value: C(0) }, cloud: { value: C(0) }, cloudD: { value: C(0) }, sunC: { value: C(0) }, sunDir: { value: new THREE.Vector3() }, sunP: { value: 1 } };
    const bake = new THREE.ShaderMaterial({ uniforms: this.U, side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: FRAG });
    this.bs = new THREE.Scene(); this.bs.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), bake));
    this.rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cc = new THREE.CubeCamera(.1, 50, this.rt); this.pm = new THREE.PMREMGenerator(renderer);
    this.sunU = { value: new THREE.Vector3() }; this.sunCU = { value: C(0) };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
      uniforms: { tC: { value: this.rt.texture }, sunDir: this.sunU, sunC: this.sunCU }, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `uniform samplerCube tC; uniform vec3 sunDir, sunC; varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = textureCube(tC, d).rgb;
        float a = acos(clamp(dot(d, sunDir), -1., 1.)); c = mix(c, sunC * 5., smoothstep(.036, .0335, a) * smoothstep(-.004, .004, d.y)); gl_FragColor = vec4(c, 1.); }`,
    }));
    dome.frustumCulled = false; dome.renderOrder = -10; this.dome = dome; scene.add(dome);
  }
  set(name) {
    const T = TIMES[name]; for (const k of ['top', 'mid', 'hor', 'cloud', 'cloudD', 'sunC', 'sunDir']) this.U[k].value.copy(T[k]); this.U.sunP.value = T.sunP;
    this.sunU.value.copy(T.sunDir); this.sunCU.value.copy(T.sunC);
    this.cc.update(this.r, this.bs);
    this.env?.dispose(); this.env = this.pm.fromCubemap(this.rt.texture);
    this.scene.environment = this.env.texture; this.scene.environmentIntensity = T.env;
    this.T = T; this.name = name; return T;
  }
}
