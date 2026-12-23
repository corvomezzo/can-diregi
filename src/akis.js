// Kaydırma akışı: DOM bölümleri ve 3D duruşları aynı ilerlemeden beslenir.
import { SAHNE } from './sahneler.js'
import { CALGI } from './veri.js'
import { telVur } from './calgi/parca.js'
const lerp = (a, b, t) => a + (b - a) * t, cl = x => Math.min(1, Math.max(0, x)), eas = t => t * t * (3 - 2 * t)
const OYNAT = '<svg viewBox="0 0 16 16"><path d="M3 1.5v13l11-6.5z"/></svg>'

export class Akis {
  constructor(kok, motor, { ac, dinle }) {
    this.m = motor; this.kok = kok; this.sah = SAHNE.map(s => ({ ...s, c: CALGI[s.calgi] })); this.y = scrollY
    kok.innerHTML = this.sah.map((s, i) => `<section class="sahne" id="s-${s.id}" style="height:${s.vh}vh;--ink:${s.c.murekkep};--zit:${s.c.murekkep === '#fdf0d8' ? s.c.koyu : '#fff3da'}"><div class="arka"><${i ? 'h2' : 'h1'}>${s.baslik}</${i ? 'h2' : 'h1'}></div><div class="on">${s.n.map(([, , yer, b, t]) => yer === 'ozet' ? `<div class="not ozet"><p>${s.c.ozet}</p><div class="dugme"><button class="dgm" data-ac="${s.calgi}">Parçalarına ayır</button><button class="dgm ikinci" data-dinle="${s.calgi}">${OYNAT}<span>${s.c.ezgi.kim}</span></button></div></div>` : `<div class="not ${yer}">${b ? `<h3>${b}</h3>` : ''}<p>${t}</p></div>`).join('')}${i ? '' : '<div id="kaydir"><i></i>Kaydır, keman dağılsın</div>'}</div></section>`).join('') + `<section id="hepsi" style="--ink:#0d1b33;--zit:#fff3da"><h2>Hepsi yan yana, gerçek boylarıyla</h2><p>Aralarındaki farkı bir de böyle gör. Birini seç, sök, tellerini çal, parçalarını bulmaya çalış.</p><div id="dizi"></div></section><footer id="kunye" style="--ink:#0d1b33">Çalgı sesleri gerçek kayıtlardır. VSCO 2 Community Edition ve FreePats arşivlerinden alındı, ikisi de kamu malıdır (CC0). Modeller ve ahşap damarları bu sayfada kodla üretilir. Ölçüler yaygın standart çalgıların ölçüsüdür, her usta kendi ölçüsünü az çok değiştirir.</footer>`
    this.sah.forEach(s => { s.el = kok.querySelector('#s-' + s.id); s.bas = s.el.querySelector('.arka').firstChild; s.not = [...s.el.querySelectorAll('.not')] })
    this.hep = kok.querySelector('#hepsi'); this.dizi = kok.querySelector('#dizi'); this.metre = kok.querySelector('#metre'); this.kay = kok.querySelector('#kaydir')
    kok.addEventListener('click', e => { const a = e.target.closest('[data-ac]'), d = e.target.closest('[data-dinle]'); if (a) ac(a.dataset.ac); if (d) dinle(d.dataset.dinle, d) })
  }
  boyut() {
    const H = this.H = innerHeight, W = innerWidth, dik = this.dik = W / H < 1
    for (const s of this.sah) {
      s.T = s.el.offsetTop; s.Hh = s.el.offsetHeight; const b = s.bas; b.style.fontStretch = s.en + '%'; b.style.fontSize = '100px'; const w = b.getBoundingClientRect().width || 1; const oz = s.el.querySelector('.ozet,.giris'), yer = H - 104 - oz.offsetHeight - 26 - 74, gy = s.inis ? 1 : .8; s.px = Math.min(W * .955 / w * 100, dik ? H * .42 : s === this.sah[0] ? H * .8 : yer / gy); if (!dik && s !== this.sah[0]) b.style.top = 74 + (yer - gy * s.px) / 2 + .43 * s.px + 'px'; else b.style.top = ''; b.style.fontSize = s.px + 'px'; s.bw = w * s.px / 100
      for (const o of s.oyuncu) { let on = {}; o.K = o.k.map(([p, k]) => { const { m, ...t } = k; on = { ...on, ...t }; return [p, dik && m ? { ...on, ...m } : { ...on }] }) }
    }
    this.sonT = this.hep.offsetTop
  }
  durus(K, p) {
    let i = 0; while (i < K.length - 2 && K[i + 1][0] < p) i++; const [a, A] = K[i], [b, B] = K[i + 1] || K[i], t = eas(cl((p - a) / (b - a || 1))), L = (x, y) => Array.isArray(x) ? x.map((q, j) => lerp(q, y[j], t)) : lerp(x, y, t), P = {}
    for (const n in A) P[n] = n === 'b' ? A.b * (B.b / A.b) ** t : B[n] === undefined ? A[n] : L(A[n], B[n]); return P
  }
  /** Her kare. fare: [-1..1, -1..1] */
  yurut(dt, t, fare, geri) {
    const H = this.H, sy = scrollY, m = this.m; this.y += (sy - this.y) * (1 - Math.exp(-dt * 11)); if (Math.abs(sy - this.y) < .3) this.y = sy; const S = this.sah; let i = 0; while (i < S.length - 1 && sy >= S[i + 1].T - H) i++
    const s = S[i], gir = i ? cl((sy - (s.T - H)) / H) : 1, on = S[i - 1], iki = i && gir < 1, sonG = cl((sy - (this.sonT - H)) / H), aktif = gir > .5 || !on ? s : on, alt = sonG > .1 ? this.sonRenk : s.c, ust = sonG > 0 && sonG < .93 ? s.c : sonG ? this.sonRenk : iki && gir < .93 ? on.c : s.c
    m.gizle(); const gor = []
    const isle = (s, gy) => {
      const p = (this.y - s.T) / Math.max(1, s.Hh - H), ps = cl(p); s.p = p
      for (const o of s.oyuncu) {
        const g = m.oge.get(o.id); if (!g || !g.hazir || (o.bas !== undefined && ps < o.bas) || (o.son !== undefined && ps > o.son)) continue; const P = this.durus(o.K, ps); P.e = [P.e[0], P.e[1] + gy]; P.r = [P.r[0] + fare[1] * 3 + Math.sin(t * .43) * .8, P.r[1] + fare[0] * 6 + Math.sin(t * .31) * 1.8, P.r[2]]
        if (geri && geri.id === o.id) { const k = eas(geri.t); P.o = P.o.map((v, j) => lerp(v, geri.P.o[j], k)); P.e = P.e.map((v, j) => lerp(v, geri.P.e[j], k)); P.r = P.r.map((v, j) => lerp(v, geri.P.r[j], k)); P.b = P.b * (geri.P.b / P.b) ** k; P.sok = lerp(P.sok || 0, geri.P.sok || 0, k) }
        m.poz(g, P); gor.push(g); if (P.kapak !== undefined && g.c.kapakAc) g.c.kapakAc(P.kapak); if (P.bas !== undefined && g.c.bas) g.c.bas(P.bas)
        const h = s.hal && s.hal(ps), y = o.yay ? 1 : 0; m.hal(g, id => id.startsWith('yay') ? (h ? 0 : y) : !h ? 1 : h.id ? (id === h.id ? 1 : h.op) : h.gizle ? +!h.gizle.includes(id) : h.goster.includes(id) ? (h.yari && h.yari[id]) || 1 : h.op, h ? id => (h.id === id || (h.parlat && h.parlat.includes(id))) ? h.pr : 0 : null)
        if (s.yay && g.c.sergile && !this.caliyor) { const q = s.yay(ps); g.c.sergile(q >= 0, Math.max(0, q)) }
        if (s.tel && !this.caliyor) { const q = s.tel(ps); if (q >= 0) { const a = g.c.teller[q].userData.telAn; if (!(a.kalan > .25)) telVur(g.c.teller[q], 5.5, 3, true) } }
        if (s.yol) { const q = s.yol(ps); if (q > 0) { if (!g.yolMesh) m.yol(g, [false, false, false]); g.yolU.uC.value = q >= 1 ? 1.01 : q } else if (g.yolMesh) m.yol(g, null); if (this.metre) { const x = (1.48 * q).toFixed(2).replace('.', ','); if (this.metre.textContent !== x) this.metre.textContent = x } }
      }
      // başlık: gelirken gerilir, sonra yana kayıp çekilir
      const g2 = s === S[0] ? 1 : eas(cl((sy - (s.T - H)) / H)), git = cl((ps - (s === S[0] ? .05 : .26)) / (s === S[0] ? .17 : .19)), st = Math.round(lerp(50, s.en, g2) * 2) / 2; if (s.st !== st) { s.st = st; s.bas.style.fontStretch = st + '%' } const tx = -git * git * (s.bw + 80); if (s.tx !== tx) { s.tx = tx; s.bas.style.transform = `translate(${tx.toFixed(1)}px,-50%)` }
      s.n.forEach((n, j) => { const g = p > n[0] && p < n[1] && (s !== S[i] ? gir < .5 : (s === S[0] || gir > .55) && sonG < .5); s.not[j].classList.toggle('gor', g) }); if (s === S[0]) this.kay.style.opacity = p < .03 ? 1 : 0
    }
    // aynı çalgı arka arkaya geliyorsa duruşlar birbirine bağlanır
    if (iki && on.calgi === s.calgi) { const a = on.oyuncu[0].K, b = s.oyuncu[0].K, e = eas(gir), ara = [[0, a[a.length - 1][1]], [1, b[0][1]]]; const ks = s.oyuncu[0].K; s.oyuncu[0].K = [[0, this.durus(ara, e)], [1, this.durus(ara, e)]]; isle(on, 0); isle(s, 0); s.oyuncu[0].K = ks }
    else { if (iki) isle(on, 2 * gir); isle(s, iki ? -2.25 * (1 - gir) : 2 * sonG) }
    for (const q of S) if (q !== s && q !== on && q.acikti) { q.not.forEach(n => n.classList.remove('gor')); q.acikti = 0 } s.acikti = 1; if (on) on.acikti = 1
    const A = iki ? on.c : s.c, B = sonG > 0 ? this.sonRenk : s.c, dk = sonG > 0 ? sonG : iki ? gir : 0
    return { a: iki || sonG > 0 ? A : s.c, b: B, dikis: iki || sonG > 0 ? dk : 0, kay: sy / H * .22, aktif: aktif.c, alt: iki && gir < .1 ? on.c : alt, ust, gecis: iki || (sonG > 0 && sonG < 1), id: aktif.calgi, sahne: aktif, son: sonG > .5, bos: sonG >= 1 }
  }
  sonRenk = { renk: '#a9c5dd', koyu: '#6f93b8', murekkep: '#0d1b33', ad: 'Piyano', aralik: [21, 108] }
}
