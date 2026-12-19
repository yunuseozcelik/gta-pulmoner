import { boot, LINK } from './game.js';
import { tabloCiz, tahta } from './skor.js';
if (location.hash === '#skor') tahta(LINK);
else boot().then(() => window.tani?.('ok')).catch(e => { console.error(e); window.tani?.('hata', String(e?.stack || e).slice(0, 800)); const $ = i => document.getElementById(i); $('pl').textContent = 'Bu cihazda 3D açılamadı'; document.querySelector('#title .fine').textContent = matchMedia('(pointer:coarse)').matches ? `Hata: ${e?.message || e}. Linki Safari ya da Chrome'da açmayı dene.` : 'Telefonundan QR kodu okutup oynayabilirsin. Bu ekranda skor tablosu çalışır.'; $('load').classList.add('done'); $('adw').hidden = true; });
addEventListener('hashchange', () => location.reload());
