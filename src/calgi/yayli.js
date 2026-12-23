// Yaylı ailesi: keman, viyola, viyolonsel, kontrbas tek üreteçten çıkar. Ölçüler milimetre.
import { THREE, V, lerp, clamp, smooth, bezier, egri, aynala, kaydir, kontur, uzaklik, icinde, levha, kesitler, boru, torna, kutu, silindir, kure, uzat, birlestir, elips, ornekle } from '../kit.js'
import { M } from '../malzeme.js'
import { Calgi, ag, tel, telVur, telYurut } from './parca.js'

export const OLCU = {
  keman: { L: 355, ust: 84, bel: 55, alt: 104, yan: [31, 30], kemer: 11.5, kopru: 160, usteEsik: 485, tuse: 270, tuseG: [24, 42.5], R: 42, tusY: 27, kh: 33.5, ks: 1, fk: 1, hs: 1.1, telA: [5.5, 11.4], yay: 745, ys: 1, telR: [.78, .66, .52, .3], kuyruk: 110, ust2: 6,
    renk: { a: '#d98a3a', b: '#8a4214', kenar: '#7a2c10', ga: '#e2933c', gb: '#96480f' }, notalar: [55, 62, 69, 76], cene: true },
  viyola: { L: 412, ust: 94, bel: 65, alt: 121, yan: [39, 37], kemer: 13, kopru: 190, usteEsik: 562, tuse: 312, tuseG: [25.5, 46], R: 46, tusY: 31, kh: 38, ks: 1.13, fk: 1.12, hs: 1.24, telA: [6, 12.6], yay: 745, ys: 1.05, telR: [1.05, .85, .7, .5], kuyruk: 126, ust2: 6.5,
    renk: { a: '#cf8038', b: '#6e2f10', kenar: '#5c1f0c', ga: '#dc9444', gb: '#8f4517' }, notalar: [48, 55, 62, 69], cene: true },
  cello: { L: 755, ust: 170, bel: 115, alt: 219, yan: [120, 116], kemer: 24, kopru: 355, usteEsik: 1035, tuse: 585, tuseG: [32, 64], R: 65, tusY: 82, kh: 92, ks: 2.12, fk: 2.02, hs: 2.05, telA: [7.4, 16], yay: 715, ys: 1.22, telR: [1.7, 1.35, 1.05, .8], kuyruk: 235, ust2: 21,
    renk: { a: '#c56a2a', b: '#6a2a0e', kenar: '#5a1a0a', ga: '#d98236', gb: '#8c3c12' }, notalar: [36, 43, 50, 57], pik: 330 },
  kontrbas: { L: 1110, ust: 252, bel: 184, alt: 335, yan: [212, 176], kemer: 36, kopru: 500, usteEsik: 1556, tuse: 850, tuseG: [43, 92], R: 82, tusY: 142, kh: 160, ks: 3.55, fk: 2.75, hs: 3.0, telA: [10.4, 28], yay: 700, ys: 1.35, telR: [2.6, 2.1, 1.65, 1.35], kuyruk: 340, ust2: 40,
    renk: { a: '#a8602c', b: '#4e200c', kenar: '#3a140a', ga: '#bb7434', gb: '#6e3210' }, notalar: [28, 33, 38, 43], pik: 210, bas: true },
}

/** Gövde yarım hattı: alttan üste */
export function govdeHatti(o, n = 26) {
  const k = o.L / 355, y = v => v * k, A = o.alt, B = o.bel, C = o.ust, a = v => v / 104 * A, c = v => v / 84 * C
  const kx = v => { const t = clamp((v - 55) / (104 - 55)); return lerp(B, A, t) }, ux = v => { const t = clamp((v - 55) / (84 - 55)); return lerp(B, C, t) }
  const s = [
    [[0, 0], [a(46), 0], [a(104), y(20)], [a(104), y(70)]],
    [[a(104), y(70)], [a(104), y(97)], [a(80), y(107)], [kx(94), y(124.5)]],
    [[kx(94), y(124.5)], [kx(91.2), y(131.4)]],
    [[kx(91.2), y(131.4)], [kx(70), y(126)], [B, y(145)], [B, y(174)]],
    [[B, y(174)], [B, y(193)], [ux(62), y(207)], [ux(76), y(212)]],
    [[ux(76), y(212)], [ux(78.6), y(218.4)]],
    [[ux(78.6), y(218.4)], [ux(66), y(231)], [c(84), y(252)], [c(84), y(284)]],
  ]
  if (o.bas) s.push([[C, y(284)], [C, y(310)], [C * .62, y(323)], [C * .30, y(341)]], [[C * .30, y(341)], [C * .22, y(346)], [C * .17, y(352)], [C * .14, y(355)]], [[C * .14, y(355)], [0, y(355)]])
  else s.push([[c(84), y(284)], [c(84), y(327)], [c(50), y(355)], [0, y(355)]])
  return bezier(s, n)
}

