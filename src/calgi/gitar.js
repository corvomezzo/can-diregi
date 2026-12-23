// Klasik (naylon telli) gitar. Ölçüler milimetre. Gövdenin altı y=0, orta hat x=0, göğüs +z yönünde.
import { THREE, V, lerp, clamp, smooth, bezier, egri, aynala, kaydir, alan, levha, kesitler, boru, torna, kutu, silindir, uzat, birlestir, elips, ornekle, kirikli } from '../kit.js'
import { M } from '../malzeme.js'
import { Calgi, ag, tel, telVur, telYurut } from './parca.js'

const TELBOY = 650, BOY = 487, ESIK = BOY + TELBOY / 2, KOPRU = ESIK - TELBOY - 1 // üst eşik ve köprü eşiği (y)
const YG = 95, TK = 2.5, ZT = YG + TK // yanlığın göğüs kenarı, kapak kalınlığı, göğüs üst yüzü (z)
const DELIK = [0, BOY - 150, 43] // ses deliği: x, y, yarıçap
const KALIN = 6.5, ZF = ZT + KALIN // klavye kalınlığı ve üst yüzü
const PI = Math.PI, NOTA = [40, 45, 50, 55, 59, 64], TELR = [.56, .46, .38, .51, .41, .355]
const FK = 2.2 // kenar şeridinin genişliği
const KAFA = { aci: 15 * PI / 180, y: ESIK + 5, en: 36.5, gec: 20, kal: 20, kap: 2.2, sl: [7, 24.5], mak: [62, 97, 132], mz: -7.5, mr: 5 }

