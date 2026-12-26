# Can Direği

[![Can Direği](kapak.png)](https://corvomezzo.github.io/can-diregi/)

**Canlı:** https://corvomezzo.github.io/can-diregi/

Sekiz batı çalgısını (keman, viyola, çello, kontrbas, gitar, piyano, flüt, trompet) kaydırdıkça anlatan ve parça parça söküp inceleten 3D site.

- Çalıştır: `npm i`, `npm run dev` (5190). Derle: `npm run build`, çıktı `dist/` (tamamen statik).
- `src/sahneler.js` kaydırma sahneleri ve metinleri, `src/veri.js` parça metinleri, renkler, ezgiler.
- `src/calgi/*` modeller. Doku ya da model dosyası yok, hepsi kodla üretilir (ölçüler mm). Model kuralı `SOZLESME.md`.
- `src/motor.js` 3D sahne, `src/akis.js` kaydırma, `src/atolye.js` anatomi ekranı, `src/ses.js` ses.
- Modeller işçide (`src/isci.js`) kurulur, ana iş parçacığı hazır geometriyi alır. İşçi yoksa aynı kod doğrudan çalışır.
- Sesler `public/ses/`: VSCO 2 Community Edition ve FreePats Spanish Classical Guitar, ikisi CC0. Perde sapmaları `src/ses-haritasi.json`.
- Yazı tipi: Roboto Serif (OFL), sitede geçen harflere indirgenmiş. Yeni harf gerekirse `node _lab/font-kes.mjs`.
- `vite.config.js` içinde `cssMinify: false` kalmalı: küçültücü `font-stretch` yüzdesini `font` kısaltmasına katıyor, tarayıcı bütün satırı atıyor.
- Denetim: `python _lab/dene.py ses|parca|yol|oyun|gezinme`, görüntü `_lab/site.py`, hız `_lab/hiz.py`.

## Lisans

- Kod: MIT (`LICENSE`).
- Yazı tipi: Roboto Serif, SIL Open Font License 1.1 (`public/font/OFL.txt`).
- Sesler: CC0 (VSCO 2 Community Edition, FreePats Spanish Classical Guitar).

---

*A scroll-driven 3D site that takes eight Western instruments apart, piece by piece. Every model is generated in code (three.js), no 3D files. The site text is in Turkish. `npm i && npm run dev`.*