/** f deliği: uzaklık fonksiyonundan çıkarılır. x>0 tarafı */
function fDeligi(o) {
  const yol = egri([[26.6, 188.4], [28.4, 194.6], [33.6, 196.4], [37.4, 191], [38.6, 180], [40.8, 162], [43.4, 144], [45.2, 132], [49.4, 126.4], [55, 127.8], [57.4, 133.4]], 90)
  const en = t => 1.5 + 5.0 * Math.pow(Math.sin(Math.PI * clamp((t - .13) / .74)), .55) * (t > .13 && t < .87 ? 1 : 0)
  const E1 = [25.2, 187.2, 3.05], E2 = [57.6, 135.2, 4.1], m = yol[45]
  const sdf = (x, y) => {
    let d = Math.min(Math.hypot(x - E1[0], y - E1[1]) - E1[2], Math.hypot(x - E2[0], y - E2[1]) - E2[2])
    for (let i = 0; i < 90; i++) { const a = yol[i], b = yol[i + 1], bx = b[0] - a[0], by = b[1] - a[1]; let t = clamp(((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by)); d = Math.min(d, Math.hypot(x - a[0] - t * bx, y - a[1] - t * by) - en((i + t) / 90) / 2) }
    return Math.min(d, (Math.abs(x - m[0]) / 5 + Math.abs(y - m[1]) / 1.5 - 1) * 1.4)
  }
  const h = kontur(sdf, [18, 118, 66, 202], .45).sort((a, b) => b.length - a.length)[0]
  return h.map(p => [p[0] * o.fk, (p[1] - 160) * o.fk + o.kopru])
}

export class Yayli extends Calgi {
  constructor(id) {
    super(id); const o = this.o = OLCU[id], k = this.k = o.L / 355, R = o.renk
    const yarim = govdeHatti(o), hat = aynala(yarim), yz = o.yan[0], kt = 4 * k ** .55, H = o.kemer
    // kemer: enine ve boyuna kosinüs, köşelerde düz
    const tab = []; { const kes = [[96, 146], [200, 240]]; for (const p of yarim) if (!kes.some(q => p[1] > q[0] * k && p[1] < q[1] * k)) tab.push(p) }
    const W = y => { let i = 1; while (i < tab.length - 1 && tab[i][1] < y) i++; const a = tab[Math.max(0, i - 2)], b = tab[i - 1], c = tab[i], d = tab[Math.min(tab.length - 1, i + 1)], h = c[1] - b[1] || 1e-6, t = clamp((y - b[1]) / h); if (h < 12 * k) return lerp(b[0], c[0], t); const m1 = (b[0] - a[0]) / (b[1] - a[1] || 1) * h, m2 = (d[0] - c[0]) / (d[1] - c[1] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[0] + (t3 - 2 * t2 + t) * m1 * .5 + (-2 * t3 + 3 * t2) * c[0] + (t3 - t2) * m2 * .5 }
    const pay = 5.5 * k, kemer = (x, y) => { const w = W(y) - pay; if (w <= 0) return 0; const u = Math.abs(x) / w; if (u >= 1) return 0; const v = Math.abs(y - o.L * .5) / (o.L * .5 - pay); if (v >= 1) return 0; return H * (.5 + .5 * Math.cos(Math.PI * Math.pow(u, 1.12))) * (.5 + .5 * Math.cos(Math.PI * Math.pow(v, 1.75))) }
    const yuvar = d => { const r = 1.9 * k ** .6; return d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))) : 0 }, oluk = d => .55 * k ** .6 * Math.exp(-(((d - 7 * k) / (3 * k)) ** 2))
    const disY = (x, y, d) => kt - yuvar(d) - oluk(d) + kemer(x, y), kal = 2.9 * k ** .7
    const icY = (x, y, d) => lerp(0, Math.max(0, kemer(x, y) + kt - kal), smooth(5 * k, 12 * k, d))
    // yanlık yüksekliği kontrbasta üst omza doğru incelir
    const yanZ = y => o.bas ? lerp(o.yan[0], o.yan[1], smooth(o.L * .72, o.L, y)) : lerp(o.yan[0], o.yan[1], y / o.L)
    const on = this.on = (x, y) => yanZ(y) + kt + kemer(x, y)
    const zK = on(0, o.kopru), adim = 6 * k ** .85, halka = [.35, .9, 1.6, 2.6, 3.6, 4.7, 5.8, 8, 11].map(v => v * k ** .8)
    const mOn = M.ladin({ a: R.ga, b: R.gb, ara: 1.15 * k ** .35, vernik: [R.kenar, 46 * k, .72], yipranma: 1, filato: 4.4 * k ** .8, filatoEn: 1.35 * k ** .6 })
    const mAk = (e = {}) => M.akcaagac({ a: R.a, b: R.b, ara: 9.5 * k ** .8, guc: .95, vernik: [R.kenar, 42 * k, .7], yipranma: 1 / k, ...e })
    const f = fDeligi(o), f2 = f.map(p => [-p[0], p[1]])

    // --- ön kapak (göğüs)
    this.ekle('on-kapak', ag(levha({ hat, delik: [f, f2], ust: (x, y, d) => yanZ(y) + disY(x, y, d), alt: (x, y, d) => yanZ(y) + icY(x, y, d), adim, sinir: 1.7 * k, delikSinir: .8 * o.fk, halka }), mOn), { sok: [0, 0, 95 * k], sira: .35, kabuk: true, uc: [o.alt * .62, o.L * .2, on(o.alt * .62, o.L * .2)] })
    // --- arka kapak (sırt), düğmesiyle
    const db = 10.5 * k ** .8, sirtHat = aynala([...yarim.filter(p => p[1] < o.L - .5 * k || p[0] > db).filter(p => !(p[0] < db && p[1] > o.L * .9)), ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [db * Math.cos(a), o.L + 1.5 * k + db * .95 * Math.sin(a)] })])
    this.ekle('arka-kapak', ag(levha({ hat: sirtHat, ust: (x, y, d) => -icY(x, y, d), alt: (x, y, d) => -disY(x, y, d), adim, sinir: 1.8 * k, halka }), mAk({ filato: 4.4 * k ** .8, filatoEn: 1.35 * k ** .6, egim: .16 })), { sok: [0, 0, -105 * k], sira: .45, kabuk: true, uc: [o.alt * .6, o.L * .22, -kt - kemer(o.alt * .6, o.L * .22)] })
    // --- yanlıklar
    const yh = ornekle(kaydir(ornekle(hat, 1.8 * k), 3 * k ** .7), 2 * k), yi = kaydir(yh, 1.15 * k ** .6)
    const serit = (dis, ic, z0, z1) => kesitler(dis.map((p, i) => [[p[0], p[1], z0(p)], [p[0], p[1], z1(p)], [ic[i][0], ic[i][1], z1(p)], [ic[i][0], ic[i][1], z0(p)]]), { dongu: true, kapak: false, kirik: 30 })
    this.ekle('yanlik', ag(yanUv(serit(yh, yi, () => 0, p => yanZ(p[1])), yh), M.akcaagac({ a: R.a, b: R.b, ara: 9 * k ** .8, uv: true, yon: 'y', guc: .95, vernik: null })), { sira: .5, kabuk: true, uc: [o.bel, o.L * .49, yz * .5] })
    // --- iç takozlar ve astarlar
    const hm = M.hamLadin({ kay: 40 }), icK = kaydir(yi, .15)
    const tak = []
    const takoz = q => { if (!q) return; const g = uzat(q, yanZ(q[0][1]) - .6, { kirik: 30 }); g.translate(0, 0, .3); tak.push(g) }
    const hs2 = ornekle(hat, 1.8 * k), d0 = 3 * k ** .7 + 1.15 * k ** .6, icHat = d => kaydir(hs2, d).filter(p => icinde(hs2, p[0], p[1]) && uzaklik(hs2, p[0], p[1]) > d * .97), ick2 = icHat(d0 + .3 * k); const kosePoly = (sx, y0, y1, xs) => { const q = ick2.filter(p => p[0] * sx > 0 && p[1] > y0 * k && p[1] < y1 * k && Math.abs(p[0]) > xs); return q }
    for (const s of [1, -1]) { takoz(kosePoly(s, 113, 137, o.bel + (o.alt - o.bel) * .42)); takoz(kosePoly(s, 204, 228, o.bel + (o.ust - o.bel) * .42)) }
    const uc1 = icK.filter(p => p[1] < 40 * k && Math.abs(p[0]) < 24 * k), uc2 = icK.filter(p => p[1] > o.L * .8 && Math.abs(p[0]) < 26 * k ** .9)
    const bt = q => { q = q.slice().sort((a, b) => a[0] - b[0]); const alt = q[0][1] < o.L / 2, y = alt ? Math.max(...q.map(p => p[1])) + 13 * k : Math.min(...q.map(p => p[1])) - 14 * k; return [...q, [q[q.length - 1][0], y], [q[0][0], y]] }
    takoz(bt(uc1)); takoz(bt(uc2))
    this.ekle('takoz', ag(birlestir(tak), hm), { sira: .5, ic: true, uc: [0, 14 * k, yz * .5] })
    const ah = 7 * k ** .7, ad1 = icHat(d0 + .1), ad2 = icHat(d0 + 2.1 * k ** .6), astar = (z) => { const g = uzat(ad1, ah, { delik: [ad2], kirik: 30 }), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + z(P.getY(i))); return g }
    this.ekle('astar', ag(birlestir(astar(() => .2), astar(y => yanZ(y) - ah - .2)), M.hamLadin({ kay: 80, a: '#e3c490' })), { sira: .5, ic: true, uc: [-o.alt * .93, o.L * .2, yz - 4 * k] })
    // --- bas balkonu
    { const K = [], y0 = o.L * .12, y1 = o.L * .885, w = 2.8 * k ** .75; for (let i = 0; i <= 40; i++) { const t = i / 40, y = lerp(y0, y1, t), x = -lerp(19, 13.5, t) * k * o.fk ** .2, h = (1.6 + 10.5 * Math.pow(Math.sin(Math.PI * clamp(t * .96 + .03)), 1.2)) * k ** .85, zt = q => yanZ(y) + icY(q, y, 60 * k); K.push([[x - w, y, zt(x - w)], [x + w, y, zt(x + w)], [x + w * .9, y, zt(x) - h * .8], [x + w * .4, y, zt(x) - h], [x - w * .4, y, zt(x) - h], [x - w * .9, y, zt(x) - h * .8]]) } this.ekle('bas-balkonu', ag(kesitler(K, { kirik: 50 }), M.hamLadin({ kay: 20 })), { sok: [0, 0, 52 * k], sira: .4, ic: true, uc: [-16 * k, o.L * .42, yanZ(o.L * .42) - 2] }) }
    // --- can direği
    { const x = 20.5 * o.ks * .98, y = o.kopru - 6 * k, z0 = -icY(x, y, 60 * k), z1 = yanZ(y) + icY(x, y, 60 * k), r = 3.05 * k ** .85; this.canDiregi = [x, y, z0, z1]; this.ekle('can-diregi', ag(silindir(r, z1 - z0, 'z', x, y, (z0 + z1) / 2, 28), M.hamLadin({ yon: 'z', kay: 10, a: '#f3ddb2', b: '#c99d5c' })), { sira: .2, ic: true, uc: [x, y, (z0 + z1) / 2] }) }

    // --- tuşe, sap, baş
    const z1 = zK + o.tusY, z2 = yanZ(o.L) + kt + o.ust2 + 9 * o.ks ** .7, eg = (z2 - z1) / (o.L - o.kopru), zc = this.zc = y => z1 + eg * (y - o.kopru), yT = o.usteEsik - o.tuse, tw = y => lerp(o.tuseG[0], o.tuseG[1], clamp((o.usteEsik - y) / o.tuse)) / 2
    const ek = 5.2 * o.ks ** .7, sag = x => o.R - Math.sqrt(o.R * o.R - x * x), dz = y => zc(y) - sag(tw(y)) - ek; this.tw = tw; this.sag = sag
    { const K = []; for (let i = 0; i <= 30; i++) { const y = lerp(o.usteEsik, yT, i / 30), w = tw(y), s = [], oyuk = y < o.L - 6 * k ? smooth(o.L - 6 * k, o.L - 30 * k, y) * ek * .75 : 0; for (let j = 0; j <= 16; j++) { const x = lerp(w - .5, -w + .5, j / 16); s.push([x, y, zc(y) - sag(x)]) } s.push([-w, y, dz(y) + ek - .6], [-w, y, dz(y) + .4], [-w + .6, y, dz(y)]); for (let j = 0; j <= 6; j++) { const u = lerp(-1, 1, j / 6), x = u * (w - 3 * o.ks ** .5); s.push([x, y, dz(y) + oyuk * (1 - u * u) ** .6]) } s.push([w - .6, y, dz(y)], [w, y, dz(y) + .4], [w, y, dz(y) + ek - .6]); K.push(s) } this.ekle('tuse', ag(kesitler(K, { kirik: 32 }), M.abanoz()), { sok: [0, 25 * k, 150 * k], sira: .2, uc: [0, lerp(yT, o.usteEsik, .35), zc(lerp(yT, o.usteEsik, .35))] }) }
    const hs = o.hs, bas = kafa(o, hs), Mb = new THREE.Matrix4().makeRotationX(eg - .03).setPosition(0, o.usteEsik, dz(o.usteEsik)); this.Mb = Mb
    { const K = [], n = 46; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(o.usteEsik + 1 * hs, o.L - 5 * k, t), w = tw(Math.min(y, o.usteEsik)), top = dz(y), d0 = lerp(11.6, 13.6, clamp((o.usteEsik - y) / (o.usteEsik - o.L))) * o.ks ** .82, R2 = 24 * k ** .85, u = clamp((o.L + 1.5 * k + R2 - y) / R2), dip = u > 0 ? lerp(top - d0, -kt * .1, 1 - Math.sqrt(1 - u * u)) : top - d0, h = top - dip, q = smooth(0, 1, u), s = []; for (let j = 0; j <= 22; j++) { const a = j / 22 * Math.PI, e = lerp(1, .42, q), cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, sn = Math.sin(a) ** lerp(1, .5, q); s.push([lerp(w, db, q * sn) * cx, y, top - h * sn]) } K.push(s) } const sg = kesitler(K, { kirik: 50 }), bg = bas.geo.clone().applyMatrix4(Mb); this.ekle('sap', ag(sg, mAk({ a: '#d79a56', b: '#a3622a', cila: .5, puruz: .5, vernik: null })), { sok: [0, 70 * k, 40 * k], sira: .3, uc: [0, lerp(o.L, o.usteEsik, .45), dz(lerp(o.L, o.usteEsik, .45)) - 13 * o.ks ** .8] }); this.ekle('salyangoz', ag(bg, mAk({ ara: 7 * hs ** .5, guc: .8, vernik: null })), { sok: [0, 125 * k, 40 * k], sira: .3, uc: V(...bas.goz).applyMatrix4(Mb).toArray() }) }
    // üst eşik
    { const w = o.tuseG[0] / 2, K = []; for (const [dy, dzz] of [[0, 0], [0, .9 * o.ks], [1.2 * o.ks, 1.3 * o.ks], [3.6 * o.ks, .5 * o.ks], [4.6 * o.ks, -1.5 * o.ks], [4.6 * o.ks, -ek]]) { K.push([]); for (let j = 0; j <= 12; j++) { const x = lerp(w, -w, j / 12); K[K.length - 1].push([x, o.usteEsik + dy, zc(o.usteEsik) - sag(x) + dzz]) } } const alt = K[0].map(p => [p[0], p[1], dz(o.usteEsik)]), alt2 = K[5].map(p => [p[0], p[1], dz(o.usteEsik)]); this.ekle('ust-esik', ag(kesitler([alt, ...K, alt2, alt].map(r => [...r, ...r.slice().reverse().map(p => [p[0], p[1], p[2] - .01])]), { kirik: 30, kapak: false }), M.abanoz({ b: '#3a2a20' })), { sok: [0, 40 * k, 165 * k], sira: .15, uc: [w * .5, o.usteEsik + 2 * o.ks, zc(o.usteEsik) + o.ks] }) }

    // --- köprü
    const s = o.ks * (o.bas ? o.kh / 33.5 / o.ks : 1), sx = o.ks, sz = o.kh / 33.5
    const tepe = x => (34 - (42 - Math.sqrt(42 * 42 - x * x))) // keman ölçüsünde
    const yb = x => (on(x * sx, o.kopru) - zK) / sz
    const kopruYarim = [...bezier([[[0, 9.6], [5, 9.6], [8.6, 7.4], [9.2, 3.2]]], 10), [9.4, yb(9.4)], ...[12, 15, 18, 20.8].map(x => [x, yb(x)]), [21, yb(21) + 1.3], ...bezier([[[21, yb(21) + 1.3], [18.4, 1.6], [15.2, 2.4], [14, 5.4]], [[14, 5.4], [13.2, 8.2], [13.6, 10.4], [17.2, 12]], [[17.2, 12], [19.8, 13.1], [19.6, 15.4], [16.8, 15.1]], [[16.8, 15.1], [13.4, 14.2], [10.6, 13.8], [10.4, 16.8]], [[10.4, 16.8], [10.6, 19.8], [14, 19.4], [16.6, 18.4]], [[16.6, 18.4], [19.6, 17.6], [20.6, 20.4], [19.9, 23.4]], [[19.9, 23.4], [19.4, 26], [19.3, 27.4], [19.2, tepe(19.2)]]], 9).slice(1), ...Array.from({ length: 12 }, (_, i) => { const x = 19.2 * (1 - (i + 1) / 12); return [x, tepe(x)] })]
    const kalp = aynala(bezier([[[0, 15.4], [1.2, 17.2], [4.9, 19], [4.6, 21.6]], [[4.6, 21.6], [4.3, 24.2], [.8, 24], [0, 21.6]]], 10))
    { let g = uzat(aynala(kopruYarim).map(p => [p[0] * sx, p[1] * sz]), 4.4 * o.ks ** .85, { delik: [kalp.map(p => [p[0] * sx, p[1] * sz])], pah: .28 * o.ks, kirik: 28 }); g.translate(0, 0, -2.2 * o.ks ** .85); g.rotateX(Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * lerp(1, .36, clamp(P.getZ(i) / o.kh))); g.translate(0, o.kopru, zK + .05); this.ekle('kopru', ag(g, M.hamAkcaagac({ yon: 'x', a: '#ecc88e', b: '#b98548', ara: 7, puruz: .55, cila: .15, guc: .35 })), { sok: [0, 0, 165 * k], sira: .1, uc: [14 * sx, o.kopru, zK + o.kh * .75] }) }
    const ktY = i => { const x = (i - 1.5) * o.telA[1]; return [x, o.kopru, zK + sz * tepe(x / sx) + o.telR[i] * .4] }
    // --- kuyruk
    const ky1 = o.kopru - 56 * k ** .95, ky0 = ky1 - o.kuyruk, kz1 = zK + o.kh - 17.5 * o.ks, kz0 = yanZ(0) + kt + 5.5 * o.ks, kzc = y => lerp(kz0, kz1, (y - ky0) / o.kuyruk)
    { const K = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = lerp(ky0, ky1, t), w = lerp(10.5, 21, t ** 1.15) * o.ks ** .97, r = lerp(14, 26, t) * o.ks, e = Math.min(t * 24, (1 - t) * 24, 1), s = [], c = y2 => kzc(y); for (let j = 0; j <= 14; j++) { const x = lerp(w, -w, j / 14) * lerp(.93, 1, e); s.push([x, y, c() - (r - Math.sqrt(Math.max(0, r * r - x * x))) - (1 - e) * .8 * o.ks]) } const ic = s.map(p => [p[0] * .9, p[1], p[2] - 3.4 * o.ks ** .8]).reverse(); K.push([...s, ...ic]) } const kg = kesitler(K, { kirik: 30 }), kb = kutu(33 * o.ks, 1.6 * o.ks, 1.8 * o.ks, .6 * o.ks, 0, ky1 - 13 * o.ks, kzc(ky1 - 13 * o.ks) - 2.2 * o.ks); const yuv = []; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 9.6 * o.ks, y = ky1 - 20 * o.ks, z = kzc(y) - (26 - Math.sqrt(26 * 26 - (x / o.ks) ** 2)) * o.ks; yuv.push(silindir(1.9 * o.ks, .4 * o.ks, 'z', x, y, z + .1 * o.ks), kutu(1.5 * o.ks, 11 * o.ks, .4 * o.ks, 0, x, y + 6 * o.ks, z + .12 * o.ks)) } const kg2 = [ag(kg, M.abanoz()), ag(birlestir(yuv), new THREE.MeshStandardMaterial({ color: '#020202', roughness: 1 })), ag(birlestir(kesitler([ky1 - 9.5 * o.ks, ky1 - 8 * o.ks].map(y => { const w = 20.4 * o.ks, r = 26 * o.ks, a = [], b = []; for (let j = 0; j <= 14; j++) { const x = lerp(w, -w, j / 14), z = kzc(y) - (r - Math.sqrt(r * r - x * x)); a.push([x, y, z + 1.3 * o.ks]); b.push([x, y, z - .5 * o.ks]) } return [...a, ...b.reverse()] }))), M.kemik({ color: '#1a1512' }))]
      const mN = M.nikel(), im = []; const ince = o.bas ? [] : id === 'keman' ? [3] : id === 'viyola' ? [3] : [0, 1, 2, 3]; for (const i of ince) { const x = (i - 1.5) * 9.6 * o.ks, y = ky1 - 21 * o.ks, z = kzc(y) - (26 - Math.sqrt(26 * 26 - (x / o.ks) ** 2)) * o.ks, q = o.ks ** .8; im.push(torna([[0, 0], [2.1 * q, 0], [2.4 * q, .5 * q], [2.4 * q, 2.6 * q], [2 * q, 3.2 * q], [1.1 * q, 3.2 * q], [1.1 * q, 6 * q], [0, 6 * q]].map(p => [p[0], 6 * q - p[1]]).reverse(), { eksen: 'z', dilim: 20 }).translate(x, y, z), kutu(2.6 * q, 13 * q, 1.4 * q, .5 * q, x, y + 7 * q, z + 1.6 * q)) } if (im.length) this.ekle('ince-akort', ag(birlestir(im), mN), { sok: [0, -40 * k, 215 * k], sira: .05, uc: [(ince[ince.length - 1] - 1.5) * 9.6 * o.ks, ky1 - 21 * o.ks, kzc(ky1 - 21 * o.ks) + 5 * o.ks] })
      this.ekle('kuyruk', kg2, { sok: [0, -40 * k, 185 * k], sira: .08, uc: [0, lerp(ky0, ky1, .4), kzc(lerp(ky0, ky1, .4))] }) }
    // kuyruk bağı, alt eşik, düğme ya da pik
    const pz = yz * .5, dug = 7 * k ** .55
    { const g = []; for (const q of [-1, 1]) g.push(boru([[q * 4 * o.ks, ky0 + 12 * o.ks, kzc(ky0 + 12 * o.ks) - 4 * o.ks], [q * 4 * o.ks, ky0, kz0 - 3 * o.ks], [q * 4 * o.ks, 3 * k, yanZ(0) + kt + 1.4 * k], [q * 4.2 * o.ks, -1.6 * k, yanZ(0) + kt - 2.5 * k], [q * 3.6 * o.ks, -3.4 * k, pz + dug * 2], [q * dug * .62, -4 * k, pz]], 1.05 * o.ks ** .8, { kenar: 8 })); this.ekle('kuyruk-bagi', ag(birlestir(g), M.kaucuk({ color: '#1b1713', roughness: .5 })), { sok: [0, -55 * k, 120 * k], sira: .08, uc: [4 * o.ks, -2 * k, yz * .8] }) }
    this.ekle('alt-esik', ag(kutu(34 * k ** .8, 7.5 * k, 6.4 * k ** .8, 1.4 * k ** .6, 0, 2.2 * k, yanZ(0) + kt - 1.2 * k), M.abanoz()), { sok: [0, -35 * k, 110 * k], sira: .3, uc: [12 * k, 1 * k, yanZ(0) + kt + 2 * k] })
    if (!o.pik) this.ekle('dugme', ag(torna([[0, -9.6], [5.6, -9.4], [7, -8], [7.2, -6.4], [6, -4.8], [4.6, -3.8], [4.2, -2.6], [5.4, -1.8], [5.4, .2], [3.8, .4], [3.5, 14], [0, 14]].map(p => [p[0] * k, p[1] * k])).translate(0, 0, pz), M.abanoz()), { sok: [0, -80 * k, 0], sira: .3, uc: [0, -9 * k, pz] })
    else { const g = torna([[0, -34], [6, -34], [9, -31], [9, -22], [12.5, -18], [15, -8], [15.5, 0], [12, .4], [11, 40], [0, 40]].map(p => [p[0] * (o.bas ? 1.5 : 1), p[1] * (o.bas ? 1.5 : 1)])).translate(0, 0, pz), q = o.bas ? 1.5 : 1, r = torna([[0, -o.pik], [.6, -o.pik], [4 * q, -o.pik + 16], [4 * q, -o.pik + 18], [4 * q, 90], [0, 90]]).translate(0, 0, pz), tp = torna([[0, -o.pik - 3], [7 * q, -o.pik - 2], [9 * q, -o.pik + 4], [7 * q, -o.pik + 22], [4.4 * q, -o.pik + 26], [4.2 * q, -o.pik + 26]]).translate(0, 0, pz); this.pik = [ag(r, M.celik()), ag(tp, M.kaucuk())]; this.ekle('pik', [ag(g, M.abanoz()), ag(silindir(2.2 * q, 12 * q, 'x', 12 * q, -26 * q, pz), M.nikel()), ...this.pik], { sok: [0, -90 * k, 0], sira: .3, uc: [0, -o.pik * .5, pz] }) }

    // --- burgular
    const bu = [12, 40, 51.5, 23.5], yonB = [-1, -1, 1, 1], hw = u => bas.hw(u), burgu = []; this.burguUc = []
    for (let i = 0; i < 4; i++) {
      const u = bu[i] * hs, w = bas.orta(bu[i]) * hs, sd = yonB[i], x0 = hw(bu[i]) * hs, r = 3.4 * hs ** (o.bas ? .7 : .9), g = []; this.burguUc.push(V((i - 1.5) * 1.6 * hs, u, w).applyMatrix4(Mb).toArray())
      if (o.bas) {
        // kontrbas: sonsuz dişli mekanik burgu
        const rg = 15.5, zz = w; const di = []; for (let q = 0; q < 26; q++) { const a = q / 26 * Math.PI * 2; di.push([Math.cos(a) * (rg + 1.6), Math.sin(a) * (rg + 1.6)], [Math.cos(a + .09) * (rg + 1.4), Math.sin(a + .09) * (rg + 1.4)], [Math.cos(a + .13) * (rg - .6), Math.sin(a + .13) * (rg - .6)], [Math.cos(a + .21) * (rg - .6), Math.sin(a + .21) * (rg - .6)]) }
        const dl = Array.from({ length: 5 }, (_, q) => elips(Math.cos(q / 5 * 6.283) * 8.6, Math.sin(q / 5 * 6.283) * 8.6, 2.7, 2.7, 12)); const dg = uzat(di, 4, { delik: dl, pah: .4 }); dg.rotateY(Math.PI / 2); dg.translate(sd > 0 ? x0 + 4 : -x0 - 8, u, zz); g.push(dg)
        g.push(kutu(2.4, 46, 40, 1, sd * (x0 + 1.4), u + 2, zz), silindir(r, 2 * x0 + 14, 'x', sd * 2, u, zz)); const yk = zz - rg - 4.5, hel = []; for (let q = 0; q <= 60; q++) { const a = q / 60 * Math.PI * 2 * 5; hel.push([sd * (x0 + 6) + Math.cos(a) * 3.4, u - 9 + q / 60 * 18, yk + Math.sin(a) * 3.4]) } g.push(boru(hel, 1.1, { kenar: 6, n: 90 }), silindir(2.8, 27, 'y', sd * (x0 + 6), u, yk))
        const sap2 = silindir(2.6, 46, 'x', sd * (x0 + 30), u + 13, yk); g.push(kutu(9, 7, 9, 2, sd * (x0 + 6), u + 13, yk), sap2); const kn = levha({ hat: elips(0, 0, 21, 15, 40), ust: (x, y, d) => 1.4 + 1.6 * Math.min(1, d / 3), alt: (x, y, d) => -1.4 - 1.6 * Math.min(1, d / 3), adim: 3, sinir: 1.5 }); kn.rotateX(i * .5 + .3); kn.translate(sd * (x0 + 66), u + 13, yk); g.push(kn)
        burgu.push(ag(birlestir(g).applyMatrix4(Mb), M.pirinc({ roughness: .3, color: '#d9a94f' })))
      } else {
        const pr = [[0, -x0 - 3 * hs], [r * .72, -x0 - 2.6 * hs], [r * .76, -x0], [r, x0], [r * 1.04, x0 + 4.4 * hs], [r * 1.5, x0 + 5 * hs], [r * 1.62, x0 + 6 * hs], [r * 1.5, x0 + 7 * hs], [r * 1.02, x0 + 7.8 * hs], [r * .92, x0 + 10 * hs], [r * 1.2, x0 + 13 * hs], [r * 1.1, x0 + 15 * hs], [0, x0 + 15 * hs]]
        g.push(torna(pr, { eksen: 'x', dilim: 24 })); const bl = levha({ hat: [...Array(48)].map((_, q) => { const a = q / 48 * 6.283; return [Math.cos(a) * 10.4 * hs * (1 + .05 * Math.cos(2 * a)), Math.sin(a) * 8.2 * hs * (1 - .06 * Math.cos(a) * 2)] }), ust: (x, y, d) => hs * (1.7 * Math.sqrt(Math.min(1, d / (2.2 * hs))) + .5 + 1.5 * smooth(6, -9, x / hs) - .5 * smooth(2, 7, d / hs)), alt: (x, y, d) => -hs * (1.7 * Math.sqrt(Math.min(1, d / (2.2 * hs))) + .5 + 1.5 * smooth(6, -9, x / hs) - .5 * smooth(2, 7, d / hs)), adim: 2.2 * hs, sinir: 1.2 * hs, halka: [.3 * hs, .8 * hs, 1.5 * hs] }); bl.translate(x0 + 22 * hs, 0, 0); g.push(bl); g.push(kure(1.5 * hs, x0 + 33 * hs, 0, 0, 12))
        const b = birlestir(g); b.rotateX([.5, -.35, .9, .15][i]); if (sd < 0) b.rotateY(Math.PI); b.translate(0, u, w); burgu.push(ag(b.applyMatrix4(Mb), M.abanoz({ yon: 'x' })))
      }
    }
    const gb = this.burgular = burgu
    this.ekle('burgu', gb, { sok: [0, 125 * k, 40 * k], sira: .3, uc: V(hw(23.5) * hs + 22 * hs, 23.5 * hs, bas.orta(23.5) * hs).applyMatrix4(Mb).toArray() })
    gb.forEach((m, i) => { m.userData.sokX = yonB[i] * 55 * hs })

    // --- teller
    const tm = [], esik = i => { const x = (i - 1.5) * o.telA[0]; return [x, o.usteEsik + 1.2 * o.ks, zc(o.usteEsik) - sag(x) + 1.2 * o.ks + o.telR[i] * .4] }; this.telUc = []
    for (let i = 0; i < 4; i++) {
      const B = ktY(i), N = esik(i), xk = (i - 1.5) * 9.6 * o.ks, yk = ky1 - 19 * o.ks, kzz = kzc(ky1 - 8.7 * o.ks) - (26 - Math.sqrt(26 * 26 - (xk / o.ks) ** 2)) * o.ks + 1.5 * o.ks, S = [xk, ky1 - 8.7 * o.ks, kzz], S0 = [xk, yk, kzz - 1.4 * o.ks], P2 = this.burguUc[i], rb = 3.1 * hs ** (o.bas ? .7 : .9), Pd = [P2[0], P2[1] - rb * .5, P2[2] + rb * .9]
      const yol = [S0, S, B, N, Pd], l = yol.slice(1).map((p, j) => Math.hypot(p[0] - yol[j][0], p[1] - yol[j][1], p[2] - yol[j][2])), T = l.reduce((a, b) => a + b, 0), a = (l[0] + l[1]) / T, b = (l[0] + l[1] + l[2]) / T
      const t = tel(yol, o.telR[i], i === 3 && !o.bas ? M.celik({ roughness: .2 }) : M.sarimTel(), { serbest: [a, b] }); t.userData.telNo = i; tm.push(t); this.telUc.push([B, N])
      const sr = []; for (let q = 0; q <= 60; q++) { const a = q / 60 * Math.PI * 2 * 4.5; sr.push(V(P2[0] + (q / 60 - .3) * 7 * o.telR[i] * (yonB[i]), 0, 0).add(V(0, Math.cos(a + 2) * (rb + o.telR[i]), Math.sin(a + 2) * (rb + o.telR[i]))).add(V(0, P2[1], P2[2]))) } tm.push(ag(boru(sr, o.telR[i] * .9, { kenar: 6, n: 110 }), i === 3 ? M.celik() : M.sarimTel()))
    }
    this.teller = tm.filter(m => m.userData.tel); this.ekle('teller', tm, { sok: [0, 0, 240 * k], sira: 0, uc: [this.telUc[3][0][0] * .8 + this.telUc[3][1][0] * .2, lerp(o.kopru, o.usteEsik, .2), lerp(ktY(3)[2], esik(3)[2], .2)] })

    // --- çenelik
    if (o.cene) {
      const cx = -47 * k, cy = 34 * k, ch = egri([[-50, 4], [-30, -20], [0, -25], [32, -22], [40, 0], [30, 22], [0, 29], [-34, 26]].map(p => [p[0] * k + cx, p[1] * k + cy]), 90, true), zt = (x, y) => yanZ(0) + kt + 12 * k + 8 * k * smooth(30, -46, (x - cx) / k) * .5
      const g = levha({ hat: ch, ust: (x, y, d) => zt(x, y) + 5.5 * k - 2.6 * k * (1 - Math.sqrt(Math.min(1, d / (2.6 * k)) * (2 - Math.min(1, d / (2.6 * k))))) - 6.2 * k * smooth(2 * k, 22 * k, d), alt: (x, y, d) => zt(x, y) - 3 * k * Math.sqrt(Math.min(1, d / (4 * k))) - 2.6 * k * smooth(2 * k, 22 * k, d), adim: 4 * k, sinir: 1.8 * k, halka: [.4, 1, 1.8, 2.8, 4].map(v => v * k) })
      const ayak = kutu(40 * k, 9 * k, 13 * k, 2.5 * k, cx + 8 * k, 6.5 * k, yanZ(0) + kt + 5.8 * k), mt = []; for (const x of [-52, -28]) { mt.push(silindir(2.1 * k, yz + 16 * k, 'z', x * k, -5.4 * k + ((x * k) ** 2) / (o.alt * 3.1), yz / 2 + 3 * k), torna([[0, -7], [2.9, -7], [3.3, -6.4], [3.3, 6.4], [2.9, 7], [0, 7]].map(p => [p[0] * k, p[1] * k]), { eksen: 'z' }).translate(x * k, -5.4 * k + ((x * k) ** 2) / (o.alt * 3.1), yz * .5)) } mt.push(kutu(38 * k, 9 * k, 2.4 * k, 1 * k, -40 * k, 0, -kt - 1.8 * k), kutu(38 * k, 7 * k, 3 * k, 1.2 * k, -40 * k, -1.5 * k, yanZ(0) + kt + 9 * k))
      this.ekle('cenelik', [ag(birlestir(g, ayak), M.abanoz({ cila: .45, parlak: .22 })), ag(birlestir(mt), M.nikel())], { sok: [-60 * k, -45 * k, 130 * k], sira: .05, uc: [cx - 10 * k, cy, zt(cx, cy) + 2 * k] })
    }
    // --- etiket: sol f deliğinden görünür
    { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#ead9b0'; x.fillRect(0, 0, 512, 288); x.strokeStyle = '#3a2412'; x.lineWidth = 5; x.strokeRect(16, 16, 480, 256); x.lineWidth = 1.5; x.strokeRect(26, 26, 460, 236); x.fillStyle = '#2a180b'; x.textAlign = 'center'; x.font = '600 46px "Roboto Serif",Georgia,serif'; x.fillText('Can Direği', 256, 108); x.font = '26px "Roboto Serif",Georgia,serif'; x.fillText('çalgı anatomisi atölyesi', 256, 156); x.font = 'italic 30px "Roboto Serif",Georgia,serif'; x.fillText('İstanbul, 2026', 256, 212); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8
      const g = new THREE.PlaneGeometry(62 * k ** .7, 35 * k ** .7, 8, 6), P = g.attributes.position, ex = -52 * o.fk, ey = o.kopru - 52 * k; for (let i = 0; i < P.count; i++) { const X = P.getX(i) + ex, Y = P.getY(i) + ey; P.setXYZ(i, X, Y, -icY(X, Y, 60 * k) + .4) } g.computeVertexNormals(); this.ekle('etiket', ag(g, new THREE.MeshStandardMaterial({ map: tx, roughness: .95 })), { sok: [0, 0, -105 * k], sira: .45, ic: true, uc: [ex, ey, -kemer(ex, ey) + 2] }) }
    this.yayKur(); this.zK = zK; this.kt = kt
  }

  yayKur() {
    const o = this.o, q = o.ys, B = o.yay, g = this.yay = new THREE.Group(), y0 = 38 * q, y1 = B - 14 * q
    // çubuk: y 0..B ; kıl z=0 düzleminde ; çubuk z>0
    const zc = t => (17.5 - 11.5 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** .9 + 5 * smooth(.86, 1, t)) * q
    const yol = []; for (let i = 0; i <= 40; i++) yol.push([0, lerp(0, B - 6 * q, i / 40), zc(i / 40)])
    const ks = yol.map((p, i) => { const r = lerp(4.35, 2.75, (i / 40) ** 1.2) * q; return elips(0, 0, r, r, 16, Math.PI / 8).map(e => [e[0], p[1], p[2] + e[1]]) })
    const cub = kesitler(ks, { kirik: 60 }), zb = zc(1)
    const bs = [[-9, zb + 3], [3, zb + 3.2], [7.5, zb + 1], [10, zb - 6], [11.6, 1.6], [12.4, .2], [-10.5, .2], [-10.8, 1.6], [-7.6, 3.6], [-6.4, zb - 9], [-9, zb - 3]].map(p => [p[0] * q + B - 6 * q, p[1] * (p[1] > 6 ? 1 : q)])
    const b2 = uzat(egri(bs, 70, true), 9 * q, { pah: 1.6 * q, pahSeg: 3, kirik: 45 }); b2.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, -4.5 * q, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1))
    const uc = kutu(9.4 * q, 24 * q, 1.5 * q, .6 * q, 0, B - 5 * q, -.4 * q)
    const mP = M.gulagaci({ a: '#7a2f12', b: '#3c1206', ara: 5, cila: .9 }), ek = (id, m, op) => { const p = this.ekle(id, m, op); this.yay.add(p.grup) }
    const srg = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 26, y = lerp(56, 118, i / 240) * q, t = y / (B - 6 * q), r = 4.6 * q; srg.push([Math.cos(a) * r, y, zc(t) + Math.sin(a) * r]) }
    ek('yay-cubuk', [ag(birlestir(cub, b2), mP), ag(uc, M.fildisi()), ag(boru(srg, .8 * q, { kenar: 6, n: 520 }), M.gumus({ roughness: .3 })), ag(boru([[0, 40 * q, zc(.05)], [0, 57 * q, zc(.075)]], 5.2 * q, { kenar: 16 }), M.deri('#1c1310'))], { sok: [0, 0, 60 * q], sira: 0, uc: [0, B * .5, zc(.5)] })
    // kıl
    const kw = 5 * q, K = []; for (let i = 0; i <= 24; i++) { const y = lerp(y0, y1 - 3 * q, i / 24); K.push([[kw, y, .5], [-kw, y, .5], [-kw, y, -.5], [kw, y, -.5]]) }
    const kg = kesitler(K, { kirik: 30 }); ek('yay-kil', ag(kg, kilMalzeme()), { sira: 0, uc: [0, B * .62, 0] })
    // topuk
    const th = [[-4, 13.2], [46, 12.6], [46.5, 11], [43, 9.5], [40.5, 6], [42, 2.4], [45, .8], [45, -.8], [-3, -.8], [-5.4, 1], [-5.8, 11.6]].map(p => [p[0] * q, p[1] * q]), tg = uzat(th, 12.5 * q, { pah: 1.1 * q, pahSeg: 3, kirik: 35 }); tg.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, -6.25 * q, 1, 0, 0, -2 * q, 0, 1, 0, 0, 0, 0, 0, 1))
    const goz = []; for (const s of [1, -1]) goz.push(silindir(2.9 * q, .5, 'x', s * 6.3 * q, 17 * q, 6.2 * q)); const gm = goz.map((x, i) => silindir(3.7 * q, .4, 'x', (i ? -1 : 1) * 6.25 * q, 17 * q, 6.2 * q))
    const yzk = torna([[6.7, 0], [7.1, .5], [7.1, 8.6], [6.7, 9.2], [6, 9.2]].map(p => [p[0] * q, p[1] * q])); yzk.scale(1, 1, .38); yzk.translate(0, 35 * q, 1 * q)
    ek('yay-topuk', [ag(tg, M.abanoz({ cila: .6, parlak: .15 })), ag(birlestir(goz), M.sedef()), ag(birlestir(gm, yzk), M.gumus())], { sok: [0, -20 * q, -40 * q], sira: 0, uc: [6 * q, 17 * q, 6 * q] })
    const vd = torna([[0, -15], [2.8, -15], [3.7, -14.4], [3.9, -10.6], [3.7, -10.2], [3.7, -6.2], [3.9, -5.8], [4, -1], [3.6, -.4], [0, -.4]].map(p => [p[0] * q, p[1] * q]), { dilim: 8, kirik: 20 }).translate(0, 0, zc(0)); ek('yay-vida', [ag(vd, M.gumus()), ag(torna([[4.05, -10.2], [4.05, -6.2], [0, -6.2]].map(p => [p[0] * q, p[1] * q]).reverse(), { dilim: 8, kirik: 20 }).translate(0, 0, zc(0)), M.abanoz())], { sok: [0, -70 * q, 0], sira: 0, uc: [0, -12 * q, zc(0)] })
    this.kok.add(g); this.yayBekle = { p: V(o.alt * 1.0 + 62 * this.k ** .6, o.L * .5 - B * .35, o.yan[0] * .6), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2 + .5, 0)) }
    g.position.copy(this.yayBekle.p); g.quaternion.copy(this.yayBekle.q); this._yayT = 0; this._yon = 1; this._it = .3; this._son = -9
  }

  /** nota: { tel: 0..3, midi, sure } */
  cal(n) {
    const i = n.tel ?? this.telSec(n.midi), t = this.teller[i]; this._tel = i; this._yayHiz = 1 / Math.max(.5, n.sure * 1.5); this._yon *= -1; this._calKalan = n.sure + .12
    telVur(t, [.9, .8, .7, .6][i] * this.k ** .8, n.sure + .5, true); return i
  }
  /** Sessiz gösterim: yay durmadan çalar */
  sergile(ac, tel = 2) { this._serg = ac; if (!ac) return; if (tel !== this._tel || !(this._calKalan > .3)) this.cal({ tel, sure: 1.6 }) }
  telSec(m) { const a = this.o.notalar; let i = 3; while (i > 0 && a[i] > m) i--; return i }
  guncelle(t, dt) {
    for (const s of this.teller) telYurut(s, t, dt)
    const cal = (this._calKalan = Math.max(-1.2, (this._calKalan ?? -2) - dt)) > -1.1, hedef = cal ? 1 : 0; this._yayT += (hedef - this._yayT) * (1 - Math.exp(-dt * 7)); if (this._yayT < .001) { this._yayT = 0; this.yay.position.copy(this.yayBekle.p); this.yay.quaternion.copy(this.yayBekle.q); return }
    if (this._calKalan > 0) this._it = clamp(this._it + this._yon * dt * (this._yayHiz || .5), .12, .9); if (this._it <= .121) this._yon = 1; if (this._it >= .899) this._yon = -1
    const o = this.o, i = this._tel ?? 2, [B, N] = this.telUc[i], yT = o.usteEsik - o.tuse, y = lerp(o.kopru, yT, .5), u = (y - o.kopru) / (N[1] - o.kopru), c = V(lerp(B[0], N[0], u), y, lerp(B[2], N[2], u) + o.telR[i] + .5)
    this._a = lerp(this._a ?? 0, [.36, .12, -.12, -.36][i], 1 - Math.exp(-dt * 12)); // tel değişince yay eğilir
    const a = this._a, X = V(-Math.cos(a), 0, -Math.sin(a)), Z = V(-Math.sin(a), 0, Math.cos(a)), Y = X; const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z), Q = new THREE.Quaternion().setFromRotationMatrix(m), P = c.clone().addScaledVector(Y, -lerp(60, o.yay - 40, this._it))
    const e = this._yayT, ee = e * e * (3 - 2 * e); this.yay.position.lerpVectors(this.yayBekle.p, P, ee); this.yay.position.z += Math.sin(ee * Math.PI) * 60 * this.k; this.yay.quaternion.slerpQuaternions(this.yayBekle.q, Q, ee)
  }
  sok(t) { const d = t !== this._t; super.sok(t); if (d) { const e = smooth(.3, 1, t); this.burgular.forEach(m => m.position.x = m.userData.sokX * e) } }
}

