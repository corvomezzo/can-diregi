// Anatomi ekranı: çevir, yaklaş, sök, içini gör, çal, sesin yolunu izle, parça bul.
import { CALGI, SIRA, notaAdi } from './veri.js'
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), eas = t => t * t * (3 - 2 * t)
const ikon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const $ = (s, k = document) => k.querySelector(s)

export class Atolye {
  constructor(el, motor, { nota, dinle, durdur, kapat, gec }) {
    this.el = el; this.m = motor; this.f = { nota, dinle, durdur, kapat, gec }
    el.innerHTML = `<svg id="cizgi" aria-hidden="true"></svg><div id="etiketler"></div>
<div id="a-ust"><div id="a-ad"><button class="yuv" id="a-geri" aria-label="Sahneye dön">${ikon('M15 5l-7 7 7 7')}</button><h2></h2></div><div id="a-gec"><button class="yuv" data-g="-1" aria-label="Önceki çalgı">${ikon('M19 12H5m6-6l-6 6 6 6')}</button><button class="yuv" data-g="1" aria-label="Sonraki çalgı">${ikon('M5 12h14m-6-6l6 6-6 6')}</button></div></div>
<p id="ipucu">Tut çevir, tekerle yaklaş, parçaya tıkla</p><div id="cipler"></div><section id="kart" aria-live="polite"></section>
<div id="araclar"><label id="sok"><span>Sök<b></b></span><input id="sok-kol" type="range" min="0" max="100" value="0" aria-label="Çalgıyı parçalarına ayır"></label>
<div class="tuslar"><button class="arac" id="t-ic" aria-pressed="false">İçini göster</button><button class="arac" id="t-dinle" aria-pressed="false">Dinle</button><button class="arac" id="t-yol" aria-pressed="false">Sesin yolu</button><button class="arac" id="t-oyun" aria-pressed="false">Parçayı bul</button></div></div>`
    this.et = $('#etiketler', el); this.cz = $('#cizgi', el); this.kart = $('#kart', el); this.kol = $('#sok-kol', el); this.cip = $('#cipler', el); this.P = null; this.hiz = [0, 0]; this.fare = null
    $('#a-geri', el).onclick = () => this.f.kapat(); el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const i = SIRA.indexOf(this.id); this.f.gec(SIRA[(i + +b.dataset.g + SIRA.length) % SIRA.length]) })
    this.kol.oninput = () => { this.sokH = this.kol.value / 100; this.yaz(); if (this.sec && !this.mod) this.odakla(this.sec) }
    $('#t-ic', el).onclick = () => { this.ic = !this.ic; this.yaz(); this.halKur() }
    $('#t-dinle', el).onclick = () => this.caliyor ? this.f.durdur() : (this.modKapat(), this.f.dinle(this.id))
    $('#t-yol', el).onclick = () => this.mod === 'yol' ? this.modKapat() : this.yolBasla(0)
    $('#t-oyun', el).onclick = () => this.mod === 'oyun' ? this.modKapat() : this.oyunBasla()
    this._isaretci()
    addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') { if (this.mod) this.modKapat(); else if (this.sec) this.secim(null); else this.f.kapat() } if (e.target.tagName === 'INPUT') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { this.hiz[0] += d[0] * 90; this.hiz[1] += d[1] * 70; e.preventDefault() } if (e.key === '+' || e.key === '=') this.yak = cl(this.yak * 1.2, .5, 14); if (e.key === '-') this.yak = cl(this.yak / 1.2, .5, 14) })
  }
  _isaretci() {
    const el = this.el, pt = new Map(); let bas = null, ara = 0, orta = null
    const ui = e => e.target.closest('button,input,label,#cipler,#kart .dugme')
    el.addEventListener('pointerdown', e => { if (ui(e)) return; pt.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); bas = [e.clientX, e.clientY, performance.now()]; ara = 0; this.hiz = [0, 0]; el.classList.add('tut') })
    el.addEventListener('pointermove', e => {
      this.fare = [e.clientX, e.clientY]; const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]
      if (pt.size === 1) { if (e.buttons & 2 || e.shiftKey) this._kaydir(dx, dy); else { const k = 200 / Math.min(innerWidth, innerHeight * 1.2); this.yon[0] += dx * k; this.yon[1] = cl(this.yon[1] + dy * k, -90, 90); this.hiz = [lerp(this.hiz[0], dx * k * 60, .4), lerp(this.hiz[1], dy * k * 60, .4)] } }
      p[0] = e.clientX; p[1] = e.clientY
      if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (ara) { this.yak = cl(this.yak * d / ara, .5, 14); this._kaydir(o[0] - orta[0], o[1] - orta[1]) } ara = d; orta = o; bas = null }
      this.sonHareket = performance.now(); if (this.ipucu !== 1) { this.ipucu = 1; $('#ipucu', el).style.opacity = 0 }
    })
    const bit = e => { if (!pt.delete(e.pointerId)) return; ara = 0; if (!pt.size) el.classList.remove('tut'); if (performance.now() - (this.sonHareket || 0) > 70) this.hiz = [0, 0]; if (bas && e.type === 'pointerup' && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 7 && performance.now() - bas[2] < 600) this.tikla(e.clientX, e.clientY); bas = null }
    el.addEventListener('pointerup', bit); el.addEventListener('pointercancel', bit); el.addEventListener('contextmenu', e => e.preventDefault())
    el.addEventListener('wheel', e => { e.preventDefault(); this.yak = cl(this.yak * Math.exp(-e.deltaY * .0013), .5, 14) }, { passive: false }); el.addEventListener('dblclick', e => { if (!ui(e)) { this.secim(null); this.sifirla() } })
  }
  _kaydir(dx, dy) { const k = this.P.b / innerHeight, c = this.og.c.kok, v = this.og.dis.quaternion.clone().invert(), a = new this.m.k.position.constructor(-dx * k, dy * k, 0).applyQuaternion(v); this.odak = this.odak.map((x, i) => x + [a.x, a.y, a.z][i]) }
  ac(og, P) {
    const id = og.id, c = this.v = CALGI[id]; this.modKapat(1); this.id = id; this.og = og; og.c.sergile && og.c.sergile(false); this.el.hidden = false; this.sec = null; this.ic = false; this.sokH = 0; this.kol.value = 0; $('h2', this.el).innerHTML = `${c.ad}<small>${buyuk(c.diger)}<span>, ${c.aile.toLocaleLowerCase('tr')}</span>, ${c.boy}</small>`; $('h2', this.el).style.fontStretch = Math.min(100, c.en) + '%'
    this.zarf = [0, 1].map(t => { const b = og.kutu.clone(); if (t) { b.makeEmpty(); for (const p of og.c.parcalar.values()) { if (p.id.startsWith('yay')) continue; const k = og.c.kutu(p.id).kutu.clone().translate(p.sok); b.union(k) } } return b })
    this.yatay = og.boy.x > og.boy.y * 1.6 && og.boy.x > og.boy.z * 2; this.P = P ? { ...P, sok: P.sok || 0 } : null; this.sifirla(1); if (!this.P) this.P = { ...this.hedefP(), b: this.hedefP().b * 1.5 }
    this.P.r = [...this.P.r]; while (this.P.r[1] - this.yon[0] > 180) this.P.r[1] -= 360; while (this.P.r[1] - this.yon[0] < -180) this.P.r[1] += 360
    const L = this.liste = [...og.c.parcalar.keys()].filter(i => c.parcalar[i]); const eksik = [...og.c.parcalar.keys()].filter(i => !c.parcalar[i]); if (eksik.length) console.warn('metni olmayan parca', id, eksik.join())
    this.et.innerHTML = L.map(i => `<button data-p="${i}" aria-pressed="false">${c.parcalar[i][0]}</button>`).join(''); this.cip.innerHTML = this.et.innerHTML; this.cz.innerHTML = L.map(i => `<g data-p="${i}"${og.c.parcalar.get(i).ic ? ' class="ic"' : ''}><path/><circle r="3.4"/></g>`).join('')
    const g = [...this.cz.children], b = [...this.et.children]; this.E = L.map((i, j) => ({ i, b: b[j], g: g[j], p: g[j].children[0], c: g[j].children[1], w: 0, y: null, yan: 0 })); this.E.forEach(e => e.w = e.b.offsetWidth)
    for (const k of [this.et, this.cip]) k.onclick = e => { const q = e.target.closest('[data-p]'); if (q) this.secim(this.sec === q.dataset.p ? null : q.dataset.p) }
    this.kartBos(); this.halKur(); this.yaz()
  }
  kapat() { this.modKapat(1); this.el.hidden = true; const P = this.P; if (this.og.yolMesh) this.m.yol(this.og, null); return { id: this.id, P, t: 1 } }
  sifirla(ilk) { this.yon = this.yatay ? [this.dar ? 0 : 14, 16, this.dar ? -68 : 4] : this.id === 'piyano' ? [-34, 17, 0] : [-26, 4, 0]; this.yak = 1; this.odak = null; this.odakB = null }
  get dar() { return innerWidth < 821 || innerWidth / innerHeight < 1 }
  hedefP() {
    const t = this.sokH, [a, b] = this.zarf, e = eas(t), mi = a.min.clone().lerp(b.min, e), ma = a.max.clone().lerp(b.max, e), o = this.odak || [(mi.x + ma.x) / 2, (mi.y + ma.y) / 2, (mi.z + ma.z) / 2], asp = innerWidth / innerHeight, d = ma.clone().sub(mi), dar = this.dar
    const ya = Math.abs(Math.sin(this.yon[0] * .01745)), gx = Math.hypot(d.x * (1 - ya * .3), d.z * (.35 + ya * .4)), gy = d.y + d.z * Math.abs(Math.sin(this.yon[1] * .01745)) * .7; const [w, h] = this.yatay && dar ? [Math.max(gy, gx * .5), gx] : [gx, gy]
    const tam = Math.max(h / (dar ? .40 : .70), w / (asp * (dar ? .84 : .50))); let bb = this.odakB ? Math.min(tam, this.odakB * (dar ? 1.5 : 1)) : tam; if (this.og.c.yay && !this.odakB) bb = Math.max(bb, this.og.c.o.yay / .86); return { o, e: [!dar && (this.sec || this.mod) ? .1 : 0, dar ? .2 : .03], b: bb / this.yak, r: [this.yon[1], this.yon[0], this.yon[2]], sok: t }
  }
  odakla(i) { const k = this.og.c.kutu(i), p = this.og.c.parcalar.get(i), a = p.sira * .45, u = cl((this.sokH - a) / .55), e = eas(u); this.odak = k.merkez.clone().addScaledVector(p.sok, e).toArray(); if (i.startsWith('yay')) { const v = k.merkez; this.odak = v.toArray() } this.odakB = Math.max(k.yari * 2 * 1.75, 70); this.yak = 1 }
  secim(i, sessiz) {
    this.sec = i; for (const k of [this.et, this.cip]) for (const b of k.children) b.setAttribute('aria-pressed', b.dataset.p === i); for (const g of this.cz.children) g.classList.toggle('sec', g.dataset.p === i)
    if (!i) { this.odak = this.odakB = null; this.yak = 1; this.kartBos() } else { this.odakla(i); const [a, y, m] = this.v.parcalar[i]; this.kart.innerHTML = `<h3>${a}</h3><em lang="en">${y}</em><p>${m}</p>`; const q = $(`[data-p="${i}"]`, this.cip); q && q.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) } this.halKur()
  }
  kartBos() { this.kart.innerHTML = `<h3>${this.liste.length} parça</h3><p>${this.v.ozet} ${this.dar ? 'Yukarıdan bir parça seç ya da çalgıya dokun.' : 'Bir ada ya da çalgının üstüne tıkla.'}</p>` }
  halKur() {
    const h = this.og.hal, ic = this.ic, s = this.sec, mod = this.mod; let f, pf = null
    if (mod === 'yol') { const a = this.v.yol[this.adim][0], hava = !!this.og.c.havaYolu; f = i => i === a ? 1 : i.startsWith('yay') ? (this.v.yol[0][0] === 'yay-kil' ? .3 : 0) : hava ? .28 : .1; pf = i => i === a ? 1 : 0 }
    else if (mod === 'oyun') { f = (i, p) => ic && p.kabuk ? .14 : 1; pf = i => i === this.parlat ? 1 : 0 }
    else if (s) { const p = this.og.c.parcalar.get(s); f = i => i === s ? 1 : ic || p.ic || this.sokH > .4 ? .1 : .22; pf = i => i === s ? .22 : 0 }
    else { f = (i, p) => ic && p.kabuk ? .13 : 1; pf = (i, p) => ic && p.ic ? .32 : 0 } this.m.hal(this.og, f, pf)
  }
  yaz() { const y = Math.round(this.sokH * 100); this.kol.style.setProperty('--d', y + '%'); $('#sok b', this.el).textContent = y < 2 ? 'bütün' : y > 97 ? 'parça parça' : ''; const p = (i, v) => $(i, this.el).setAttribute('aria-pressed', !!v); p('#t-ic', this.ic); p('#t-dinle', this.caliyor); p('#t-yol', this.mod === 'yol'); p('#t-oyun', this.mod === 'oyun'); $('#t-dinle', this.el).textContent = this.caliyor ? 'Durdur' : 'Dinle' }
  calDurum(b) { this.caliyor = b; if (this.og && !this.el.hidden) { this.yaz(); if (b && this.v) this.kart.innerHTML = `<h3>${this.v.ezgi.ad}</h3><em>${this.v.ezgi.kim}</em><p>Dinlerken çalgıyı çevir, hareket eden parçalara bak.</p>`; else if (!this.mod && !this.sec) this.kartBos() } }

  // --- tıklama ve çalma
  tikla(x, y) {
    const k = this.m.sec(this.og, x, y); if (!k) { if (!this.mod && this.sec) this.secim(null); return } const i = k.object.userData.parca || k.object.parent?.name; if (this.mod === 'oyun') return this.tahmin(this.parcaAdi(k.object))
    const c = this.og.c; let m = null; if (k.tel !== undefined || k.object.userData.telNo !== undefined) { const q = k.tel ?? k.object.userData.telNo; return this.f.nota(this.v.akort.length === c.teller.length ? this.v.akort[q][0] : c.o.notalar[q], q) } if (c.notaBul) m = c.notaBul(k); if (m == null) m = k.object.userData.nota ?? null
    if (m != null) return this.f.nota(m); const p = this.parcaAdi(k.object); if (this.mod === 'yol') return; if (p && this.v.parcalar[p]) this.secim(p === this.sec ? null : p)
  }
  parcaAdi(o) { while (o && !this.og.c.parcalar.has(o.name)) o = o.parent; return o && o.name }

  // --- sesin yolu
  yolBasla(a) {
    if (this.mod !== 'yol') { this.modKapat(1); this.f.durdur() } this.mod = 'yol'; this.adim = a; this.sec = null; this.sokH = 0; this.kol.value = 0; const y = this.v.yol, [i, t] = y[a]; this.ic = false; this.odakla(i); this.odakB = Math.max(this.odakB, this.og.boy.length() * .42); if (this.og.c.havaYolu) { this.odak = null; this.odakB = null; const b = i === 'pistonlar'; if (!this.og.yolMesh || this.og._bs !== b) { this.m.yol(this.og, [b, b, b]); this.og._bs = b } this.og.yolU.uC.value = 1.01 }
    this.kart.innerHTML = `<h3>${this.v.parcalar[i][0]}</h3><em>Sesin yolu, ${y.length} adımın ${a + 1}. adımı</em><p>${t}</p><div class="dugme">${a ? '<button class="dgm ikinci" data-a="-1">Geri</button>' : ''}<button class="dgm" data-a="1">${a < y.length - 1 ? 'Sonraki' : 'Bitir'}</button></div>`
    this.kart.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const n = this.adim + +b.dataset.a; n >= y.length ? this.modKapat() : this.yolBasla(n) }); this.halKur(); this.yaz(); this.el.classList.add('oyunda'); const o = this.v.akort[Math.min(1, this.v.akort.length - 1)]; this.f.nota(o[0], this.og.c.teller.length ? 1 : undefined, 2.2)
  }
  // --- parça bulma oyunu
  oyunBasla() {
    this.modKapat(1); this.f.durdur(); this.mod = 'oyun'; this.sec = null; this.odak = this.odakB = null; this.yak = 1; this.el.classList.add('oyunda'); const h = this.liste.filter(i => !['etiket', 'yay-vida'].includes(i)); for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [h[i], h[j]] = [h[j], h[i]] } this.soru = h.slice(0, 6); this.no = 0; this.dogru = 0; this.yanlis = 0; this.sorYaz(''); this.halKur(); this.yaz()
  }
  sorYaz(n) { const i = this.soru[this.no], p = this.og.c.parcalar.get(i); this.kart.innerHTML = `<h3>${this.v.parcalar[i][0]} nerede?</h3><em>${this.soru.length} sorunun ${this.no + 1}. sorusu, ${this.dogru} doğru</em><p>${n || (p.ic ? 'Bu parça içeride. Önce sök ya da içini göster.' : 'Çalgının üstünde bulup tıkla.')}</p><div class="dugme"><button class="dgm ikinci" id="o-goster">Göster</button></div>`; $('#o-goster', this.kart).onclick = () => this.cevap(false, 'İşte burada.') }
  tahmin(i) { if (this.bekle || !i) return; const s = this.soru[this.no], P = this.v.parcalar; if (i === s) return this.cevap(!this.yanlis, 'Buldun.'); this.yanlis++; if (this.yanlis > 2) return this.cevap(false, `Bu ${kucuk(P[i]?.[0] || 'başka bir parça')}. Doğrusu parlıyor.`); this.sorYaz(`Bu ${kucuk(P[i]?.[0] || 'başka bir parça')}. Bir daha dene.`) }
  cevap(d, n) {
    const i = this.soru[this.no]; if (this.bekle) return; this.bekle = 1; if (d) this.dogru++; const t = this.v.akort; this.f.nota(t[Math.min(t.length - 1, d ? 2 : 0)][0], this.og.c.teller.length ? (d ? 2 : 0) : undefined, .9); this.parlat = i; if (!d && this.og.c.parcalar.get(i).ic) { this.ic = true; this.yaz() } this.halKur(); const son = this.no === this.soru.length - 1
    this.kart.innerHTML = `<h3>${this.v.parcalar[i][0]}</h3><em>${n}</em><p>${this.v.parcalar[i][2]}</p><div class="dugme"><button class="dgm" id="o-ileri">${son ? 'Sonucu gör' : 'Sıradaki'}</button></div>`
    $('#o-ileri', this.kart).onclick = () => { this.bekle = 0; this.parlat = null; this.yanlis = 0; this.ic = false; this.yaz(); this.no++; this.halKur(); if (son) this.oyunSon(); else this.sorYaz('') }
  }
  oyunSon() { const d = this.dogru, n = this.soru.length; this.no = n; this.kart.innerHTML = `<h3>${n} soruda ${d} doğru</h3><p>${d === n ? 'Bir lutiye seni yanına çırak alırdı.' : d >= n / 2 ? 'Gözün alışmış. Bir tur daha atarsan hepsi tamam.' : 'Önce biraz sök, etiketleri oku, sonra yeniden dene.'}</p><div class="dugme"><button class="dgm" id="o-yine">Yeniden oyna</button><button class="dgm ikinci" id="o-cik">Bitir</button></div>`; $('#o-yine', this.kart).onclick = () => this.oyunBasla(); $('#o-cik', this.kart).onclick = () => this.modKapat() }
  modKapat(sessiz) { const v = this.mod; this.mod = null; this.parlat = null; this.bekle = 0; this.el.classList.remove('oyunda'); if (!this.og) return; if (this.og.yolMesh) this.m.yol(this.og, null); if (v) { this.odak = this.odakB = null; this.yak = 1 } if (!sessiz) { this.sec = null; this.kartBos(); this.halKur(); this.yaz() } }

  yurut(dt) {
    const el = this.el; if (!el.classList.contains('tut')) { this.yon[0] += this.hiz[0] * dt; this.yon[1] = cl(this.yon[1] + this.hiz[1] * dt, -90, 90); const s = Math.exp(-dt * 3.4); this.hiz[0] *= s; this.hiz[1] *= s }
    const H = this.hedefP(), P = this.P, a = 1 - Math.exp(-dt * 6.5), h = 1 - Math.exp(-dt * 16), od = this.odak && !this.odakB ? h : a; P.o = P.o.map((x, i) => lerp(x, H.o[i], od)); P.e = P.e.map((x, i) => lerp(x, H.e[i], a)); P.r = P.r.map((x, i) => lerp(x, H.r[i], h * .7)); P.b *= (H.b / P.b) ** a; P.sok = Math.abs(P.sok - H.sok) < .001 ? H.sok : lerp(P.sok, H.sok, a); this.m.gizle(); this.m.poz(this.og, P); if (this.og.c.kapakAc) this.og.c.kapakAc(1); this.etiketle(dt)
    if (this.fare && !el.classList.contains('tut') && (this._hv = (this._hv || 0) + dt) > .09 && !matchMedia('(hover:none)').matches) { this._hv = 0; const f = this.fare; if (this._f !== f) { this._f = f; const u = document.elementFromPoint(...f); const k = u === el ? this.m.sec(this.og, ...f) : null; el.classList.toggle('tik', !!k) } }
  }
  etiketle(dt) {
    if (this.dar || this.mod) return; const W = innerWidth, Hh = innerHeight, cx = W / 2, R = this.yatay ? W * .3 : Math.min(W * .30, 460), A = [[], []]
    const sb = this.sec || this.yak > 1.6 || this.odak // yakın planda etiketler yerinde durur, yalnız seçilenin çizgisi yürür
    for (const e of this.E) { const [x, y] = this.m.ekran(this.og, e.i); e.x = x; e.ay = y; if (!sb || e.ly === undefined) { e.ly = y; e.lxx = x; const s = x < cx ? -1 : 1; if (!e.yan || (s !== e.yan && Math.abs(x - cx) > 46)) e.yan = s } A[e.yan < 0 ? 0 : 1].push(e); const p = this.og.c.parcalar.get(e.i); e.sol = p.ic && !this.ic && this.sokH < .3 && this.sec !== e.i; e.cz = this.sec ? this.sec === e.i : x > W * .16 && x < W * .84 && y > 60 && y < Hh - 60 }
    const kh = Hh - 90 - Math.max(this.kart.offsetHeight, 150) - 26
    // taşan sütunu dengele
    const sig = [Math.floor((kh - 122) / 25) + 1, Math.floor((Hh - 376) / 26) + 1], yr = Math.ceil(this.E.length * .54); sig[0] = Math.min(sig[0], yr); sig[1] = Math.min(sig[1], Math.max(yr, this.E.length - sig[0])); for (const q of [0, 1]) while (A[q].length > sig[q] && A[1 - q].length < sig[1 - q]) { A[q].sort((a, b) => Math.abs(b.lxx - cx) - Math.abs(a.lxx - cx)); const e = A[q].pop(); e.yan *= -1; A[1 - q].push(e) }
    A.forEach((L, q) => {
      L.sort((a, b) => a.ly - b.ly); const y0 = q ? 86 : 122, y1 = q ? Hh - 290 : kh, n = L.length, ad = Math.min(29, (y1 - y0) / Math.max(1, n - 1)); let s = y0; for (const e of L) { e.hy = Math.max(s, Math.min(e.ly, y1)); s = e.hy + ad } let u = y1; for (let i = n - 1; i >= 0; i--) { L[i].hy = Math.min(L[i].hy, u); u = L[i].hy - ad }
      for (const e of L) { if (e.y === null) { e.y = e.hy; e.lx = q ? cx + R : cx - R } const k = 1 - Math.exp(-dt * 12); e.y += (e.hy - e.y) * k; e.lx += ((q ? cx + R : cx - R) - e.lx) * k; const sol = e.yan < 0, bx = sol ? e.lx - e.w : e.lx; e.b.style.transform = `translate(${bx.toFixed(1)}px,${(e.y - 14).toFixed(1)}px)`; e.b.style.opacity = e.sol ? .5 : 1; e.g.classList.toggle('sol2', e.sol); e.g.style.visibility = e.cz ? '' : 'hidden'; const kx = sol ? e.lx + 4 : e.lx - 4, dx = sol ? kx + 22 : kx - 22; e.p.setAttribute('d', `M${kx.toFixed(1)} ${e.y.toFixed(1)}H${dx.toFixed(1)}L${e.x.toFixed(1)} ${e.ay.toFixed(1)}`); e.c.setAttribute('cx', e.x.toFixed(1)); e.c.setAttribute('cy', e.ay.toFixed(1)) }
    })
  }
}
const buyuk = s => s.charAt(0).toLocaleUpperCase('en') + s.slice(1)
const kucuk = s => s.charAt(0).toLocaleLowerCase('tr') + s.slice(1)
