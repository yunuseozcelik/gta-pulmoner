// Klinik içerik tek yerde. Vaka kurgudur; sayılar aşağıdaki kaynaklara dayanır.
export const VAKA = [
  ['Tanı', 'Stabil KOAH, FEV₁ %52 (GOLD 2)'], ['Dispne', 'mMRC 2, CAT 18'], ['6DYT', '360 m, SpO₂ %96 → %91'],
  ['KPET', 'İstirahat KH 80, tepe KH 140'], ['PImax', '50 cmH₂O'], ['1 TM', 'Dambılla dirsek fleksiyonu 10 kg'],
];
export const AEROBIK = { ad: 'Aerobik reçete', g: 0, rows: [
  { l: 'Sıklık', o: ['Haftada 3-5 gün', 'Haftada 1 gün', 'Günde 3 kez'], w: 'Haftada 3-5 gün; en az 2 seansın gözetimli olması önerilir.' },
  { l: 'Süre', o: ['20-60 dk', '5-10 dk', '90-120 dk'], w: 'Seans başına 20-60 dk. Tolere edemezse kısa bloklara bölünür.' },
  { l: 'Dispne hedefi', o: ['Borg 4-6', 'Borg 1-2', 'Borg 8-9'], w: 'Modifiye Borg 4-6, yaklaşık tepe iş yükünün %60\'ı ve üzeri.' },
  { l: 'Program', o: ['En az 8 hafta', '2 hafta', '4 hafta'], w: 'En az 8 hafta; kazanım için devamlılık gerekir.' }] };
export const KUVVET = { ad: 'Kuvvet reçetesi', g: 2, rows: [
  { l: 'Yük', o: ['6-7 kg', '3 kg', '9-10 kg'], w: '1 TM 10 kg, %60-70\'i 6-7 kg.' },
  { l: 'Set ve tekrar', o: ['2-3 set, 8-12 tekrar', '1 set, 3 tekrar', '5 set, 30 tekrar'], w: '2-3 set, 8-12 tekrar. 20-30 tekrar daha çok kas enduransını çalıştırır.' },
  { l: 'Set arası', o: ['2-3 dk', '10 sn', 'Dinlenme yok'], w: 'Bu yükte setler arası 2-3 dk dinlenme.' },
  { l: 'Sıklık', o: ['Haftada 2-3 gün', 'Her gün', 'Ayda 2 gün'], w: 'Haftada 2-3 gün, ardışık olmayan günlerde.' }] };
export const IKE = { ad: 'İnspiratuar kas eğitimi', g: 1, rows: [
  { l: 'Neden gerekli?', o: ['PImax 60\'ın altında', 'Her KOAH\'ta rutin', 'FEV₁ düşük'], w: 'PImax 50 cmH₂O: inspiratuar kas zayıf. Her hastaya rutin verilmez.' },
  { l: 'Başlangıç yükü', o: ['15 cmH₂O', '5 cmH₂O', '45 cmH₂O'], w: 'PImax\'ın en az %30\'u: 50 × 0,30 = 15 cmH₂O.' },
  { l: 'Süre', o: ['Günde 20-30 dk', 'Günde 2 dk', 'Günde 90 dk'], w: 'Günde 20-30 dk, haftada 5-7 gün; 2-3 seansa bölünebilir.' }] };
