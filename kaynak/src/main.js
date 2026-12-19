import { boot, LINK } from './game.js';
import { tabloCiz, tahta } from './skor.js';
if (location.hash === '#skor') tahta(LINK);
else boot().catch(e => { console.error(e); const $ = i => document.getElementById(i); $('pl').textContent = 'Bu cihazda 3D açılamadı'; document.querySelector('#title .fine').textContent = matchMedia('(pointer:coarse)').matches ? `Hata: ${e?.message || e}. Linki Safari ya da Chrome'da açmayı dene.` : 'Telefonundan QR kodu okutup oynayabilirsin. Bu ekranda skor tablosu çalışır.'; $('load').classList.add('done'); $('adw').hidden = true; });
addEventListener('hashchange', () => location.reload());
