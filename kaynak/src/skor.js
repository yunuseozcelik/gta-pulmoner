// Canlı skor tablosu. Sunucumuz yok: skorlar ücretsiz açık MQTT noktalarına "kalıcı mesaj" olarak, yedek olarak da ntfy.sh'a (düz HTTPS, 12 saat saklar) bırakılır.
import qrcode from 'qrcode-generator';
export const TOPLAM = 300;
const KANAL = 'gtapulmoner-7c41e9/' + (/localhost|127\.0/.test(location.hostname) || location.search.includes('deneme') ? 'deneme' : 'v1') + '/';
const YAYIN = __DEV__ && location.search.includes('yerel') ? ['ws://127.0.0.1:9001/mqtt', 'ws://127.0.0.1:9002/mqtt'] : ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const YEDEK = __DEV__ ? null : 'https://ntfy.sh/' + KANAL.replace(/\//g, '-').slice(0, -1);
const DENEME = location.search.includes('deneme');
const gunluk = []; const iz = t => { if (DENEME) { gunluk.push(t); let e = document.getElementById('tani'); if (!e) { e = document.createElement('pre'); e.id = 'tani'; e.style.cssText = 'position:fixed;left:0;bottom:0;margin:0;background:#000;color:#fff;font:13px monospace;z-index:99;white-space:pre-wrap;padding:6px'; document.body.append(e); } e.textContent = gunluk.slice(-14).join('\n'); } };
const enc = new TextEncoder(), dec = new TextDecoder();
const oku = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const paket = (h, b) => { const o = [h]; let n = b.length; do { let d = n % 128; n = n / 128 | 0; if (n) d |= 128; o.push(d); } while (n); return Uint8Array.from([...o, ...b]); };
class Mqtt { // MQTT 3.1.1'in bize lazım kadarı
  constructor(url, hooks) { this.url = url; this.h = hooks; this.bekle = 800; this.ok = false; this.ac(); }
  ac() {
    let w; try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    w.onopen = () => w.send(paket(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('gtp' + Math.random().toString(36).slice(2, 12))]));
    w.onmessage = e => { const y = new Uint8Array(e.data), t = new Uint8Array(buf.length + y.length); t.set(buf); t.set(y, buf.length); buf = t;
      for (;;) { if (buf.length < 2) return; let i = 1, n = 0, m = 1, d; do { if (i >= buf.length || i > 4) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128); if (buf.length < i + n) return; const tip = buf[0] >> 4, qos = buf[0] >> 1 & 3, b = buf.subarray(i, i + n); buf = buf.slice(i + n);
        iz(`${this.url.slice(6, 22)} tip${tip} kod${b[1]} ${b.length > 2 ? b[2] : ''}`); if (tip === 2 && b[1] === 0) { this.ok = true; this.bekle = 800; w.send(paket(0x82, [0, 1, ...str(KANAL + '+'), 0])); clearInterval(this.p); this.p = setInterval(() => w.readyState === 1 && w.send(Uint8Array.of(0xc0, 0)), 25000); this.h.acildi(this); }
        else if (tip === 3) { const l = b[0] << 8 | b[1]; this.h.geldi(dec.decode(b.subarray(2, 2 + l)), dec.decode(b.subarray(2 + l + (qos ? 2 : 0)))); } } };
    w.onclose = e => { iz(`${this.url.slice(6, 22)} kapandi ${e.code} ${e.reason}`); this.ok = false; clearInterval(this.p); this.h.durum(); setTimeout(() => this.ac(), this.bekle = Math.min(20000, this.bekle * 1.8)); }; w.onerror = () => { };
  }
  birak(konu, metin) { if (this.ok && this.w.readyState === 1) this.w.send(paket(0x31, [...str(KANAL + konu), ...enc.encode(metin)])); }
}
export const adTemiz = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const hash = s => { let a = 2166136261, b = 5381; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b, 33) ^ c.charCodeAt(0); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const gecerli = e => e && typeof e.n === 'string' && adTemiz(e.n) && Number.isInteger(e.p) && e.p >= 0 && e.p <= TOPLAM && Number.isFinite(e.s) && e.s >= 0 && e.s < 86400 && Number.isFinite(e.t) && e.t < Date.now() + 864e5;
export const iyi = (a, b) => b.p - a.p || a.s - b.s || a.t - b.t;