function yanUv(g, hat) { // yanlıkta alev çizgileri dik dursun: uv.y = çevre boyu, uv.x = z
  const L = [0]; for (let i = 1; i < hat.length; i++) L.push(L[i - 1] + Math.hypot(hat[i][0] - hat[i - 1][0], hat[i][1] - hat[i - 1][1])); const P = g.attributes.position, U = g.attributes.uv, N = hat.length
  // en yakın hat noktası (ızgara ile)
  const h = 12, map = new Map(); hat.forEach((p, i) => { const k = Math.round(p[0] / h) + ',' + Math.round(p[1] / h); (map.get(k) || map.set(k, []).get(k)).push(i) })
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), a = Math.round(x / h), b = Math.round(y / h); let m = 1e9, mi = 0; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const j of map.get((a + p) + ',' + (b + q)) || []) { const d = (hat[j][0] - x) ** 2 + (hat[j][1] - y) ** 2; if (d < m) { m = d; mi = j } } U.setXY(i, P.getZ(i), L[mi]) }
  return g
}
function kilMalzeme() { const m = M.kil(); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKl=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKl;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat kx=vKl.x*9.; float kf=clamp(1.-fwidth(kx)*.7,0.,1.); diffuseColor.rgb*=1.-.38*kf*smoothstep(.55,.95,abs(fract(kx+sin(vKl.y*.02)*.3)*2.-1.));') }; m.customProgramCacheKey = () => 'kil'; return m }

/** Baş: burgu kutusu ve salyangoz tek gövde. Yerel eksen: u=yukarı (y), w=ön (z). Keman ölçüsünde kurulup hs ile büyütülür. */
function kafa(o, hs) {
  const Cu = 80, Cw = -9, r0 = 17.6, kk = .0862, r = a => r0 * Math.exp(-kk * a), PI = Math.PI, nk = o.tuseG[0] / 2 / hs
  const Bs = egri([[-1, -11.4 * o.ks ** .82 / hs], [5, -15.2], [16, -19.6], [34, -21.4], [52, -21.6], [66, -23.6], [80, Cw - r(0)]], 40), Fs = egri([[-1, .2], [14, .2], [30, -1.8], [44, -4.6], [54, -7.2], [61, -9.4], [Cu - r(1.5 * PI), Cw - .8]], 30)
  const om = o.pik ? 11.8 : nk, hwS = t => t < .07 ? lerp(nk, om, smooth(-.01, .07, t)) : lerp(om, 7.9, smooth(.07, 1, t)), hwA = a => 7.9 - .7 * smooth(0, 1.2, a) + 13.6 * Math.pow(clamp((a - 1.0) / 13.4), .86)
  const K = [], ns = 44, aSon = 2.36 * 2 * PI, tb = .76
  const ekle = (B, F, hw, oyuk, sp) => { // B arka, F ön/iç nokta
    const du = B[0] - F[0], dw = B[1] - F[1], T = Math.hypot(du, dw), nu = du / T, nw = dw / T, s = [], ol = sp ? 1.5 : 0, pa = Math.min(1.2, T * .15), at = (x, d) => [x * hs, (F[0] + nu * d) * hs, (F[1] + nw * d) * hs]
    const wl = 4.2; // duvar kalınlığı
    for (let j = 0; j <= 18; j++) { const x = lerp(hw - pa, -hw + pa, j / 18), v = Math.abs(x) / (hw - pa); s.push(at(x, T - ol * Math.sin(PI * clamp(v)) ** 1.4 * Math.min(1, hw / 9) * (sp === 2 ? 1 : 1))) }
    const cv = sp ? Math.min(2.6, T * .4) : 0, yan = [[1, pa, 0], [.72, 0, .15], [.45, 0, .7], [.2, 0, 1], [0, 0, 1.05]]
    for (const [q, p, c] of yan) s.push(at(-hw + cv * c, q === 1 ? T - pa : T * q))
    s.push(at(-hw + cv * 1.05 + (oyuk ? wl : wl * .5), 0), at(-hw + wl + oyuk * .6, T * oyuk), at(hw - wl - oyuk * .6, T * oyuk), at(hw - cv * 1.05 - (oyuk ? wl : wl * .5), 0))
    for (const [q, p, c] of yan.slice().reverse()) s.push(at(hw - cv * c, q === 1 ? T - pa : T * q)); K.push(s)
  }
  for (let i = 0; i < ns; i++) { const t = i / ns, b = Bs[Math.round(t * 40)] && interp(Bs, t), f = t < tb ? interp(Fs, t / tb) : (() => { const a = lerp(1.5 * PI, 2 * PI, (t - tb) / (1 - tb)), q = r(a); return [Cu + Math.sin(a) * q, Cw - Math.cos(a) * q] })(); ekle(b, f, hwS(t), .74 * smooth(.0, .05, t) * (1 - smooth(.66, tb, t)), smooth(.1, .5, t) > .5 ? 1 : 0) }
  const na = 150; for (let i = 0; i <= na; i++) { const a = i / na * aSon, p = q => [Cu + Math.sin(a) * q, Cw - Math.cos(a) * q]; ekle(p(r(a)), p(r(a + 2 * PI)), hwA(a), 0, 2) }
  const g = kesitler(K, { kirik: 38 }), re = r(aSon) * 1.02, hE = hwA(aSon) + .3, gz = torna([[0, -hE - .7], [re * .55, -hE - .55], [re * .9, -hE], [re, -hE + .9], [re, hE - .9], [re * .9, hE], [re * .55, hE + .55], [0, hE + .7]].map(p => [p[0] * hs, p[1] * hs]), { eksen: 'x', dilim: 36 }).translate(0, Cu * hs, Cw * hs)
  return { geo: birlestir(g, gz), goz: [(hE + .6) * hs, Cu * hs, Cw * hs], hw: u => hwS(clamp((u + 1) / 81)), orta: u => { const t = clamp((u + 1) / 81), a = interp(Bs, t), b = interp(Fs, clamp((u + 1) / 69)); return lerp(b[1], a[1], .42) } }
}
function interp(P, t) { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)] }
