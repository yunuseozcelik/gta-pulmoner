// Tüm sesler canlı sentez: özgün synthwave döngüsü, dalga sesi, efektler
let A, master, mus, sfx, sea, on = true, step = 0, next = 0, timer, inten = .5;
const f = n => 440 * Math.pow(2, (n - 69) / 12);
const CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
const ARP = [0, 2, 3, 1, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 2];
let nb; const noise = () => nb ||= (() => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
function osc(type, fr, t, dur, vol, out, { at = .005, cut, cutE, det = 0 } = {}) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = fr; o.detune.value = det; let n = o; if (cut) { const l = A.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 4; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(cutE || cut, t + dur); o.connect(l); n = l; } n.connect(g); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.start(t); o.stop(t + dur + .03); return o; }
function nz(t, dur, vol, type, fr, out, q = .8, frE) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise(); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(fr, t); if (frE) b.frequency.exponentialRampToValueAtTime(frE, t + dur); s.connect(b); b.connect(g); g.connect(out); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.start(t, Math.random()); s.stop(t + dur + .02); return g; }
function tick() {
  if (!A || A.state !== 'running') return; const s16 = 60 / 98 / 4; if (next < A.currentTime) next = A.currentTime + .05;
  while (next < A.currentTime + .18) { const t = next, i = step % 16, c = CH[(step >> 4) % 4];
    if (i % 2 === 0) osc('sawtooth', f(c[0] - 12 + (i % 8 === 6 ? 12 : 0)), t, .2, .17, mus, { cut: 700, cutE: 160 });
    if (i === 0) for (const n of c.slice(1)) for (const d of [-9, 9]) osc('sawtooth', f(n), t, s16 * 16, .021, mus, { at: .25, cut: 900, cutE: 1700, det: d });
    if (inten > .3) osc('square', f(c[1 + ARP[i] % 3] + 12), t, .16, .026, mus, { cut: 2600, cutE: 600 });
    if (inten > .6) { if (i % 4 === 0) { const o = osc('sine', 120, t, .2, .42, mus); o.frequency.exponentialRampToValueAtTime(42, t + .11); } if (i % 8 === 4) nz(t, .2, .13, 'bandpass', 1900, mus, .6); if (i % 2) nz(t, .035, .03, 'highpass', 8000, mus); }
    next += s16; step++; }
}
export const audio = {
  start() { if (A) { A.resume?.(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } master = A.createGain(); master.gain.value = on ? .8 : 0; const cp = A.createDynamicsCompressor(); master.connect(cp); cp.connect(A.destination); mus = A.createGain(); mus.gain.value = .5; mus.connect(master); sfx = A.createGain(); sfx.gain.value = .9; sfx.connect(master); sea = A.createGain(); sea.gain.value = 0; const s = A.createBufferSource(); s.buffer = noise(); s.loop = true; const l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 520; s.connect(l); l.connect(sea); sea.connect(master); s.start(); const lf = A.createOscillator(), lg = A.createGain(); lf.frequency.value = .11; lg.gain.value = .03; lf.connect(lg); lg.connect(sea.gain); lf.start(); timer = setInterval(tick, 60); },
  mute(v) { on = !v; if (A) master.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .05); }, get muted() { return !on; },
  mood(i, s = .05) { inten = i; if (A) { mus.gain.setTargetAtTime(.28 + i * .28, A.currentTime, .4); sea.gain.setTargetAtTime(s, A.currentTime, .5); } },
  hush(v) { A && (v ? A.suspend() : A.resume()); },
  play(n, p = 0) { if (!A) return; const t = A.currentTime + .01, o = sfx; ({
    coin: () => { osc('triangle', f(81 + p), t, .12, .16, o); osc('triangle', f(88 + p), t + .06, .22, .16, o); }, tap: () => osc('square', 320, t, .05, .07, o, { cut: 1800 }), chop: () => { nz(t, .05, .4, 'bandpass', 1500, o); osc('sine', 190, t, .07, .3, o); },
    ok: () => [72, 76, 79, 84].forEach((n, i) => osc('triangle', f(n), t + i * .07, .3, .15, o)), bad: () => [57, 53].forEach((n, i) => osc('sawtooth', f(n), t + i * .15, .28, .13, o, { cut: 900, cutE: 200 })), pass: () => [[57, 0], [64, 0], [69, 0], [60, .22], [67, .22], [72, .22], [62, .44], [69, .44], [74, .44], [76, .44], [81, .66]].forEach(([n, d]) => osc('sawtooth', f(n), t + d, .9, .075, o, { cut: 3200, cutE: 500 })),
    msg: () => [84, 91].forEach((n, i) => osc('sine', f(n), t + i * .12, .25, .2, o)), honk: () => { for (const n of [349, 440]) { osc('square', n, t, .16, .05, o, { cut: 1500 }); osc('square', n, t + .22, .3, .05, o, { cut: 1500 }); } }, in: () => nz(t, 1.3, .07, 'bandpass', 700, o, 1.2, 1700), out: () => nz(t, 2.2, .1, 'bandpass', 1500, o, 1.2, 420), lift: () => { osc('sine', 130, t, .16, .3, o); nz(t, .5, .07, 'bandpass', 1200, o, 1, 500); }, tick: () => osc('sine', 900, t, .04, .1, o), type: () => nz(t, .03, .12, 'highpass', 3500, o),
  })[n]?.(); },
};
