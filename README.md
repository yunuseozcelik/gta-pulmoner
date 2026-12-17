# Grand Therapy Auto VI: The Rehab Heist

FTR 371 Science Slam için hazırlanan, tarayıcıda çalışan 3D pulmoner rehabilitasyon oyunu.

- **Oyna:** https://yunuseozcelik.github.io/gta-pulmoner/
- **Tahta ekranı (QR ve canlı skor tablosu):** https://yunuseozcelik.github.io/gta-pulmoner/#skor

Oyuncu fizyoterapisttir. Örnek vaka Mehmet Bey için aerobik, kuvvet ve inspiratuar kas eğitimi reçetesini yazar, sonra uygular. Oyun Ankara'da, Ziya Gökalp Caddesi ve Kurtuluş Parkı'ndan esinlenen bir sahnede geçer; birebir harita değildir. Vaka kurgudur; oyun tıbbi tavsiye değildir.

## Puanlama

Doğru cevap 10, beceri görevi (yürüyüş, nefes ritmi, kuvvet seti) en çok 20 puan. Toplam 200. Eşitlikte süresi kısa olan öndedir.

## Skor tablosu

Sunucu yok. Ad, puan ve süre, herkese açık ücretsiz noktalara (mqtt.eclipseprojects.io, broker.emqx.io, broker.hivemq.com, ntfy.sh) yazılır. Garantili bir kayıt değildir; gerçek ad yerine takma ad kullanılabilir.

## Dosyalar

- Yayınlanan oyun: depo kökü (GitHub Pages, `main`, `/ (root)`)
- Kaynak kod: `kaynak/` (three.js, Vite). `npm install`, `npx vite build`
- Klinik içerik ve kaynaklar: `kaynak/src/klinik.js`