class Tablo {
  constructor() { this.m = new Map(Object.entries(DENEME ? {} : oku('gtp-tablo' + KANAL, {})).filter(([, e]) => gecerli(e))); this.dinle = new Set(); this.uid = oku('gtp-uid', null) || (() => { const u = hash(Math.random() + '' + Date.now()); yaz('gtp-uid', u); return u; })(); }
  get ad() { return oku('gtp-ad', ''); } set ad(v) { yaz('gtp-ad', v); }
  baglan() { if (this.c) return; this.c = YAYIN.map(u => new Mqtt(u, { acildi: c => { for (const [k, e] of this.m) if (e.b) c.birak(k, this.metin(e)); this.haber(); }, durum: () => this.haber(), geldi: (k, t) => { const id = k.slice(KANAL.length); if (!/^[a-z0-9]{4,24}$/.test(id) || t.length > 300) return; let e; try { e = JSON.parse(t); } catch { return; } this.ekle(id, e); } })); }
  yedek() { if (this.es || !YEDEK || !window.EventSource) return; const a = () => { const es = this.es = new EventSource(YEDEK + '/sse?since=all'); es.onopen = () => { iz('ntfy okuma acik'); this.esOk = true; this.haber(); }; es.onmessage = m => { iz('ntfy geldi ' + m.data.slice(0, 150)); try { const d = JSON.parse(m.data); if (d.event !== 'message') return; const e = JSON.parse(d.message); if (/^[a-z0-9]{4,24}$/.test(e.i)) this.ekle(e.i, e); } catch { } }; es.onerror = () => { iz('ntfy okuma hata ' + es.readyState); this.esOk = false; this.haber(); if (es.readyState === 2) setTimeout(a, 15000); }; }; a(); }
  get canli() { return !!this.esOk || !!this.c?.some(c => c.ok); }
  metin(e) { return JSON.stringify({ n: e.n, p: e.p, s: e.s, t: e.t }); }
  ekle(id, e, benim) { if (!gecerli(e)) return; const x = { n: adTemiz(e.n), p: e.p, s: Math.round(e.s), t: e.t }, o = this.m.get(id); if (benim || o?.b) x.b = 1; if (o && iyi(o, x) <= 0) { if (benim) o.b = 1; return this.haber(); } if (!o && this.m.size > 600) return; this.m.set(id, x); this.haber(); }
  gonder(n, p, s) { const id = hash(this.uid + n.toLocaleLowerCase('tr')); this.ben = id; this.ekle(id, { n, p, s, t: Date.now() }, true); const e = this.m.get(id); this.c?.forEach(c => c.birak(id, this.metin(e))); if (YEDEK) { const at = k => fetch(YEDEK, { method: 'POST', keepalive: true, body: JSON.stringify({ i: id, ...JSON.parse(this.metin(e)) }) }).then(r => { iz('ntfy yazma ' + r.status); if (!r.ok) throw 0; }).catch(e => { iz('ntfy yazma hata ' + (e.message || e)); return k; }).then(h => h && setTimeout(() => at(k - 1), 4000)); at(3); } return id; }
  haber() { clearTimeout(this.z); this.z = setTimeout(() => { yaz('gtp-tablo' + KANAL, Object.fromEntries(this.m)); this.dinle.forEach(f => f()); }, 120); }
  liste(bugun) { const g = new Date(); g.setHours(0, 0, 0, 0); return [...this.m].map(([id, e]) => ({ id, ...e })).filter(e => !bugun || e.t >= g.getTime()).sort(iyi); }
}
export const tablo = new Tablo();
export const sure = s => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');

export function tabloCiz(kok, { satir = 10 } = {}) {
  let bugun = true; kok.classList.add('skt'); kok.innerHTML = '<div class="sb"><h3>Skor tablosu</h3><span class="cn"></span><div class="sg"><button class="on">Bugün</button><button>Tümü</button></div></div><ol></ol>';
  const ol = kok.lastChild, [a, b] = kok.querySelectorAll('.sg button'); a.onclick = () => { bugun = true; ciz(); }; b.onclick = () => { bugun = false; ciz(); };
  const sat = (e, i) => { const l = document.createElement('li'); if (e.id === tablo.ben) l.className = 'ben'; const c = (t, k) => { const x = document.createElement(k || 'span'); x.textContent = t; l.append(x); return x; }; c(i + 1, 'b').className = i < 3 ? 'm' + i : ''; c(e.n); c(sure(e.s), 'i'); c(e.p, 'strong'); return l; };
  const ciz = () => { a.classList.toggle('on', bugun); b.classList.toggle('on', !bugun); const L = tablo.liste(bugun), cn = kok.querySelector('.cn'); cn.textContent = tablo.canli ? 'Canlı' : tablo.c ? 'Bağlanıyor' : ''; cn.classList.toggle('ok', tablo.canli); ol.replaceChildren(...L.slice(0, satir).map(sat)); const k = L.findIndex(e => e.id === tablo.ben); if (k >= satir) { const l = sat(L[k], k); l.classList.add('ayri'); ol.append(l); } if (!L.length) { const p = document.createElement('p'); p.textContent = 'Henüz skor yok. İlk sen ol.'; ol.append(p); } };
  tablo.dinle.add(ciz); tablo.baglan(); setTimeout(() => { if (!tablo.canli) tablo.yedek(); }, 4000); ciz(); return () => tablo.dinle.delete(ciz);
}
export function qrCiz(node, link) { const q = qrcode(0, 'M'); q.addData(link); q.make(); node.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
export function tahta(link) { // #skor: akıllı tahtada açık duracak ekran, 3D gerektirmez
  document.body.classList.add('tahta'); const d = document.createElement('section'); d.id = 'tahta'; d.innerHTML = '<div class="sol"><h1>Grand Therapy <b>Auto VI</b></h1><div class="q"></div><p>Okut, adını yaz, oyna</p></div><div class="sag"></div>'; document.body.append(d); qrCiz(d.querySelector('.q'), link); tabloCiz(d.querySelector('.sag'), { satir: 10 }); tablo.yedek(); window.ok = 1;
  if (location.search.includes('deneme=yaz')) { const z = setInterval(() => { if (tablo.canli) { clearInterval(z); setTimeout(() => tablo.gonder('Deneme', 120, 300), 1500); } }, 300); } // yalnız deneme kanalı
}