// ilk seçenek doğru; ekranda karıştırılır
export const SORU = {
  kh: { ad: 'Hedef kalp hızı', g: 0, b: 'Hedef kalp hızı kaç?', q: 'Karvonen yöntemiyle, kalp hızı rezervinin %60-80\'inde çalışacak.', o: ['116-128 atım/dk', '84-112 atım/dk', '97-130 atım/dk', '132-144 atım/dk'], w: 'Rezerv 140 − 80 = 60. 60 × 0,6 + 80 = 116; 60 × 0,8 + 80 = 128. KOAH\'ta solunum sınırlaması ve ilaçlar kalp hızını yanıltabilir: <b>Borg ile birlikte</b> izle.' },
  yol: { ad: 'Yürüyüş mesafesi', g: 0, b: '20 dakikada kaç metre?', q: 'Evde 6DYT\'deki ortalama hızının %80\'iyle yürüyecek.', o: ['960 m', '1200 m', '720 m', '288 m'], w: '360 m ÷ 6 dk = 60 m/dk. %80\'i 48 m/dk. 48 × 20 = 960 m.' },
  nefes: { ad: 'Solunum tekniği', g: 1, b: 'Doğrarken nefesi daraldı', q: 'İlk hangi solunum tekniğini öğretirsin?', o: ['Büzük dudak: burundan 2 sn al, 4 sn ver', 'Hızlı ve derin üst göğüs solunumu', 'Nefesini tutup işi bitirme', 'Her KOAH\'lıya zorlu diyafragmatik solunum'], w: 'Ekspirasyon uzar, solunum hızı düşer, hava hapsi azalır. Diyafragmatik solunumun KOAH\'ta rutin kullanımı kanıtla desteklenmiyor.' },
  iler: { ad: 'Yük artırma', g: 2, b: 'Ne zaman, nasıl ilerletirsin?', q: 'Mehmet Bey iki seans üst üste hedeften 2 tekrar fazla yapabildi.', o: ['Yükü küçük adımla artır', 'Aynı yükle 30 tekrara çık', 'Set arası dinlenmeyi kaldır', '8 hafta hiçbir şeyi değiştirme'], w: 'Art arda 2 seansta hedefi 1-2 tekrar aşıyorsa yük artırılır; adım yaklaşık %2-10.' },
  sonuc: { ad: 'Klinik anlamlılık', g: 3, b: '8 hafta sonra kontrol', q: 'Hangisi klinik olarak anlamlı iyileşmeyi gösterir?', o: ['6DYT 360 → 398 m, CAT 18 → 15', '6DYT 360 → 372 m, CAT 18 → 17', 'FEV₁ %52 → %53, 6DYT aynı', 'İstirahat SpO₂ %96 → %97'], w: 'Eşikler: 6DYT\'de yaklaşık 30 m, CAT\'te 2 puan. Rehabilitasyon asıl kapasiteyi, dispneyi ve yaşam kalitesini iyileştirir; FEV₁\'i değil.' },
};
export const BELIRTI = [ // 0 yeşil, 1 sarı, 2 kırmızı
  ['12. dakika: KH 120, Borg 5, SpO₂ %93. Kısa cümle kurabiliyor.', 0, 'Üç değer de hedefte. Reçeteye uygun sürdür.'],
  ['SpO₂ %86\'ya indi, Borg 7. Göğüs ağrısı yok.', 1, 'Durakla, otur, büzük dudakla toparlan. Hedef SpO₂ %88\'in üstü; tekrarlarsa ekibe bildir.'],
  ['Göğsünde baskı var, soğuk terliyor, ağrı sol koluna yayılıyor.', 2, 'Egzersizi bırak, 112\'yi ara.'],
  ['2 gündür nefes darlığı arttı, balgam çoğaldı ve koyulaştı.', 1, 'Alevlenme olabilir. Bugün egzersizi ertele, sağlık ekibini ara.'],
  ['Dudakları morardı, dinlenirken bile cümle kuramıyor, kafası karışık.', 2, 'Acil durum: bırak, 112\'yi ara.'],
];
export const KAYNAK = 'ATS/ERS Pulmoner Rehabilitasyon Bildirisi 2013; ERS/ATS Alan Yürüme Testleri 2014; İnal İnce D, Hacettepe Üniversitesi PR ders sunumu; Güncel Göğüs Hastalıkları Serisi 2019;7(1); Kon ve ark. 2014 (CAT).';
// Puanlama: doğru cevap 10, beceri görevi (yürüyüş, mutfak, nefes ritmi, kuvvet seti) 0, 10 ya da 20. Toplam 300.
export const GOREV = [['Aerobik', 80], ['Solunum', 80], ['Kuvvet', 80], ['Klinik izlem', 60]];