export class Gitar extends Calgi {
  constructor(id = 'gitar') {
    super(id); this.o = { notalar: NOTA }
    const yarim = bezier([
      [[0, 0], [90, 0], [185, 32], [185, 127]],
      [[185, 127], [185, 215], [117.5, 234], [117.5, 299]],
      [[117.5, 299], [117.5, 338], [140, 353], [140, 398]],
      [[140, 398], [140, 454], [84, BOY], [0, BOY]],
    ], 60)
    const hat = ornekle(aynala(yarim), 3); if (alan(hat) < 0) hat.reverse()
    const kapakHat = kaydir(hat, FK), W = genislik(yarim), yUst = x => ustKenar(yarim, Math.abs(x))
    // sırt üst uca doğru incelir: arka kenar z0(y); hafif kubbeler
    const z0 = y => lerp(0, 6, y / BOY)
    const bom = (x, y) => { const u = x / Math.max(1, W(y)); return Math.max(0, 1 - u * u) }
    const kubG = (x, y) => 2.6 * bom(x, y) * smooth(0, 160, y) * (1 - smooth(180, 378, y))
    const kubS = (x, y) => { const v = (y - BOY / 2) / (BOY / 2); return 4 * bom(x, y) * Math.max(0, 1 - v * v * v * v) }
    const on = this.on = (x, y) => ZT + kubG(x, y)
    const mGul = (o = {}) => durul(M.gulagaci({ a: '#7a3722', b: '#260e09', ara: 10, ...o })), mSap = (o = {}) => durul(M.maun({ a: '#b06c3e', b: '#7c4223', ara: 12, cila: .55, puruz: .48, parlak: .25, ...o }))

    // --- göğüs: ladin, ses delikli
    const daire = (r, n = 96) => elips(DELIK[0], DELIK[1], r, r, n)
    this.ekle('on-kapak', ag(levha({ hat: kapakHat, delik: [daire(DELIK[2], 120)], ust: (x, y) => on(x, y), alt: (x, y) => on(x, y) - TK, adim: 8, sinir: 3, delikSinir: 2.2, halka: [2, 5], eps: 1.5 }),
      M.ladin({ a: '#f0c377', b: '#c4843a', ara: 1.35, filato: 1.15, filatoEn: 2, vernik: ['#d79a5c', 34, .35], cila: .85, puruz: .4 })), { sok: [0, 0, 150], sira: .4, kabuk: true, uc: [-118, 96, on(-118, 96)] })

    // --- sırt: gülağacı, ortada açık renk şerit; içinde etiket
    const orta = (yarimEn, dz) => { const K = []; for (let i = 0; i <= 50; i++) { const y = lerp(FK, BOY - FK, i / 50), z = q => z0(y) - TK - kubS(q, y); K.push([[-yarimEn, y, z(yarimEn) + .4], [yarimEn, y, z(yarimEn) + .4], [yarimEn, y, z(yarimEn) - dz], [-yarimEn, y, z(yarimEn) - dz]]) } return kesitler(K, { kirik: 30 }) }
    this.ekle('arka-kapak', [
      ag(levha({ hat: kapakHat, ust: (x, y) => z0(y) - kubS(x, y), alt: (x, y) => z0(y) - TK - kubS(x, y), adim: 9, sinir: 3, halka: [2, 5], eps: 1.5 }), mGul({ filato: 1.15, filatoEn: 2 })),
      ag(orta(4.1, .05), onde(M.abanoz({ cila: .8 }), 1)), ag(orta(3, .1), onde(M.akcaagac({ a: '#ecc98c', b: '#b98548', ara: 7, guc: .5 }), 2)),
      etiket((x, y) => z0(y) - kubS(x, y) + .25),
    ], { sok: [0, 0, -165], sira: .45, kabuk: true, uc: [110, 105, z0(105) - TK - kubS(110, 105)] })

    // --- yanlık, kenar şeritleri
    const pf = .9, kb = 6 // filato ve şerit yüksekliği
    this.ekle('yanlik', ag(cevre(hat, p => { const a = z0(p[1]) - TK + kb + pf, b = ZT - kb - pf; return [[0, a], [0, b], [2, b], [2, a]] }), mGul({ ara: 15, uv: true })), { sira: .5, kabuk: true, uc: [W(180), 180, 48] })
    const r1 = [[0, 0], [0, kb - 1.1], [.35, kb - .35], [1.1, kb], [FK, kb], [FK, 0]]
    const mKen = M.akcaagac({ a: '#efd3a0', b: '#c99a5e', ara: 11, guc: .16, uv: true }), mSiy = M.abanoz({ uv: true, cila: .7 })
    const kOn = [ag(cevre(hat, () => r1.map(([d, h]) => [d, ZT - kb + h])), mKen), ag(cevre(hat, () => [[0, ZT - kb - pf], [0, ZT - kb], [2, ZT - kb], [2, ZT - kb - pf]]), mSiy)]
    const kAr = [ag(cevre(hat, p => r1.map(([d, h]) => [d, z0(p[1]) - TK + kb - h])), mKen), ag(cevre(hat, p => { const a = z0(p[1]) - TK + kb; return [[0, a], [0, a + pf], [2, a + pf], [2, a]] }), mSiy)]
    this.ekle('kenar-seridi', [...kOn, ...kAr], { sira: .45, uc: [-W(205) + .5, 205, ZT - 1.5] }); this._ayri = [[kOn, 'z', 52], [kAr, 'z', -52]]

    // --- içeride: takozlar, çentikli astar, sırt çıtaları, yelpaze balkon
    const ham = (o = {}) => M.hamLadin({ a: '#ecd2a0', b: '#c79c5e', ...o }), ic2 = kaydir(hat, 2.05)
    { const ust = ic2.filter(p => p[1] > BOY - 40 && Math.abs(p[0]) < 38), alt = ic2.filter(p => p[1] < 40 && Math.abs(p[0]) < 36), sirala = (q, s) => q.slice().sort((a, b) => (a[0] - b[0]) * s)
      const u = sirala(ust, -1), a = sirala(alt, 1), xu = u[0][0], xa = a[a.length - 1][0], yu = BOY - 32, ya = 17
      const pu = [...u, [-xu, yu + 5], [-xu + 5, yu], [xu - 5, yu], [xu, yu + 5]], pa = [...a, [xa, ya - 3], [xa - 3, ya], [-xa + 3, ya], [-xa, ya - 3]]
      const blok = (p, h) => { const g = uzat(p, h, { pah: .5, pahSeg: 1, kirik: 30 }), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) < h / 2) P.setZ(i, P.getZ(i) + z0(P.getY(i)) - kubS(P.getX(i), P.getY(i)) + .05); return g }
      const ayak = kesitler([[yu + 2, 24, 20], [yu - 4, 24, 15], [yu - 12, 23, 9.5], [yu - 19, 22, 7], [yu - 21, 21, 5]].map(([y, w, h]) => { const z = z0(y) - kubS(0, y); return [[-w, y, z], [w, y, z], [w, y, z + h - 1.5], [w - 1.5, y, z + h], [-w + 1.5, y, z + h], [-w, y, z + h - 1.5]] }), { kirik: 30 })
      this.ekle('takoz', ag(birlestir(blok(pu, YG - .1), blok(pa, YG - .1), ayak), ham({ yon: 'z', kay: 30, a: '#e2bd84', b: '#b88a50' })), { sira: .5, ic: true, uc: [0, ya, 55] }) }
    { const al = p => !(Math.abs(p[0]) < 39 && (p[1] < 40 || p[1] > BOY - 40)), D = cevreBilgi(hat), A = 14.5, web = [], bas = z => [z, z + A]
      for (const s of [1, -1]) { const q = D.filter(d => al(d.p) && d.p[0] * s > 0); let k = q.findIndex((d, i) => i && Math.hypot(d.p[0] - q[i - 1].p[0], d.p[1] - q[i - 1].p[1]) > 20); const sr = k > 0 ? [...q.slice(k), ...q.slice(0, k)] : q
        for (const y of [0, 1]) web.push(kesitler(sr.map(d => { const [a, b] = y ? [YG - A, YG - .06] : bas(z0(d.p[1]) + .06), f = e => [d.p[0] + d.n[0] * e, d.p[1] + d.n[1] * e]; return [[...f(2.05), a], [...f(2.05), b], [...f(3.3), b], [...f(3.3), a]] }), { kirik: 30 })) }
      const C = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1), dis = birlestir(uzat([[0, .1], [5.2, .1], [5.2, 3.6], [1.1, A], [0, A]], 5.1, { kirik: 25 }).translate(0, 0, -2.55).applyMatrix4(C)), T = [], ad = 6.2
      const boyu = D[D.length - 1].l; for (let k = 0, l = 0; l < boyu; l += ad) { while (D[k + 1].l < l) k++; const p = D[k], q = D[k + 1], w = (l - p.l) / (q.l - p.l), mx = (a, b) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w)], d = { p: mx(p.p, q.p), t: mx(p.t, q.t), n: mx(p.n, q.n) }; if (al([Math.sign(d.p[0]) * (Math.abs(d.p[0]) - 3), d.p[1]])) for (const u of [0, 1]) { const s = u ? -1 : 1, m = new THREE.Matrix4().makeBasis(V(d.t[0] * s, d.t[1] * s, 0), V(d.n[0], d.n[1], 0), V(0, 0, s)); m.setPosition(d.p[0] + d.n[0] * 3.25, d.p[1] + d.n[1] * 3.25, u ? YG - .02 : z0(d.p[1]) + .02); T.push(m) } }
      const im = new THREE.InstancedMesh(dis, ham({ yon: 'z', kay: 60, a: '#e8c88f', b: '#c0935a' }), T.length); T.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingBox(); im.computeBoundingSphere()
      this.ekle('astar', [ag(birlestir(web), ham({ kay: 80, a: '#e8c88f' })), im], { sira: .5, ic: true, uc: [-W(95) + 8, 95, YG - 5] }) }
    const zi = (x, y) => on(x, y) - TK, zs = (x, y) => z0(y) - kubS(x, y)
    { const Y = [], X = [], kap = x => 34 + Math.abs(x) * .46
      for (let k = -3; k <= 3; k++) { const f = t => k * lerp(15.5, 39, t), ys = lerp(268, kap(f(1)) + 8, 1); Y.push(cita([f(0), 268], [f(1), ys], 5.2 - Math.abs(k) * .25, t => (5 - Math.abs(k) * .35) * uclar(t, .16, .12), zi, -1)) }
      for (const s of [1, -1]) X.push(cita([s * 5, kap(0) + 1], [s * 128, kap(128) + 1], 5, t => 4.6 * uclar(t, .14, .16), zi, -1))
      for (const [y, h, w] of [[281, 14.5, 7.5], [396, 13.5, 7.5]]) { const x = W(y) - 9; X.push(cita([-x, y], [x, y], w, t => h * uclar(t, .13, .26), zi, -1, 36)) }
      this.ekle('balkon', [ag(birlestir(...Y, ...X), ham({ uv: true, kay: 12 }))], { sok: [0, 0, 98], sira: .45, ic: true, uc: [0, 150, zi(0, 150) - 5] }) }
    { const X = []; for (const [y, h] of [[98, 13], [238, 14], [388, 13]]) { const x = W(y) - 9; X.push(cita([-x, y], [x, y], 7.5, t => h * uclar(t, .16, .26), zs, 1, 36)) } this.ekle('sirt-citalari', ag(birlestir(X), ham({ uv: true, kay: 45 })), { sok: [0, 0, -98], sira: .45, ic: true, uc: [40, 238, zs(40, 238) + 13.5] }) }

    // --- rozet
    const mz = mozaik(), mRoz = onde(new THREE.MeshPhysicalMaterial({ map: mz.doku, roughness: .42, clearcoat: .8, clearcoatRoughness: .14 }), 2)
    this.ekle('rozet', ag(halka(DELIK[0], DELIK[1], 46.2, 61.2, on, .1, .8, 22), mRoz), { sok: [0, 0, 190], sira: .3, uc: [-38, DELIK[1] - 38, on(0, DELIK[1]) + .1] })

    // --- köprü ve alt eşik
    const tx = i => (i - 2.5) * 58 / 5, nx = i => (i - 2.5) * 43 / 5, zk = on(0, KOPRU)
    const telAlt = i => 105.65 // üst eşikte tel altı
    const hareket = x => lerp(4, 3, clamp((x + 29) / 58)), ez = x => 2 * (ZF + 1.12 + hareket(x)) - telAlt() // alt eşik üstü
    { const P = [[9, 0, 0], [9, 2.2, 1.5], [8.6, 3.5, 2.4], [7.7, 5.3, 3], [6.2, 6.9, 3.2], [4.4, 7.75, 3.2], [2.6, 8, 3.2], [1.4, 8, 3.2], [1.35, 8, 3.2], [-1.35, 8, 3.2], [-1.4, 8, 3.2], [-2.6, 7.95, 3.2], [-3.5, 7.2, 3.2], [-4.1, 5.2, 3.2], [-4.9, 4, 3.2], [-6.2, 3.6, 3.2], [-8, 3.6, 3.2], [-18.4, 3.6, 3], [-19, 3, 2.1], [-19, 0, 0]]
      const X = [], ek = (x, q, y, u = 1) => X.push([x, q, y, u]); ek(95, 0, 0, .55); ek(94.7, 0, 0, .8); ek(94, 0, 0, .95); ek(93, 0, 0); for (let x = 84; x > 50; x -= 9) ek(x, 0, 0)
      for (let j = 10; j >= 0; j--) { const a = j / 10 * PI / 2; ek(41 + 7 * (1 - Math.cos(a)), 1 - Math.sin(a), 0) } ek(39.62, 1, 0); ek(39.6, 1, 1); for (let x = 30; x > 0; x -= 10) ek(x, 1, 1); ek(0, 1, 1)
      const S = [...X, ...X.slice(0, -1).reverse().map(([x, ...r]) => [-x, ...r])]
      const g1 = kesitler(S.map(([x, q, yv, u]) => P.map(([y, hc, hw], j) => { let h = lerp(hw * lerp(1, .74, clamp((Math.abs(x) - 48) / 47)), hc, q) * u; if (yv && (j === 8 || j === 9)) h = 4.6; return [x, KOPRU + y, on(x, KOPRU + y) + (h || -.08)] })), { kirik: 26 })
      const bh = 8.6, delik = NOTA.map((_, i) => elips(tx(i), 5.7, 1, 1, 14)), g2 = uzat([[-41, 3.4], [41, 3.4], [41, bh], [-41, bh]], 10.8, { delik, pah: .35, pahSeg: 2, kirik: 40 }); g2.rotateX(PI / 2); g2.translate(0, KOPRU - 8.2, zk)
      const g3 = [-9.35, -17.85].map(y => kutu(81.2, 1.5, .5, .12, 0, KOPRU + y, zk + bh, 1)), g4 = new THREE.BoxGeometry(81.2, 7, .4); { const U = g4.attributes.uv, Q = g4.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, Q.getX(i) / mz.birim, mz.v0 + (mz.v1 - mz.v0) * (Q.getY(i) / 7 + .5)) } g4.translate(0, KOPRU - 13.6, zk + bh)
      this.ekle('kopru', [ag(birlestir(g1, g2), mGul({ yon: 'x', ara: 7, a: '#6d3020', b: '#200c08', cila: .5, parlak: .25 })), ag(birlestir(g3), M.kemik()), ag(g4, mRoz)], { sok: [0, 0, 225], sira: .15, uc: [72, KOPRU - 5, on(72, KOPRU) + 3] })
      const E = []; for (let i = 0; i <= 20; i++) { const x = lerp(39.4, -39.4, i / 20), u = i === 0 || i === 20 ? .8 : 0, t = ez(x) - u, s = [[1.3, zk + 4.7], [1.3, t - 1.1]]; for (let j = 0; j <= 6; j++) { const a = j / 6 * PI; s.push([1.3 * Math.cos(a), t - 1.1 + 1.1 * Math.sin(a)]) } s.push([-1.3, zk + 4.7]); E.push(s.map(([y, z]) => [x, KOPRU + y, z])) }
      this.ekle('alt-esik', ag(kesitler(E, { kirik: 35 }), M.kemik()), { sok: [0, 0, 262], sira: .1, uc: [34, KOPRU, ez(34)] }) }

    // --- klavye ve perdeler
    const tw = this.tw = y => 26 + (ESIK - y) / 325 * 5, perY = this.perY = n => ESIK - TELBOY * (1 - Math.pow(2, -n / 12)), rk = 44.6
    { const q = [], y1 = DELIK[1] + Math.sqrt(rk * rk - 32.8 * 32.8), a1 = Math.acos(32.8 / rk); q.push([tw(ESIK), ESIK], [-tw(ESIK), ESIK]); for (let i = 0; i <= 30; i++) { const a = PI - a1 - (PI - 2 * a1) * i / 30; q.push([Math.cos(a) * rk, DELIK[1] + Math.sin(a) * rk]) } q[2][0] = -tw(y1); q[q.length - 1][0] = tw(y1)
      const g = uzat(q, KALIN - .02, { pah: .4, kirik: 30 }); g.translate(0, 0, ZT + .02); const nk = []; for (const n of [5, 7, 9]) { const y = (perY(n) + perY(n - 1)) / 2; nk.push(silindir(1.1, .5, 'x', -tw(y) - .02, y, ZF - 2.6, 18)) }
      this.ekle('tuse', [ag(g, M.abanoz({ a: '#100b09', b: '#33211a', cila: .35 })), ag(birlestir(nk), M.sedef())], { sok: [0, 0, 225], sira: .2, uc: [-10, (perY(2) + perY(3)) / 2, ZF] })
      const pr = []; for (let j = 0; j <= 8; j++) { const a = j / 8 * PI; pr.push([1.35 * Math.cos(a), 1.12 * Math.sin(a) ** .8]) } pr.push([-1.35, -.4], [1.35, -.4])
      const fr = (xa, xb, y) => kesitler([xa, xb].map((x, k) => pr.map(([dy, h]) => [x + (k ? 1 : -1) * Math.max(0, h) * .55, y + dy, ZF + h])), { kirik: 50 }), F = []
      for (let n = 1; n <= 19; n++) { const y = perY(n), w = tw(y) - .1; n < 19 ? F.push(fr(w, -w, y)) : F.push(fr(w, 18.6, y), fr(-18.6, -w, y)) }
      this.ekle('perdeler', ag(birlestir(F), M.nikel({ color: '#dcd8ce', roughness: .18 })), { sok: [0, 0, 262], sira: .15, uc: [tw(perY(7)) * .55, perY(7), ZF + 1.1] }) }

    // --- sap ve topuk: kesitler sapta y'ye dik, topukta köşe çevresinde döner
    const NS = 9, NA = 18, kos = kutuKesit(KAFA.en, KAFA.kal, NS, NA), oran = yayOrani(kos), dn = y => lerp(15, 17.4, clamp((ESIK - y) / 270)), D0 = profil(tw(ESIK), 15, 2.35, .5, oran)
    { const K = [], ym = 550, zb = z0(BOY), say = []; for (let i = 0; i <= 14; i++) { const y = lerp(KAFA.y, ym, i / 14); say.push([[y, ZT], [y, ZT - dn(y)], y > ESIK ? tw(ESIK) : tw(y), 0]) }
      const B = bezier([[[ym, ZT - dn(ym)], [526, ZT - dn(ym) - .3], [513, 71], [511.5, 48]], [[511.5, 48], [510.6, 32], [511, 17], [510.2, zb]]], 22), wz = z => lerp(31, 12.5, Math.pow((ZT - z) / (ZT - zb), .72))
      B.slice(1).forEach((b, i) => { const n = i + 1, T = n <= 11 ? [lerp(ym, BOY, n / 11), ZT] : n <= 22 ? [BOY, lerp(ZT, 54, (n - 11) / 11)] : [BOY, lerp(54, zb, (n - 22) / 22)]; say.push([T, b, n <= 11 ? tw(T[0]) : wz(T[1]), smooth(3, 24, n)]) })
      for (const [T, b, w, q] of say) K.push(profil(w, 1, lerp(2.35, 1.75, q), lerp(.5, .7, q), oran, Math.hypot(b[0] - T[0], b[1] - T[1])).map(([x, f]) => { const k = smooth(BOY + 14, BOY, T[0]); return [x, lerp(T[0], b[0], f) - (BOY - yUst(x)) * (1 - f) ** 2 * k + .02, lerp(T[1], b[1], f)] }))
      const son = K[K.length - 1], kp = zt => son.map(p => [p[0], p[1], zt]), kap = kesitler([kp(zb), kp(zb - TK + .6), son.map(p => [p[0] * .96, lerp(p[1], BOY, .03), zb - TK])], { kirik: 40 })
      this.ekle('sap', [ag(kesitler(K, { kirik: 50 }), mSap()), ag(kap, mGul())], { sok: [0, 120, 0], sira: .35, uc: [9, 660, ZT - 14] }) }

    // --- kafa: oluklu burguluk; yerel uzayda y yukarı, z üst yüzün dışı
    const Mk = this.Mk = new THREE.Matrix4().makeRotationX(-KAFA.aci).setPosition(0, KAFA.y, ZT), yer = (x, y, z) => V(x, y, z).applyMatrix4(Mk).toArray()
    { const he = y => lerp(tw(ESIK), KAFA.en, smooth(-1, KAFA.gec - 3, y)), Z1 = V(0, Math.sin(KAFA.aci), Math.cos(KAFA.aci)), K = []
      for (let i = 0; i <= 17; i++) { const t = Math.min(1, i / 14), y = i <= 14 ? (KAFA.gec - 3) * t : KAFA.gec - 17 + i, q = smooth(0, 1, t), kk = kutuKesit(he(y), lerp(15, KAFA.kal, q), NS, NA), z = V(0, 0, 1).lerp(Z1, Math.min(1, t * 2)).normalize(), O = V(0, y, 0).applyMatrix4(Mk); K.push(D0.map((p, j) => { const x = lerp(p[0] * he(y) / tw(ESIK), kk[j][0], q), d = lerp(p[1] * lerp(15, KAFA.kal, q) / 15, kk[j][1], q); return [x, O.y - z.y * d, O.z - z.z * d] })) }
      const e = KAFA.en, tac = bezier([[[e, 161], [e + .4, 166], [e + .2, 171], [e - 3.4, 173.6]], [[e - 3.4, 173.6], [e - 8, 176.4], [e - 13, 172.4], [20, 176.6]], [[20, 176.6], [15.5, 180.6], [13.5, 190.5], [0, 191]]], 12)
      const govde = [[e, KAFA.gec], ...Array.from({ length: 6 }, (_, i) => [e, lerp(KAFA.gec, 161, (i + 1) / 7)]), ...tac], kaplama = [...Array.from({ length: 13 }, (_, i) => [he(KAFA.gec * i / 12), KAFA.gec * i / 12]), ...govde.slice(1)]
      const oluk = (s, z, e2 = 0) => { const y0 = lerp(22, 44, (KAFA.kap - z) / (KAFA.kap + KAFA.kal)) - e2, y1 = lerp(152, 149, (KAFA.kap - z) / 22) + e2, [a, b] = [KAFA.sl[0] - e2, KAFA.sl[1] + e2], r = 5, q = []; for (const [cx, cy, a0] of [[b - r, y0 + r, -PI / 2], [b - r, y1 - r, 0], [a + r, y1 - r, PI / 2], [a + r, y0 + r, PI]]) for (let i = 0; i <= 7; i++) { const t = a0 + i / 7 * PI / 2; q.push([s * (cx + Math.cos(t) * r), cy + Math.sin(t) * r]) } return s > 0 ? q.reverse() : q }
      const kat = (h, z, ic = 0, e2 = 0) => ({ h: ic ? kaydir(h, ic) : h, d: [oluk(1, z, e2), oluk(-1, z, e2)], z }), hG = aynala(govde), hK = aynala(kaplama)
      const icG = hG.map(p => [Math.sign(p[0]) * Math.max(0, Math.abs(p[0]) - .6), p[1] > 162 ? p[1] - .6 : p[1]]), g = tabaka([{ ...kat(hG, -KAFA.kal, 0, .4), h: icG }, kat(hG, -KAFA.kal + .6), kat(hG, 0)]).applyMatrix4(Mk)
      const hKi = hK.map(p => [Math.sign(p[0]) * Math.max(0, Math.abs(p[0]) - .45), p[1] > 162 ? p[1] - .45 : p[1]]), dik = (h, z) => h.map(p => p[1] < .01 ? [p[0], -z * Math.tan(KAFA.aci) + .02] : p), kpl = tabaka([kat(dik(hK, 0), .01), kat(dik(hK, KAFA.kap - .45), KAFA.kap - .45), { ...kat(hK, KAFA.kap, 0, .4), h: dik(hKi, KAFA.kap) }], 18) // eşiğe bakan alın dik kesilir
        kpl.applyMatrix4(Mk)
      this.ekle('kafa', [ag(birlestir(kesitler(K, { kirik: 42 }), g), mSap()), ag(kpl, mGul({ ara: 8 }))], { sok: [0, 200, 0], sira: .35, uc: yer(0, 182, KAFA.kap) }) }

    // --- üst eşik: tel yuvaları açılmış kemik
    { const X = [[26, 0], [25.6, 0]]; for (let i = 5; i >= 0; i--) { const x = nx(i), r = TELR[i]; X.push([x + r * 1.25, 0], [x + r * 1.12, .55], [x + r * .75, .85], [x, 1], [x - r * .75, .85], [x - r * 1.12, .55], [x - r * 1.25, 0]) } X.push([-25.6, 0], [-26, 0])
      const ust = 106.25, K = X.map(([x, c], i) => { const u = i === 0 || i === X.length - 1 ? .4 : 0, f = (y, z) => [x, ESIK + y, lerp(z - u, Math.min(z, telAlt() - y * .47), c)]; return [[x, ESIK + .02, ZT + .02], f(.02, ust - .35), f(.45, ust), f(2.6, ust - .25), f(4.2, ust - 1), f(4.98, ust - 2.1), [x, ESIK + 4.98, ZT + .02]] })
      this.ekle('ust-esik', ag(kesitler(K, { kirik: 28 }), M.kemik()), { sok: [0, 160, 90], sira: .1, uc: [-17, ESIK + 2.5, ust] }) }

    // --- burgular
    { const yan = burguTakimi(), G = { plaka: [], disli: [], celik: [], sedef: [], kemik: [] }; this._burgu = []
      for (const s of [1, -1]) { const L = []; for (const [k, mal] of [['plaka', M.altinPlaka({ color: '#d2a24a', metalness: 1, roughness: .3 })], ['disli', M.pirinc({ roughness: .24 })], ['celik', M.nikel()], ['sedef', M.sedef({ color: '#eef0e8', clearcoatRoughness: .05 })], ['kemik', M.fildisi()]]) { let g = yan[k](s); if (s < 0) g = ayna(g); const m = ag(g.applyMatrix4(Mk), mal); L.push(m) } this._burgu.push(...L); this._ayri.push([L, 'x', s * 85]) }
      this.ekle('burgu', this._burgu, { sok: [0, 200, 0], sira: .35, uc: yer(KAFA.en + 5, KAFA.mak[1] + 8.9, -33) }) }

    // --- teller: köprüde bağ, eşikler, makarada sarım
    const tm = [], ek = { sarim: [], naylon: [] }, tk = o => M.naylon({ opacity: .78, ...o }), sarimMat = sarimli(); this.telUc = []
    const mx = [21, 16, 12, 12, 16, 21], donus = [3, 3.5, 4, 4, 4.5, 5], dogru = [-1, 1, 1, 1, 1, -1]
    for (let i = 0; i < 6; i++) {
      const r = TELR[i], s = i < 3 ? -1 : 1, x = tx(i), zb = on(x, KOPRU), hd = zk + 5.7, B = [x, KOPRU, ez(x) + r - .03], N = [nx(i), ESIK + .4, telAlt() + r], ym = KAFA.mak[i < 3 ? i : 5 - i], R = KAFA.mr + r, xm = s * mx[i]
      const hel = a => yer(xm + s * dogru[i] * (a / (2 * PI)) * 2.06 * r, ym + Math.cos(1.38 - a) * R, KAFA.mz + Math.sin(1.38 - a) * R), H = [x, KOPRU - 8, hd], H0 = [x, KOPRU - 19.4, hd]
      const yol = [H0, H, B, N, hel(0)], l = yol.slice(1).map((p, j) => Math.hypot(p[0] - yol[j][0], p[1] - yol[j][1], p[2] - yol[j][2])), T = l.reduce((a, b) => a + b, 0)
      const t = tel(yol, r, i < 3 ? sarimMat : tk(), { kenar: 9, serbest: [(l[0] + l[1]) / T, (l[0] + l[1] + l[2]) / T] }); t.userData.telNo = i; tm.push(t); this.telUc.push([B, N])
      const son = 2 * PI * donus[i] + 1, sr = []; for (let q = 0; q <= 90; q++) sr.push(hel(q / 90 * son)); { const p = hel(son), n = V(...p).sub(V(...yer(xm, ym, KAFA.mz))); n.x = 0; n.normalize(); const u = V(...hel(son + .12)).sub(V(...p)).normalize(), e = s * dogru[i] * r; for (const [a, b] of [[1.6, .35], [3, 1.3], [4.2, 2.9], [5.2, 5]]) sr.push([p[0] + e * Math.min(1, a / 3), p[1] + u.y * a + n.y * b, p[2] + u.z * a + n.z * b]) }
      const L = i < 3 ? ek.sarim : ek.naylon; L.push(boru(sr, r, { kenar: 8, n: 190 }), boru(bag(i < 3, r).map(([a, b, c]) => [x + a, KOPRU + b, zk + c]), r, { kenar: 8, n: 150 }))
    }
    tm.push(ag(birlestir(ek.sarim), sarimMat), ag(birlestir(ek.naylon), tk()))
    this.teller = tm.filter(m => m.userData.tel); this.ekle('teller', tm, { sok: [0, 0, 345], sira: 0, uc: [lerp(tx(1), nx(1), .22), lerp(KOPRU, ESIK, .22), lerp(ez(tx(1)), telAlt(), .22) + .5] })
    this.zK = zk
  }

  /** nota: { midi, sure, tel? }. Tel verilmezse en yakın alt boş tel seçilir. */
  cal(n) {
    const i = n.tel ?? this.telSec(n.midi), t = this.teller[i]; telVur(t, [1.7, 1.5, 1.3, 1.35, 1.15, 1][i], (n.sure || 1) + .6, false); return i
  }
  telSec(m) { let i = 5; while (i > 0 && NOTA[i] > m) i--; return i }
  guncelle(t, dt) { for (const s of this.teller) telYurut(s, t, dt) }
  /** Burgu takımları yanlara, kenar şeritleri öne ve arkaya ayrılır */
  sok(t) { const d = t !== this._t; super.sok(t); if (d) { const e = smooth(.2, 1, t); for (const [L, eksen, v] of this._ayri) for (const m of L) m.position[eksen] = v * e } }
}

