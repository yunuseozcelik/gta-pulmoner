import { boot } from './game.js';
boot().catch(e => { console.error(e); const p = document.getElementById('pl'); p.textContent = 'Bu cihazda 3D açılamadı'; document.querySelector('.fine').textContent = 'Tarayıcı WebGL 2 desteklemiyor ya da grafik belleği dolu. Sekmeyi yenileyip tekrar deneyin.'; });
