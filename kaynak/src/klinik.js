// Klinik içerik tek yerde. Vaka kurgudur; sayılar aşağıdaki kaynaklara dayanır.
export const VAKA = [
  ['Tanı', 'Stabil KOAH, FEV₁ %52 (GOLD 2)'], ['Dispne', 'mMRC 2, CAT 18'], ['6DYT', '360 m, SpO₂ %96 → %91'],
  ['KPET', 'İstirahat KH 80, tepe KH 140'], ['MIP', '50 cmH₂O (maksimal inspiratuar basınç)'], ['1 TM', 'Dambılla dirsek fleksiyonu 10 kg'],
];
export const AEROBIK = { ad: 'Aerobik program', g: 0, rows: [
  { l: 'Sıklık', o: ['Haftada 3-5 gün', 'Haftada 1 gün', 'Günde 3 kez'], w: 'Haftada 3-5 gün, en az 8 hafta. En az 2 seansın gözetimli olması önerilir.' },
  { l: 'Süre', o: ['20-60 dk', '5-10 dk', '90-120 dk'], w: 'Seans başına 20-60 dk. Tolere edemezse kısa bloklara bölünür.' },
  { l: 'Dispne hedefi', o: ['Borg 4-6', 'Borg 1-2', 'Borg 8-9'], w: 'Modifiye Borg 4-6, yaklaşık tepe iş yükünün %60\'ı ve üzeri.' }] };
export const KUVVET = { ad: 'Kuvvet programı', g: 2, rows: [
  { l: 'Yük', o: ['6-7 kg', '3 kg', '9-10 kg'], w: '1 TM 10 kg, %60-70\'i 6-7 kg.' },
  { l: 'Set ve tekrar', o: ['2-3 set, 8-12 tekrar', '1 set, 3 tekrar', '5 set, 30 tekrar'], w: '2-3 set, 8-12 tekrar; setler arası 2-3 dk dinlenme. 20-30 tekrar daha çok kas enduransını çalıştırır.' },
  { l: 'Sıklık', o: ['Haftada 2-3 gün', 'Her gün', 'Ayda 2 gün'], w: 'Haftada 2-3 gün, ardışık olmayan günlerde.' }] };
export const IKE = { ad: 'İnspiratuar kas eğitimi', g: 1, rows: [
  { l: 'Başlangıç yükü', o: ['15 cmH₂O', '5 cmH₂O', '45 cmH₂O'], w: 'MIP 60 cmH₂O\'nun altında, yani inspiratuar kas zayıf. Yük MIP\'in en az %30\'u: 50 × 0,30 = 15 cmH₂O. Günde 20-30 dk, haftada 5-7 gün.' }
] };
// ilk seçenek doğru; ekranda karıştırılır
export const SORU = {
  enerji: { ad: 'Enerji koruma', g: 1, b: 'Doğrarken nefesi daraldı', q: 'Hangi enerji koruma tekniğini kullansın?', o: ['Oturarak öne eğilme, kollar masada destekli', 'Ayakta durup kolları başın üstüne kaldırma', 'Sırtüstü düz yatma', 'Hızlanıp işi bir an önce bitirme'], w: 'Öne eğilip kolları desteklemek diyaframın çalışmasını kolaylaştırır, omuz kuşağı kasları solunuma yardım eder; oturmak enerji harcamasını azaltır. Kollar havada çalışmak ve acele etmek dispneyi artırır.' },
  kh: { ad: 'Hedef kalp hızı', g: 0, b: 'Hedef kalp hızı kaç?', q: 'Karvonen yöntemiyle, kalp hızı rezervinin %60-80\'inde çalışacak.', o: ['116-128 atım/dk', '84-112 atım/dk', '97-130 atım/dk', '132-144 atım/dk'], w: 'Rezerv 140 − 80 = 60. 60 × 0,6 + 80 = 116; 60 × 0,8 + 80 = 128. KOAH\'ta solunum sınırlaması ve ilaçlar kalp hızını yanıltabilir: <b>Borg ile birlikte</b> izle.' },
  nefes: { ad: 'Solunum tekniği', g: 1, b: 'Doğrarken nefesi daraldı', q: 'İlk hangi solunum tekniğini öğretirsin?', o: ['Pursed lip solunumu: burundan 2 sn al, 4 sn ver', 'Hızlı ve derin üst göğüs solunumu', 'Nefesini tutup işi bitirme', 'Her KOAH\'lıya zorlu diyafragmatik solunum'], w: 'Ekspirasyon uzar, solunum hızı düşer, hava hapsi azalır. Diyafragmatik solunumun KOAH\'ta rutin kullanımı kanıtla desteklenmiyor.' },
};
export const BELIRTI = [ // 0 yeşil, 1 sarı, 2 kırmızı
  ['12. dakika: KH 120, Borg 5, SpO₂ %93. Kısa cümle kurabiliyor.', 0, 'Üç değer de hedefte. Programa uygun sürdür.'],
  ['SpO₂ %86\'ya indi, Borg 7. Göğüs ağrısı yok.', 1, 'Durakla, otur, pursed lip ile toparlan. Hedef SpO₂ %88\'in üstü; tekrarlarsa ekibe bildir.'],
  ['Göğsünde baskı var, soğuk terliyor, ağrı sol koluna yayılıyor.', 2, 'Egzersizi bırak, 112\'yi ara.'],
  ['2 gündür nefes darlığı arttı, balgam çoğaldı ve koyulaştı.', 1, 'Alevlenme olabilir. Bugün egzersizi ertele, sağlık ekibini ara.'],
  ['Dudakları morardı, dinlenirken bile cümle kuramıyor, kafası karışık.', 2, 'Acil durum: bırak, 112\'yi ara.'],
];
export const KAYNAK = 'ATS/ERS Pulmoner Rehabilitasyon Bildirisi 2013; İnal İnce D, Hacettepe Üniversitesi PR ders sunumu; Güncel Göğüs Hastalıkları Serisi 2019;7(1).';
// Puanlama: doğru cevap 10, beceri görevi (yürüyüş, kemerle torakal ekspansiyon, kuvvet seti) 0, 10 ya da 20. Toplam 200.
export const GOREV = [['Aerobik', 60], ['Solunum', 50], ['Kuvvet', 60], ['Klinik izlem', 30]];