// ---------- yardımcılar ----------
/** Derinlik çakışmasını önler: kakma parçalar yüzeyin hemen üstünde çizilir */
function onde(m, k) { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -k * 3; const c = m.clone; m.clone = function () { return onde(c.call(m), k) }; return m }
/** Gülağacı ve maunda gözenekler uzaktan kırpışmasın: ekran çözünürlüğünün altına inince söner */
function durul(m) {
  const e = m.onBeforeCompile, k = m.customProgramCacheKey(), c = m.clone
  m.onBeforeCompile = (s, r) => { e(s, r); s.fragmentShader = s.fragmentShader.replace('float gz=smoothstep(.70,.86,', 'float adm=max(length(dFdx(p)),length(dFdy(p))); float gz=(1.-smoothstep(.06,.30,adm))*smoothstep(.70,.86,').replace('float ince=smoothstep(.6,.85,', 'float ince=(1.-smoothstep(.35,1.2,length(vec2(dFdx(ax),dFdy(ax)))))*smoothstep(.6,.85,') }
  m.customProgramCacheKey = () => k + '-durgun'; m.clone = () => durul(c()); return m
}
/** Gövde yarı genişliği tablosu: y -> x */
function genislik(yarim) {
  const T = new Float32Array(BOY + 2); let i = 1
  for (let y = 0; y <= BOY; y++) { while (i < yarim.length - 1 && yarim[i][1] < y) i++; const a = yarim[i - 1], b = yarim[i]; T[y] = lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))) }
  return y => { y = clamp(y, 0, BOY - .001); const k = Math.floor(y); return lerp(T[k], T[k + 1], y - k) }
}
/** Gövde üst kenarının x'teki yüksekliği */
function ustKenar(yarim, x) { for (let i = yarim.length - 1; i > 0; i--) if (yarim[i - 1][0] >= x) return lerp(yarim[i][1], yarim[i - 1][1], (x - yarim[i][0]) / (yarim[i - 1][0] - yarim[i][0] || 1)); return BOY }
/** Kapalı hattın her noktasında teğet, içe bakan normal ve boy */
function cevreBilgi(hat) {
  const n = hat.length, D = []; let l = 0
  for (let i = 0; i < n; i++) { const p = hat[i], a = hat[(i + n - 1) % n], b = hat[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], q = Math.hypot(tx, ty) || 1; if (i) l += Math.hypot(p[0] - a[0], p[1] - a[1]); D.push({ p, t: [tx / q, ty / q], n: [-ty / q, tx / q], l }) }
  return D
}
/** Hat boyunca dolanan kesit. kesit(p) -> [[içe uzaklık, z], ...] ; uv.y = çevre boyu */
function cevre(hat, kesit, kirik = 32) {
  const D = cevreBilgi(hat), son = { ...D[0], l: D[D.length - 1].l + Math.hypot(hat[0][0] - hat[hat.length - 1][0], hat[0][1] - hat[hat.length - 1][1]) }, T = [...D, son]
  return kesitler(T.map(d => kesit(d.p).map(([e, z]) => [d.p[0] + d.n[0] * e, d.p[1] + d.n[1] * e, z])), { kapak: false, kirik, uvBoy: i => T[i].l })
}
const uclar = (t, a, en) => en + (1 - en) * smooth(0, a, t) * smooth(0, a, 1 - t)
/** Çıta: a'dan b'ye, tabanı zf yüzeyine yapışık. yon: -1 göğüs altı, 1 sırt üstü */
function cita(a, b, w, h, zf, yon, n = 26) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), px = -dy / l, py = dx / l, K = []
  for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + dx * t, y = a[1] + dy * t, H = h(t); K.push([[.5, 0], [.5, .5], [.42, .74], [.24, .93], [0, 1], [-.24, .93], [-.42, .74], [-.5, .5], [-.5, 0]].map(([u, v]) => { const X = x + px * u * w, Y = y + py * u * w; return [X, Y, zf(X, Y) + yon * (v * H - .04)] })) }
  return kesitler(K, { kirik: 38 })
}
/** Düz yüzlü, katmanlı levha: katmanlar alttan üste { h: dış hat, d: delikler, z } */
function tabaka(kat, kirik = 32) {
  const pos = [], idx = [], ccw = alan(kat[0].h) > 0, yol = kat.map(k => [ccw ? k.h : k.h.slice().reverse(), ...k.d.map(d => alan(d) > 0 ? d.slice().reverse() : d)])
  const bas = yol.map((y, i) => y.map(h => { const b = pos.length / 3; h.forEach(p => pos.push(p[0], p[1], kat[i].z)); return b }))
  for (let i = 0; i < kat.length - 1; i++) yol[i].forEach((h, k) => { const n = h.length, a = bas[i][k], b = bas[i + 1][k]; for (let j = 0; j < n; j++) { const q = (j + 1) % n; idx.push(a + j, a + q, b + q, a + j, b + q, b + j) } })
  for (const [i, s] of [[0, -1], [kat.length - 1, 1]]) { const v = yol[i].map(h => h.map(p => new THREE.Vector2(p[0], p[1]))), duz = v.flat(), b = pos.length / 3; duz.forEach(p => pos.push(p.x, p.y, kat[i].z)); for (const t of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) { const [p, q, r] = t.map(k => duz[k]), y = ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) * s > 0; idx.push(b + t[0], b + t[y ? 1 : 2], b + t[y ? 2 : 1]) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return kirikli(g, kirik)
}
/** Kafa kesiti: üst köşeden aşağı, alttan karşıya, yukarı. [x, derinlik] */
function kutuKesit(w, h, ns, na) { const p = .6, q = []; for (let i = 0; i <= ns; i++) q.push([w, (h - p) * i / ns]); for (let i = 0; i <= na; i++) q.push([lerp(w - p, -w + p, i / na), h]); for (let i = ns; i >= 0; i--) q.push([-w, (h - p) * i / ns]); return q }
function yayOrani(q) { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return L.map(l => l / L[L.length - 1]) }
/** Sap kesiti x = w(1-f^a)^b, yay boyuna göre verilen oranlarda örneklenir. boy: gerçek derinlik (oran hesabı için) */
function profil(w, d, a, b, oran, boy = d) {
  const Y = []; for (let i = 0; i <= 160; i++) { const t = i / 160 * PI, f = Math.sin(t) ** .9, c = Math.pow(Math.max(0, 1 - Math.pow(f, a)), b); Y.push([(t < PI / 2 ? 1 : -1) * w * c, f]) }
  const L = yayOrani(Y.map(p => [p[0], p[1] * boy])); let j = 0
  return oran.map(o => { while (j < 159 && L[j + 1] < o) j++; const t = clamp((o - L[j]) / (L[j + 1] - L[j] || 1)); return [lerp(Y[j][0], Y[j + 1][0], t), lerp(Y[j][1], Y[j + 1][1], t) * d] })
}
/** Geometriyi x'e göre aynalar (yön düzeltilmiş) */
function ayna(g) { const P = g.attributes.position, N = g.attributes.normal, I = g.index.array; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)) } for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t } return g }
/** Yassı halka (rozet): uv.x = açı, uv.y = yarıçap */
function halka(cx, cy, r0, r1, zf, ust, kal, tekrar) {
  const pos = [], nor = [], uv = [], idx = [], n = 180, yuz = [[[r0, 1], [r1, 1], [0, 0, 1]], [[r1, 0], [r0, 0], [0, 0, -1]], [[r1, 1], [r1, 0], [1, 0]], [[r0, 0], [r0, 1], [-1, 0]]]
  for (const [A, B, N] of yuz) { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, c = Math.cos(a), s = Math.sin(a); for (const [r, u] of [A, B]) { const x = cx + c * r, y = cy + s * r; pos.push(x, y, zf(x, y) + (u ? ust : ust - kal)); N.length === 3 ? nor.push(...N) : nor.push(c * N[0], s * N[0], 0); uv.push(i / n * tekrar, (r - r0) / (r1 - r0)) } if (i) { const q = b + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q) } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g
}
/** Rozet dokusu: çizgiler, balıksırtı ve küçük karelerden eşkenar dörtgen deseni (koddan çizilir) */
function mozaik() {
  const W = 1024, H = 1024, mm = H / 15, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let t = 7; const rs = () => (t = (t * 16807) % 2147483647) / 2147483647
  const R = { f: [236, 214, 166], s: [30, 20, 15], k: [160, 46, 28], y: [58, 104, 74], t: [203, 124, 48] }, renk = (k, g = .1) => { const e = 1 + (rs() - .5) * 2 * g; return `rgb(${R[k].map(v => Math.round(clamp(v * e, 0, 255))).join()})` }
  x.fillStyle = renk('s', 0); x.fillRect(0, 0, W, H)
  const serit = (a, b, k) => { x.fillStyle = renk(k, .03); x.fillRect(0, a * mm, W, (b - a) * mm + 1) }
  for (const q of [0, 1]) { const y = v => q ? 15 - v : v, S = (a, b, k) => serit(Math.min(y(a), y(b)), Math.max(y(a), y(b)), k); S(0, .45, 's'); S(.45, .9, 'f'); S(.9, 1.4, 'k'); S(1.4, 1.85, 'f'); S(1.85, 2.2, 's')
    const a = Math.min(y(2.2), y(3.7)) * mm, h = 1.5 * mm, n = 32, w = W / n; for (let i = -1; i < n + 1; i++) for (const u of [0, 1]) { x.fillStyle = renk(i & 1 ? 't' : 's', .1); x.beginPath(); const y0 = a + u * h / 2, y1 = y0 + h / 2, k = (u ? -1 : 1) * w * .8, o = u ? w * .8 : 0; x.moveTo(i * w + o, y0); x.lineTo((i + 1) * w + o, y0); x.lineTo((i + 1) * w + o + k, y1); x.lineTo(i * w + o + k, y1); x.fill() } S(3.7, 4.1, 's') }
  const nc = 28, nr = 12, cw = W / nc, y0 = 4.1 * mm, ch = 6.8 * mm / nr
  for (let r = 0; r < nr; r++) for (let q = 0; q < nc; q++) { const u = Math.abs(q % 14 - 6.5) - .5, v = Math.abs(r - 5.5) - .5, d = u + v; let k = 'kfksfysfskts'[clamp(d, 0, 11)]
    x.fillStyle = renk(k, .13); x.fillRect(q * cw + .8, y0 + r * ch + .8, cw - 1.6, ch - 1.6); x.fillStyle = 'rgba(0,0,0,.10)'; for (let z = 0; z < 4; z++) x.fillRect(q * cw + 1 + rs() * (cw - 4), y0 + r * ch + 1, 1.6, ch - 2) }
  const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 16
  return { doku: d, birim: 15.3, v0: 4 / 15, v1: 11 / 15 }
}
/** Gümüş sarımlı tel: sarım çizgileri küçük bir dokudan, uzakta kendiliğinden düzleşir */
function sarimli() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 64; i++) { const a = Math.sin((i % 16 + .5) / 16 * PI), v = Math.round(120 + 135 * a ** .7); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, 4, 1) }
  const d = new THREE.CanvasTexture(c); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 16; d.repeat.set(1, 1); return M.sarimTel({ map: d, color: '#e2dccd', roughness: .3 })
}
/** Köprü bağı: delikten çıkan uç bloğun üstünden dolanıp telin altından geçer, kendi üstüne kıvrılır. [x, y, yükseklik] */
function bag(kalin, r) {
  const u = 8.86 + r, d = 1.15 + r * .7, don = (m, e) => [0, .16, .33, .5, .67, .84, 1].map(t => { const a = t * PI, q = Math.sin(a); return [m + e * Math.cos(a), -7.7 + 2.7 * q, lerp(u - .2, 8.4 - 2.3 * r, q)] }) // telin altından U dönüşü
  if (kalin) return [[0, -19, 5.7], [0, -20, 5.8], [.15, -20.5, 7], [.4, -19.8, u + 1.6 * r], [.75, -17.6, u + 2.1 * r], [d, -13, u + .2], [d, -9.2, u], ...don(0, d), [-d, -9.2, u], [-d, -12, u], [-.2, -16.2, u], [1.6, -18.6, u + .1], [2.7, -20.3, u - .9], [3.2, -21.2, u - 2.6]]
  const P = [[0, -19, 5.7], [0, -20, 5.8], [.1, -20.5, 7], [.2, -19.8, u + 1.4 * r], [.3, -18, u + 2 * r], [.3, -13, u + 2 * r], [.7, -9.4, u + .9 * r], ...don(-.05, 1.35), [-1.2, -9, u + .1 * r]]
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = PI * 1.12 + t * PI * 3.88; P.push([.3 + Math.cos(a) * 2.02 * r, lerp(-11.2, -18, t), u + 2 * r + Math.sin(a) * 2.02 * r]) }
  P.push([-.9, -18.9, u + 1.2 * r], [-1.6, -20.6, u - .8], [-1.9, -21.6, u - 2.4]); return P
}
/** Sağ yandaki mekanik burgu takımı, kafa uzayında. Her anahtar bir malzeme grubu. */
function burguTakimi() {
  const C = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1), X = KAFA.en, zc = KAFA.mz, Y = KAFA.mak, wy = 8.7, wx = X + 3.6
  const donus = [.35, 1.25, .8]
  return {
    plaka: () => {
      const y0 = Y[1] + 2, ust = [[0, 6.6], [22, 6.6], [44, 6.6], [46.6, 5.6], [47.6, 3.4], [49.2, 3.3], [51.4, 4.9], [54.4, 4.5], [56.4, 2.2], [58.6, 0]], q = [...ust, ...ust.slice(0, -1).reverse().map(p => [p[0], -p[1]])], tam = [...q, ...q.slice(1, -1).reverse().map(p => [-p[0], p[1]])]
      const h = egri(tam, 200, true).map(p => [p[0] + y0, p[1] + zc]), g = [uzat(alan(h) < 0 ? h.reverse() : h, 1.3, { pah: .3, pahSeg: 2, kirik: 40 }).applyMatrix4(C).translate(X + .02, 0, 0)]
      for (const y of Y) for (const s of [1, -1]) { const k = uzat([[-1.9, 0], [1.9, 0], [1.9, 2.4], ...Array.from({ length: 9 }, (_, i) => [1.9 * Math.cos(i / 8 * PI), 2.4 + 1.9 * Math.sin(i / 8 * PI)]), [-1.9, 2.4]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-3), 1.8, { pah: .25, pahSeg: 1, kirik: 40 }); // ayak: taban plakada, ekseni z
        k.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, X + 1.2, -1, 0, 0, y + wy, 0, 0, 1, zc + s * 5.6 - .9, 0, 0, 0, 1)); g.push(k) }
      return birlestir(g)
    },
    disli: () => { const g = []; for (const y of Y) {
      const n = 15, d = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + .1; for (const [da, r] of [[0, 5.3], [.1, 6.5], [.2, 6.5], [.3, 5.3]]) d.push([Math.cos(a + da * 15 / n * .95) * r, Math.sin(a + da * 15 / n * .95) * r]) }
      g.push(uzat(d, 2.5, { pah: .22, pahSeg: 1, kirik: 30, delik: [] }).applyMatrix4(C).translate(X + 2, y, zc), torna([[0, 0], [3.2, 0], [3.2, .4], [2.6, .8], [0, .8]], { eksen: 'x', dilim: 24 }).translate(X + 4.4, y, zc))
      const hel = []; for (let q = 0; q <= 48; q++) { const a = q / 48 * 2 * PI * 4; hel.push([wx + Math.cos(a) * 1.9, y + wy + Math.sin(a) * 1.9, zc - 3.7 + 7.4 * q / 48]) } g.push(boru(hel, .62, { kenar: 6, n: 80 }), silindir(1.75, 9.4, 'z', wx, y + wy, zc, 16)) } return birlestir(g) },
    celik: () => { const g = []; Y.forEach((y, i) => {
      g.push(torna([[0, 1.4], [1.7, 1.4], [2.1, .9], [2.1, 0], [0, 0]].reverse(), { eksen: 'x', dilim: 20 }).translate(X + 5.1, y, zc), silindir(1.35, 26, 'z', wx, y + wy, zc - 9.5, 16), torna([[0, 0], [1.9, 0], [1.9, .8], [1.35, 1.2], [0, 1.2]], { eksen: 'z', dilim: 18 }).translate(wx, y + wy, zc + 3.4 + 3.1), torna([[0, 0], [2.5, 0], [2.7, .5], [2.7, 1.6], [2.2, 2.2], [0, 2.2]], { eksen: 'z', dilim: 20 }).translate(wx, y + wy, zc - 21.4))
      if (i < 2) g.push(vida(X + 1.3, y + 21, zc)) }); g.push(vida(X + 1.3, Y[1] + 2 - 53, zc, 1.7), vida(X + 1.3, Y[1] + 2 + 53, zc, 1.7)); for (const y of Y) g.push(silindir(2.4, X - KAFA.sl[1] + 1.4, 'x', (X + KAFA.sl[1]) / 2 + .5, y, zc, 20), silindir(2.4, 4, 'x', KAFA.sl[0] - 1.6, y, zc, 20)); return birlestir(g) },
    sedef: s => { const g = []; Y.forEach((y, i) => { const P = egri([[0, 2.3, 2.3], [1.4, 2.7, 2.5], [3.2, 3.9, 2.9], [6.4, 6.9, 3.6], [10.4, 8, 3.7], [14, 7.1, 3.2], [16.4, 4.8, 2.2], [17.4, 1.6, .7]], 22), K = P.map(([a, b, c]) => Array.from({ length: 28 }, (_, j) => { const q = j / 28 * 2 * PI, k = v => Math.sign(v) * Math.abs(v) ** .82; return [k(Math.cos(q)) * b, k(Math.sin(q)) * c, -a] })), b = kesitler(K, { kirik: 60 }); b.rotateZ(donus[i] * (s > 0 ? 1 : 1.3)); b.translate(wx, y + wy, zc - 21.2); g.push(b) }); return birlestir(g) },
    kemik: () => birlestir(Y.map(y => { const a = KAFA.sl[0] + .15, b = KAFA.sl[1] - .15, r = KAFA.mr; return torna([[0, a], [r + .7, a], [r + .7, a + .8], [r, a + 1.3], [r, b - 1.3], [r + .7, b - .8], [r + .7, b], [0, b]], { eksen: 'x', dilim: 28 }).translate(0, y, zc) })),
  }
}
/** Yarıklı küçük vida başı, ekseni x */
function vida(x, y, z, r = 1.9) { const g = []; for (const s of [1, -1]) { const q = [[-r * .16 * s, 0]]; const n = 10, h = []; for (let i = 0; i <= n; i++) { const a = (s > 0 ? -1 : 1) * PI / 2 + i / n * PI, X = Math.cos(a) * r, Y = Math.sin(a) * r; h.push([s * Math.max(.16 * r, s * X), Y]) } g.push(uzat(alan(h) < 0 ? h.reverse() : h, .8, { pah: .2, pahSeg: 2, kirik: 40 })) } g.push(silindir(r * .95, .35, 'z', 0, 0, .17, 20)); const o = birlestir(g); o.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x, 1, 0, 0, y, 0, 1, 0, z, 0, 0, 0, 1)); return o }
/** Sırtın içindeki kağıt etiket, ses deliğinden görünür */
function etiket(zf) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#ead9b0'; x.fillRect(0, 0, 512, 288); x.strokeStyle = '#3a2412'; x.lineWidth = 5; x.strokeRect(16, 16, 480, 256); x.lineWidth = 1.5; x.strokeRect(26, 26, 460, 236)
  x.fillStyle = '#2a180b'; x.textAlign = 'center'; x.font = '600 46px "Roboto Serif",Georgia,serif'; x.fillText('Can Direği', 256, 108); x.font = '26px "Roboto Serif",Georgia,serif'; x.fillText('çalgı anatomisi atölyesi', 256, 156); x.font = 'italic 30px "Roboto Serif",Georgia,serif'; x.fillText('İstanbul, 2026', 256, 212)
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; const g = new THREE.PlaneGeometry(70, 39.4, 8, 6), P = g.attributes.position; g.translate(0, DELIK[1] - 6, 0); for (let i = 0; i < P.count; i++) P.setZ(i, zf(P.getX(i), P.getY(i))); g.computeVertexNormals(); return ag(g, new THREE.MeshStandardMaterial({ map: d, roughness: .95 }))
}
