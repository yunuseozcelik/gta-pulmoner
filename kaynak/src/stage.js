// Sahne: çizici, ışıklar, gölge, post-process, kalite kademeleri
import * as THREE from 'three';
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { Sky } from './sky.js';
export class Stage {
  constructor({ dpr, quality = 2, parent = document.body } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; parent.prepend(r.domElement); r.domElement.id = 'c';
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, .1, 1600); this.scene.fog = new THREE.FogExp2('#fff', .004);
    this.sky = new Sky(r, this.scene, 512);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); this.key = new THREE.DirectionalLight('#fff', 3); this.fill = new THREE.DirectionalLight('#ffd9c9', .7); this.scene.add(this.hemi, this.key, this.key.target, this.fill, this.fill.target);
    const s = this.key.shadow; this.key.castShadow = true; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 130; s.bias = -.0004; s.normalBias = .045; this.span = 26; this.setSpan(26);
    const c = this.comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.rp = new RenderPass(this.scene, this.cam); c.addPass(this.rp);
    this.bloom = new BloomEffect({ luminanceThreshold: 1.0, luminanceSmoothing: .25, intensity: .85, mipmapBlur: true, radius: .72 }); this.tm = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }); this.vig = new VignetteEffect({ darkness: .42, offset: .28 }); this.sat = new HueSaturationEffect({ saturation: .12 });
    this.p1 = new EffectPass(this.cam, this.bloom, this.tm, this.sat, this.vig); c.addPass(this.p1); this.p2 = new EffectPass(this.cam, new SMAAEffect()); c.addPass(this.p2);
    this.maxDpr = dpr || Math.min(devicePixelRatio || 1, 2); this.q = -1; this.shift = 0; this.shiftT = 0; this.setQuality(quality); addEventListener('resize', () => this.resize());
  }
  setSpan(v) { const c = this.key.shadow.camera; c.left = c.bottom = -v; c.right = c.top = v; c.updateProjectionMatrix(); this.span = v; }
  setQuality(q) { if (q === this.q) return; this.q = q; this.dpr = Math.min(this.maxDpr, [1, 1.4, 2][q]); const s = this.key.shadow, n = [1024, 1536, 2048][q]; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } this.p2.enabled = q > 0; this.p1.renderToScreen = q === 0; this.p2.renderToScreen = q > 0; this.resize(); }
  resize() { const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  time(n, inside) {
    const T = this.sky.set(n); this.scene.fog.color.copy(T.fog); this.scene.fog.density = inside ? 0 : T.fogD; this.hemi.color.copy(T.hemiS); this.hemi.groundColor.copy(T.hemiG); this.hemi.intensity = T.hemiI; this.key.color.copy(T.keyC); this.key.intensity = T.sunI; this.keyDir = T.key.clone().normalize(); this.fill.intensity = inside ? .5 : .95; this.r.toneMappingExposure = T.expo; this.world?.applyTime(T, this.sky.rt.texture); return T;
  }
  focus(p) { const s = this.span * 2 / this.key.shadow.mapSize.x * 8, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s; this.key.target.position.set(x, 0, z); this.key.position.set(x, 0, z).addScaledVector(this.keyDir, 60); this.fill.target.position.copy(p); this.fill.position.copy(this.cam.position).add(new THREE.Vector3(0, 3, 0)); }
  fit(w, h) { const a = this.cam.aspect, t = Math.tan(this.cam.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / t / a); } // kadraja sığan mesafe
  render(dt) { this.shift += (this.shiftT - this.shift) * Math.min(1, dt * 5); if (Math.abs(this.shift) > .001) this.cam.setViewOffset(this.w, this.h, 0, this.shift * this.h, this.w, this.h); else if (this.cam.view) this.cam.clearViewOffset(); this.r.info.reset(); this.comp.render(dt); }
  info() { const i = this.r.info.render; return i.triangles + ' / ' + i.calls; }
}
