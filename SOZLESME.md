# Can Direği: çalgı modeli sözleşmesi

Vite + three.js (0.188). Her çalgı koddan üretilir, dış model ya da doku dosyası yok. Örnek ve kalite ölçüsü: `src/calgi/yayli.js` (keman).

- **Birim ve eksen:** milimetre, gerçek çalgının gerçek ölçüsü. x sağ-sol, y çalgının boyu (yukarı), z ön yüz (izleyiciye bakan). Kök grup sahnede .01 ile küçültülür.
- **Sınıf:** `src/calgi/<ad>.js` içinde `export class X extends Calgi` (bkz. `parca.js`). `constructor(id)`, `cal(nota)`, `guncelle(t, dt)`; gerekirse `sok(t)` genişletilir.
- **Parça:** her anatomik parça `this.ekle(id, mesh(ler), { sok, sira, ic, kabuk, uc })`. `sok`: sökülünce gideceği fark (mm), parçalar birbirinden net ayrılmalı, komşu parçalar üst üste binmemeli. `sira` 0..1: ayrılma sırası (dıştaki önce). `kabuk: true`: röntgende saydamlaşan dış gövde. `ic: true`: içeride kalan parça. `uc`: etiket çizgisinin değeceği görünür nokta (parça uzayı, mm).
- **Nota:** `cal({ midi, sure, tel? })` sesi değil yalnız hareketi başlatır (sesi uygulama çalar): tel titrer, tuş iner, piston basılır. `guncelle` her karede çağrılır, iş bitince eski hale döner. Tıklanabilir mesh'e `userData.nota = midi` yazılırsa ziyaretçi ona tıklayınca o nota çalar.
- **Malzeme:** `malzeme.js` içindeki `M.*` ve `ahsap()`; yeni malzeme gerekiyorsa kendi dosyanda tanımla. `kit.js`, `malzeme.js`, `parca.js`, `yayli.js` ortak dosyalardır, DEĞİŞTİRME; ek yardımcıyı kendi dosyana yaz.
- **Bütçe:** çalgı başına en çok ~300 bin üçgen, kurulum süresi en çok ~1,5 sn, çizim çağrısı en çok ~120 (tekrar eden parçalar `InstancedMesh` ya da `birlestir`).
- **Bakma aracı:** `python _lab/cek.py _lab/<onek> "m=<dosya>&k=<Sinif>&c=<id>&az=30&el=10" "..."` (sunucu 5190'da açık). Sorgu: `az`, `el` açı; `h=x,y,z` hedef mm; `d` uzaklık mm; `sok=0..1`; `gizle=a,b`; `yalniz=a,b`; `bg=%23a3131f`; `cal=<tel>`. Birden çok görüntü tek resimde birleşir (`_lab/<onek>.png`), resmi Read ile aç ve bak.
