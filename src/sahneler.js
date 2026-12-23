// Kaydırma sahneleri. Her sahnede oyuncuların anahtar duruşları ve metinler var.
// k: [p, {o: odak mm, e: ekran yeri (-1..1), b: ekran yüksekliğine sığan mm, r: [eğim, dönüş, yatış] derece, sok, ...}]
// Dik ekranda m: {...} duruşun üstüne yazılır. n: [baş, son, yer, başlık, metin]
export const SAHNE = [
  {
    id: 'giris', calgi: 'keman', vh: 560, baslik: 'Can Direği', en: 74,
    oyuncu: [{ id: 'keman', k: [
      [0, { o: [0, 285, 20], e: [.20, -.03], b: 690, r: [6, -30, -27], sok: 0, m: { e: [.05, .14], b: 880, r: [6, -28, -24] } }],
      [.13, { o: [0, 285, 20], e: [.20, 0], b: 700, r: [4, -46, -16], sok: 0, m: { e: [0, .16], b: 900 } }],
      [.36, { o: [-10, 270, 30], e: [.18, 0], b: 1090, r: [12, -62, -4], sok: 1, m: { e: [0, .22], b: 1500 } }],
      [.46, { o: [-10, 270, 30], e: [.18, 0], b: 1060, r: [12, -70, -2], sok: 1, m: { e: [0, .22], b: 1450 } }],
      [.60, { o: [20.5, 154, 20], e: [.22, 0], b: 150, r: [8, -78, 0], sok: 1, m: { e: [0, .26], b: 210 } }],
      [.72, { o: [20.5, 154, 20], e: [.22, 0], b: 165, r: [8, -100, 0], sok: 1, m: { e: [0, .26], b: 220 } }],
      [.86, { o: [0, 175, 20], e: [.24, 0], b: 400, r: [6, -40, -6], sok: 0, m: { e: [0, .24], b: 520 } }],
      [1, { o: [0, 285, 20], e: [.26, 0], b: 720, r: [2, -22, -4], sok: 0, m: { e: [0, .22], b: 900 } }]] }],
    n: [
      [-1, .10, 'giris', '', 'Bir çalgıyı sevmenin en kısa yolu içini görmektir. Sekiz batı çalgısı, gerçek ölçüleriyle, son vidasına kadar.'],
      [.215, .44, 'sol', 'Bir keman yaklaşık yetmiş parçadır', 'Neredeyse hepsi ahşap. Kaydırdıkça dağılıyor, geri çıkarsan toplanıyor.'],
      [.52, .72, 'sol', 'Bu çubuğun adı can direği', 'İki kapağın arasında durur. Yapıştırılmamıştır, çivisi yoktur. Onu yalnız tellerin baskısı ayakta tutar.'],
      [.78, .97, 'sol', 'Dışarıdan görünmez', 'Düşerse kemanın sesi söner. Bu yüzden bizde adı can, Fransızcada ruh.'],
    ],
    hal: p => p > .5 && p < .78 ? { id: 'can-diregi', op: p < .55 ? .5 : .1, pr: .5 } : p >= .78 && p < .95 ? { id: 'can-diregi', op: .16, pr: 1 } : null,
  },
  {
    id: 'keman', calgi: 'keman', vh: 300, baslik: 'Keman', en: 62,
    oyuncu: [{ id: 'keman', yay: 1, k: [
      [0, { o: [0, 285, 20], e: [.26, -.02], b: 740, r: [2, -24, -6], sok: 0, m: { e: [-.04, .3], b: 1080 } }],
      [.34, { o: [0, 285, 20], e: [.26, -.02], b: 740, r: [2, 18, -3], sok: 0, m: { e: [-.04, .3], b: 1080 } }],
      [.62, { o: [0, 190, 70], e: [.47, -.02], b: 255, r: [-34, 24, -14], sok: 0, m: { e: [0, .30], b: 270 } }],
      [1, { o: [0, 190, 70], e: [.48, -.02], b: 255, r: [-38, 40, -18], sok: 0, m: { e: [0, .30], b: 290 } }]] }],
    n: [[-.4, .4, 'ozet'], [.52, 1.4, 'sol', 'Yay teli çekmez, yakalar', 'Reçineli kıl teli tutar, tel kurtulur, kıl yeniden tutar. En ince telde bu saniyede 659 kez olur.']],
    yay: p => p > .3 ? 2 : -1,
  },
  {
    id: 'viyola', calgi: 'viyola', vh: 260, baslik: 'Viyola', en: 108, inis: 1,
    oyuncu: [{ id: 'viyola', k: [
      [0, { o: [0, 325, 20], e: [.26, 0], b: 860, r: [3, 30, 8], sok: 0, m: { e: [0, .3], b: 1200 } }],
      [.38, { o: [0, 325, 20], e: [.26, 0], b: 860, r: [2, -14, 3], sok: 0, m: { e: [0, .3], b: 1200 } }],
      [.7, { o: [0, 325, 20], e: [.12, 0], b: 860, r: [0, 0, 0], sok: 0, m: { e: [-.36, .24], b: 1200 } }],
      [1, { o: [0, 325, 20], e: [.12, 0], b: 860, r: [0, 8, 0], sok: 0, m: { e: [-.36, .24], b: 1200 } }]] },
    { id: 'keman', bas: .42, k: [
      [.4, { o: [0, 278, 20], e: [1.5, -.055], b: 860, r: [0, -60, 0], sok: 0, m: { e: [1.6, .20], b: 1200 } }],
      [.7, { o: [0, 278, 20], e: [.56, -.055], b: 860, r: [0, 0, 0], sok: 0, m: { e: [.42, .20], b: 1200 } }],
      [1, { o: [0, 278, 20], e: [.56, -.055], b: 860, r: [0, 8, 0], sok: 0, m: { e: [.42, .20], b: 1200 } }]] }],
    n: [[-.4, .46, 'ozet'], [.6, 1.4, 'sol', 'Yan yana bakınca', 'Sağdaki keman. Viyola dokuz santim daha uzun, gövdesi de biraz daha derin. Sesinin kalınlığıyla orantılı büyüse gövdesi yarım metreyi geçerdi, omuzda tutulamazdı.']],
  },
  {
    id: 'cello', calgi: 'cello', vh: 280, baslik: 'Çello', en: 140, inis: 1,
    oyuncu: [{ id: 'cello', yay: 1, k: [
      [0, { o: [0, 480, 60], e: [.28, -.02], b: 1760, r: [4, -36, 7], sok: 0, m: { e: [0, .3], b: 2550 } }],
      [.35, { o: [0, 480, 60], e: [.28, -.02], b: 1760, r: [4, -14, 9], sok: 0, m: { e: [0, .3], b: 2550 } }],
      [.62, { o: [0, 410, 130], e: [.24, 0], b: 620, r: [-16, 34, 12], sok: 0, m: { e: [0, .28], b: 860 } }],
      [1, { o: [0, 410, 130], e: [.24, 0], b: 660, r: [-12, 58, 12], sok: 0, m: { e: [0, .28], b: 900 } }]] }],
    n: [[-.4, .42, 'ozet'], [.54, 1.4, 'sol', 'Neden bu kadar tanıdık', 'La teli saniyede 220 kez titrer. Kadın konuşma sesi de bu civarda, erkek sesi biraz altında dolaşır. Kulağın çelloyu bu yüzden yabancılamaz.']],
    yay: p => p > .28 ? 3 : -1,
  },
  {
    id: 'kontrbas', calgi: 'kontrbas', vh: 300, baslik: 'Kontrbas', en: 148,
    oyuncu: [{ id: 'kontrbas', k: [
      [0, { o: [0, 1690, 120], e: [.28, .02], b: 560, r: [6, 38, 4], sok: 0, m: { e: [0, .28], b: 800 } }],
      [.3, { o: [0, 1500, 120], e: [.28, .04], b: 700, r: [2, 24, 3], sok: 0, m: { e: [0, .28], b: 900 } }],
      [.62, { o: [0, 800, 100], e: [.28, 0], b: 2560, r: [2, -22, 3], sok: 0, m: { e: [0, .24], b: 3100 } }],
      [.72, { o: [0, 800, 100], e: [.28, 0], b: 2560, r: [2, -16, 3], sok: 0, m: { e: [0, .24], b: 3100 } }],
      [1, { o: [-25, 960, 330], e: [.22, 0], b: 420, r: [-6, -34, 5], sok: 0, m: { e: [0, .28], b: 560 } }]] }],
    n: [[-.4, .3, 'ozet'], [.44, .76, 'sol', 'Bir seksen iki', 'Çoğu müzisyenden uzun. Omuzları eğimlidir ki el tiz seslere uzanabilsin.'], [.84, 1.4, 'sol', 'Titreşimi gözünle gör', 'En kalın tel saniyede yalnız 41 kez salınır. İnsan kulağı yirminin altını duyamaz, yani sınıra çok yakınız.']],
    tel: p => p > .8 ? 0 : -1,
  },
  {
    id: 'gitar', calgi: 'gitar', vh: 340, baslik: 'Gitar', en: 108, inis: 2,
    oyuncu: [{ id: 'gitar', k: [
      [0, { o: [0, 480, 50], e: [.28, 0], b: 1250, r: [4, -34, -16], sok: 0, m: { e: [0, .32], b: 1800 } }],
      [.28, { o: [0, 480, 50], e: [.28, 0], b: 1250, r: [3, 20, -8], sok: 0, m: { e: [0, .32], b: 1800 } }],
      [.5, { o: [0, 337, 95], e: [.44, 0], b: 300, r: [-10, 14, 0], sok: 0, m: { e: [0, .34], b: 340 } }],
      [.74, { o: [0, 235, 60], e: [.34, 0], b: 620, r: [8, 156, 0], sok: 0, m: { e: [0, .32], b: 900 } }],
      [1, { o: [0, 235, 60], e: [.34, 0], b: 620, r: [8, 200, 0], sok: 0, m: { e: [0, .32], b: 900 } }]] }],
    n: [[-.4, .34, 'ozet'], [.42, .62, 'sol', 'Çiçek değil, mozaik', 'Rozet, birer milimetrelik ahşap karelerden dizilir. Her ustanın deseni kendi imzasıdır.'], [.72, 1.4, 'sol', 'Göğsün altındaki yelpaze', 'Sırtını şeffaflaştırdık. İnce göğsü bu çıtalar tutar. Yerlerini değiştiren usta, gitarın sesini değiştirir.']],
    hal: p => p > .6 ? { goster: ['on-kapak', 'balkon', 'yanlik', 'astar', 'takoz', 'rozet', 'kafa', 'sap', 'burgu'], op: .05, yari: { 'on-kapak': .42, sap: .5, kafa: .5, burgu: .5 }, parlat: ['balkon'], pr: .55 } : null,
  },
  {
    id: 'piyano', calgi: 'piyano', vh: 460, baslik: 'Piyano', en: 124, inis: 1,
    oyuncu: [{ id: 'piyano', son: .7, k: [
      [0, { o: [0, 760, -500], e: [.3, .03], b: 3000, r: [12, -38, 0], sok: 0, kapak: 0, m: { e: [0, .3], b: 4600 } }],
      [.24, { o: [0, 800, -500], e: [.3, -.02], b: 3150, r: [14, -26, 0], sok: 0, kapak: 1, m: { e: [0, .26], b: 4800 } }],
      [.44, { o: [0, 950, -700], e: [.4, .02], b: 2350, r: [62, -24, 0], sok: 0, kapak: 1, m: { e: [0, .34], b: 4000 } }],
      [.58, { o: [40, 950, -640], e: [.48, .04], b: 1800, r: [62, -12, 0], sok: 0, kapak: 1, m: { e: [0, .34], b: 3000 } }],
      [.7, { o: [40, 950, -640], e: [.48, 2.6], b: 1800, r: [62, -8, 0], sok: 0, kapak: 1 }]] },
    { id: 'mekanizma', bas: .56, k: [
      [.56, { o: [0, 99, -41], e: [.14, -2.4], b: 560, r: [6, 62, 0], m: { e: [0, -2], b: 1450 } }],
      [.7, { o: [0, 99, -41], e: [.14, .2], b: 520, r: [6, 74, 0], bas: 0, m: { e: [0, .3], b: 1450 } }],
      [.96, { o: [0, 99, -41], e: [.14, .2], b: 520, r: [6, 84, 0], bas: 1, m: { e: [0, .3], b: 1450 } }],
      [1, { o: [0, 99, -41], e: [.14, .2], b: 520, r: [6, 84, 0], bas: 1, m: { e: [0, .3], b: 1450 } }]] }],
    n: [[-.4, .28, 'ozet'], [.36, .58, 'sol', 'Kapağın altında yirmi ton', 'Tellerin toplam çekişi bu kadar. Onu altın renkli tek parça dökme demir taşır.'], [.68, 1.4, 'sol', 'Tek tuşun içi', 'Yavaş yavaş kaydır. Tuş iner, itici çekici fırlatır ve tam değmeden önce bırakır. Bırakmasaydı çekiç tele yapışır, ses boğulurdu.']],
    hal: p => p > .33 && p < .7 ? { gizle: ['kapak', 'kapak-destegi', 'nota-sehpasi'] } : null,
  },
  {
    id: 'flut', calgi: 'flut', vh: 280, baslik: 'Flüt', en: 56,
    oyuncu: [{ id: 'flut', k: [
      [0, { o: [0, 0, 0], e: [.12, .1], b: 560, r: [18, -26, 24], sok: 0, m: { e: [0, .24], b: 1050, r: [18, -20, 62] } }],
      [.32, { o: [0, 0, 0], e: [.14, .06], b: 560, r: [28, 14, 18], sok: 0, m: { e: [0, .24], b: 1050, r: [18, 14, 58] } }],
      [.56, { o: [-225, 0, 8], e: [.24, .12], b: 110, r: [22, -24, 8], sok: 0, m: { o: [-252, 0, 8], e: [0, .32], b: 170 } }],
      [.72, { o: [-225, 0, 8], e: [.24, .12], b: 116, r: [22, -14, 8], sok: 0, m: { o: [-252, 0, 8], e: [0, .32], b: 176 } }],
      [.92, { o: [170, 0, 8], e: [.3, .3], b: 170, r: [26, 14, 1], sok: 0, m: { e: [0, .32], b: 250 } }],
      [1, { o: [190, 0, 8], e: [.3, .3], b: 170, r: [26, 20, 1], sok: 0, m: { e: [0, .32], b: 250 } }]] }],
    n: [[-.4, .38, 'ozet'], [.48, .74, 'sol', 'Kamışı yok, dili yok', 'Hava deliğin kenarına çarpar, bir içeri bir dışarı kaçar. Bir şişenin ağzına üflemek gibi.'], [.84, 1.4, 'sol', 'Parmağın uzatması', 'Delikler elin yetişemeyeceği yerlerde açılır. Perdeler parmağı oraya taşır.']],
  },
  {
    id: 'trompet', calgi: 'trompet', vh: 340, baslik: 'Trompet', en: 82, inis: 1,
    oyuncu: [{ id: 'trompet', k: [
      [0, { o: [20, 0, 0], e: [.3, .04], b: 480, r: [10, -34, 8], sok: 0, m: { e: [0, .32], b: 1240, r: [10, -30, 8] } }],
      [.3, { o: [20, 0, 0], e: [.3, .04], b: 480, r: [8, 26, 4], sok: 0, m: { e: [0, .32], b: 1240 } }],
      [.42, { o: [10, 0, 0], e: [.31, .06], b: 490, r: [8, 12, 0], sok: 0, m: { e: [0, .32], b: 1240 } }],
      [.84, { o: [10, 0, 0], e: [.31, .06], b: 490, r: [12, -14, 0], sok: 0, m: { e: [0, .32], b: 1240 } }],
      [1, { o: [10, 0, 0], e: [.31, .06], b: 490, r: [12, -30, 4], sok: 0, m: { e: [0, .32], b: 1240 } }]] }],
    n: [[-.4, .36, 'ozet'], [.42, 1.4, 'sol', '<span id="metre">0,00</span> m', 'Hava bu kadar yol gider. Trompeti düzleştirsen boyu neredeyse bir buçuk metre olurdu. Pistonlar bu yolu uzatır, yol uzadıkça ses kalınlaşır.']],
    yol: p => p > .4 ? Math.min(1, (p - .42) / .4) : 0,
  },
]
