// Kuyruklu piyano (B sınıfı, 211 cm) ve tek tuş mekanizmasının büyütülmüş kesiti. Ölçüler milimetre.
// Çizim düzeni: plan (x, v): v klavye önünden kuyruğa uzaklık, dünyada z = Z0 - v. Yan kesit (v, y).
import { THREE, V, lerp, clamp, smooth, bezier, egri, uzaklik, icinde, levha, kesitler, boru, torna, kutu, silindir, kure, birlestir } from '../kit.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { M } from '../malzeme.js'
import { Calgi, ag } from './parca.js'

const PI = Math.PI, Z0 = 1055, YM = 680 // YM: mekanizma yüksekliği (y=0) piyanoda yerden 680
const TV = 505 // çekicin tele değdiği hat (v)

// ---------- yardımcılar ----------
/** Alan ağırlıklı, kırıklı normaller: büyük düz yüzler düz kalır, pahlar yumuşar */
function agirlikli(g, derece = 40) {
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, n = P.length / 9, F = new Float32Array(n * 3), U = new Float32Array(n * 3), nor = new Float32Array(P.length), es = Math.cos(derece * PI / 180), harita = new Map(), ank = new Array(n * 3)
  for (let i = 0; i < n; i++) {
    const o = i * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1
    F.set([x, y, z], i * 3); U.set([x / l, y / l, z / l], i * 3)
    for (let k = 0; k < 3; k++) { const q = o + k * 3, a = Math.round(P[q] * 200) + ',' + Math.round(P[q + 1] * 200) + ',' + Math.round(P[q + 2] * 200); let L = harita.get(a); if (!L) harita.set(a, L = []); L.push(i); ank[i * 3 + k] = L }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let x = 0, y = 0, z = 0; for (const j of ank[i * 3 + k]) if (U[i * 3] * U[j * 3] + U[i * 3 + 1] * U[j * 3 + 1] + U[i * 3 + 2] * U[j * 3 + 2] > es) { x += F[j * 3]; y += F[j * 3 + 1]; z += F[j * 3 + 2] } const l = Math.hypot(x, y, z) || 1; nor.set([x / l, y / l, z / l], i * 9 + k * 3) }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return mergeVertices(g, 1e-3)
}
/** kit.js uzat ile aynı iş, alan ağırlıklı normalle */
function uzat(hat, derinlik, { delik = [], pah = 0, pahSeg = 2, kirik = 42 } = {}) {
  const s = new THREE.Shape(hat.map(p => new THREE.Vector2(...p))); s.holes = delik.map(d => new THREE.Path(d.map(p => new THREE.Vector2(...p))))
  const g = new THREE.ExtrudeGeometry(s, { depth: derinlik - 2 * pah, bevelEnabled: pah > 0, bevelSize: pah, bevelOffset: -pah, bevelThickness: pah, bevelSegments: pahSeg, steps: 1 }); return agirlikli(g.translate(0, 0, pah), kirik)
}
/** Plan geometrisini (x, v, yükseklik) dünyaya yatırır */
const yat = g => g.rotateX(-PI / 2).translate(0, 0, Z0)
/** Plan hattını y0..y1 arasında doldurur */
const plan = (hat, y0, y1, o) => yat(uzat(hat, y1 - y0, o)).translate(0, y0, 0)
/** Yan kesiti (v, y) x yönünde w kalınlığında uzatır */
const yandan = (hat, w, o = {}, x = 0, z0 = Z0) => uzat(hat, w, o).translate(0, 0, -w / 2).rotateY(PI / 2).translate(x, 0, z0)
/** Köşeleri yuvarlar. r: sayı ya da köşe başına dizi */
function yuvarla(p, r, n = 5) {
  const N = p.length, out = []
  for (let i = 0; i < N; i++) {
    const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], R = Array.isArray(r) ? r[i] : r, la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(R, la * .48, lc * .48)
    if (q < .02) { out.push(b); continue }
    const A = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], C = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q]
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * b[0] + t * t * C[0], u * u * A[1] + 2 * u * t * b[1] + t * t * C[1]]) }
  }
  return out
}
/** Düğümler [[n, değer], ...] arasında yumuşak ara değer (kübik Hermite) */
function ara(d, x) {
  const n = d.length; if (x <= d[0][0]) return d[0][1]; if (x >= d[n - 1][0]) return d[n - 1][1]
  let i = 0; while (d[i + 1][0] < x) i++
  const eg = k => k <= 0 ? (d[1][1] - d[0][1]) / (d[1][0] - d[0][0]) : k >= n - 1 ? (d[n - 1][1] - d[n - 2][1]) / (d[n - 1][0] - d[n - 2][0]) : (d[k + 1][1] - d[k - 1][1]) / (d[k + 1][0] - d[k - 1][0])
  const h = d[i + 1][0] - d[i][0], t = (x - d[i][0]) / h, t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * d[i][1] + (t3 - 2 * t2 + t) * h * eg(i) + (3 * t2 - 2 * t3) * d[i + 1][1] + (t3 - t2) * h * eg(i + 1)
}
const parcaUzak = (x, y, a, b) => { const bx = b[0] - a[0], by = b[1] - a[1], t = clamp(((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by)); return Math.hypot(x - a[0] - t * bx, y - a[1] - t * by) }
/** a noktasından d yönünde çokgene ilk çıkış uzaklığı */
function isin(poly, a, d) {
  let m = 1e9
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1], D = d[0] * ey - d[1] * ex; if (Math.abs(D) < 1e-9) continue; const wx = p[0] - a[0], wy = p[1] - a[1], t = (wx * ey - wy * ex) / D, u = (wx * d[1] - wy * d[0]) / D; if (t > 1e-6 && u >= 0 && u <= 1 && t < m) m = t }
  return m
}
const kareHalka = (w, d, r, y, n = 3) => { const o = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; o.push([sx * (w - r) + Math.cos(a) * r, y, sz * (d - r) + Math.sin(a) * r]) } return o }
const matris = (x, y, z, rx = 0, sx = 1, sy = 1, sz = 1, h = new THREE.Matrix4()) => { const c = Math.cos(rx), s = Math.sin(rx); return h.set(sx, 0, 0, x, 0, c * sy, -s * sz, y, 0, s * sy, c * sz, z, 0, 0, 0, 1) }
const golgesiz = m => { m.userData.golgesiz = true; return m }
const ornekli = (geo, mat, n, f) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, f(i)); return m }
/** Gruplu geometri: her parça kendi malzemesiyle tek InstancedMesh içinde */
function gruplu(...gs) { const g = birlestir(...gs); let s = 0; g.clearGroups(); gs.forEach((q, i) => { const n = q.index ? q.index.count : q.attributes.position.count; g.addGroup(s, n, i); s += n }); return g }
const mAkca = (o = {}) => M.hamAkcaagac({ a: '#ecd6ab', b: '#cfaa74', guc: .35, yon: 'z', ...o })
const mDemir = (o = {}) => new THREE.MeshPhysicalMaterial({ color: '#d9a441', metalness: .82, roughness: .34, clearcoat: .45, clearcoatRoughness: .28, ...o })

// ---------- Mekanizma kesiti: ortak ölçüler (v, y). y=180 tel ----------
const K0 = [280, 24], H0 = [375, 125], W0 = [470, 73], J0 = [392, 64], P0 = [424, 92], D0 = [602, 56], TH0 = -.33, THY = -.15
const don = ([a, b], t) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)]
const DB = 6.2 // itici kaçmaya bu tuş inişinde başlar (mm)
const wAci = d => -Math.asin(clamp(130 * Math.sin(d / 240) / 60, -.5, .5))
const YB = (() => { const t = wAci(DB), j = don([J0[0] - W0[0], J0[1] - W0[1]], t), u = don([-16, 6], t); return W0[1] + j[1] + u[1] + 3 })() // ayar düğmesinin alt yüzü
const YV = (() => { const t = wAci(DB), p = don([P0[0] - W0[0] - 51, P0[1] - W0[1] + 16.2], t); return W0[1] + p[1] })() // düşürme vidasının alt ucu
/** Tuş inişi d (mm) için bütün kolların açıları. th verilirse çekiç serbesttir */
function kinematik(d, th = null) {
  const tk = d / 240, tw = wAci(d), jr = don([J0[0] - W0[0], J0[1] - W0[1]], tw), J = [W0[0] + jr[0], W0[1] + jr[1]]
  let psi = 0 // iticinin kaldıraca göre dönüşü
  for (let i = 0; i < 6; i++) { const u = don([-16, 6], tw + psi), y = J[1] + u[1] + 3; if (y <= YB && !psi) break; psi = Math.max(0, psi + (y - YB) / 16) }
  const jt = don([-3.5, 42], tw + psi), T = [J[0] + jt[0], J[1] + jt[1]]
  const topuz = t => { const q = don([17, -9], t); return [H0[0] + q[0], H0[1] + q[1]] }
  if (th === null) { th = TH0; for (let i = 0; i < 12; i++) { const c = topuz(th), dx = clamp(T[0] - c[0], -4.6, 4.6), dd = Math.max(0, Math.abs(dx) - 2.2); th += (T[1] + Math.sqrt(25 - dd * dd) - c[1]) / 17 * .8 } th = Math.min(0, Math.max(TH0, th)) }
  // tekrar kolu: ucu düşürme vidasına, sırtı topuza dayanır
  const pr = don([P0[0] - W0[0], P0[1] - W0[1]], tw), P = [W0[0] + pr[0], W0[1] + pr[1]], c = topuz(th); let tr = 0
  for (let i = 0; i < 5; i++) {
    const uc = P[1] + don([-51, 16.2], tw + tr)[1]; if (uc > YV) tr += (uc - YV) / 51
    const e = tw + tr, n = don([0, 1], e + THY), q = [c[0] - n[0] * 5 - P[0], c[1] - n[1] * 5 - P[1]], a = don(q, -e), ust = 14 + THY * (a[0] + 36); if (a[1] < ust - .01) tr += (ust - a[1]) / 36
  }
  const uc = 24 + (540 - K0[0]) * Math.sin(tk) + 22.5, td = Math.max(0, (uc - 50.5) / 62)
  return { tk, tw, psi, tr, th, td, kaldir: td * 50 }
}

// ---------- Mekanizma parçaları (dönme merkezine göre yerel; ince=true: kesit modeli) ----------
function cekicGeo(ince) {
  const z = 0, seg = ince ? 14 : 7, o = ince ? { pah: .5, pahSeg: 2 } : {}
  const govde = [[6, -4.8], [12, -5.8], [22, -5.8], [27, -4.2], [36, -2.9], [36, 2.9], [24, 4.4], [6, 5]], uc = [[-4.6, -3], [-2, -5], [8, -5], [8, 5.2], [-1, 5.2], [-4.6, 3]]
  const sap = [yandan(govde, 9.4, o, 0, z), yandan(ince ? yuvarla(uc, 2.4) : uc, 2.3, {}, 3.55, z), yandan(ince ? yuvarla(uc, 2.4) : uc, 2.3, {}, -3.55, z), silindir(2.95, 104, 'z', 0, 0, -78, seg)]
  const kalip = egri([[-5, -22], [3, -21.6], [7, -15], [8, -4], [6.8, 6], [4.6, 18], [2.6, 29], [.4, 36]], ince ? 28 : 6).concat(egri([[-.4, 36], [-2.6, 29], [-4.6, 18], [-7, 6], [-8, -4], [-7.4, -16]], ince ? 22 : 5))
  const dis = egri([[7.6, 0], [10.8, 5], [13.8, 15], [14.2, 26], [11.6, 38], [6.6, 49], [0, 54.5], [-6.6, 49], [-11.6, 38], [-14.2, 26], [-13.8, 15], [-10.8, 5], [-7.8, 0]], ince ? 60 : 14)
  const orta = egri([[7.4, 1], [8.2, 8], [7.2, 19], [4.9, 30], [2.2, 38], [0, 39.6], [-2.2, 38], [-4.9, 30], [-7.2, 19], [-8.2, 8], [-7.6, 1]], ince ? 40 : 8)
  const ic = [[-6.4, 6], [-4.2, 18], [-2.2, 29], [-.4, 35.4], [.4, 35.4], [2.2, 29], [4.2, 18], [6.2, 6]], w = ince ? 10.6 : 10
  return {
    sap: birlestir(sap), topuz: silindir(5, 9, 'x', 0, -9, -17, ince ? 28 : 8), kalip: yandan(kalip, w - .4, o, 0, z), kece: yandan([...dis, ...orta.slice().reverse()], w, ince ? { pah: .7, pahSeg: 2 } : {}, 0, z), alt: yandan([...orta, ...ic], w - .2, {}, 0, z),
  }
}
function kaldiracGeo(ince) {
  const o = ince ? { pah: .5, pahSeg: 2 } : {}, r = ince ? 1.6 : 0, y = p => ince ? yuvarla(p, r, 4) : p
  const g = y([[-8, 4.6], [-30, 6.6], [-40, 6.8], [-52, 6.4], [-58, 5], [-66, 4], [-66, -11.5], [-65, -13.5], [-55, -13.5], [-53, -11], [-30, -6.4], [-8, -4.6]]), dil = y([[4.6, -2], [4.6, 2.6], [2, 5], [-9, 4.8], [-9, -4.6], [1, -4.6]]), dir = y([[-38.6, 6], [-42.4, 22], [-49.6, 22], [-53, 6]])
  const yanak = y([[-62, 3.8], [-74, 1.6], [-82, -4], [-83.4, -9], [-81, -13.4], [-75, -14.4], [-70, -12.4], [-62, -12.2]])
  return { ahsap: birlestir(yandan(g, 8.6, o, 0, 0), yandan(dil, 4.2, {}, 0, 0), yandan(dir, 3.4, {}, 0, 0), yandan(yanak, 2, {}, 3.3, 0), yandan(yanak, 2, {}, -3.3, 0)), kece: kutu(8.6, 2, 10, 0, 0, -14.5, 60) }
}
const iticiHat = [[-3, -3.4], [2.8, -3.4], [4, -.4], [3.4, 5], [.9, 16], [-.9, 30], [-1.3, 42], [-5.7, 42], [-5.5, 30], [-5, 14], [-5.8, 9.6], [-8, 8.4], [-13, 8.6], [-16, 9], [-18.4, 7.9], [-19, 6], [-18.4, 4], [-16.4, 3], [-7, 1]]
const planKol = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1)
function tekrarGeo(ince) {
  const hat = yuvarla([[-54, -4.3], [18, -4.3], [18, 4.3], [-54, 4.3]], ince ? 2.6 : 0, 4), q = (a, b, w) => [[a, -w], [b, -w], [b, w], [a, w]]
  const g = uzat(hat, 7.4, { delik: [q(-46.6, -30.4, 2.45), q(-6.5, 6.5, 1.9)], pah: ince ? .5 : 0 }).translate(0, 0, -7.4)
  g.applyMatrix4(planKol).applyMatrix4(new THREE.Matrix4().makeRotationX(THY)).translate(0, 14 + THY * 36 + .03, 0)
  return g
}
/** Beyaz tuş üst hattı (plan). sol/sag: arka kuyruğun kenarları */
const tusHat = (sol, sag, v0, v1, p = 0) => { const a = .27 + p, b = 23.29 - p, k = 91 - p, h = [[a, v0], [b, v0]], r = [1.1, 1.1]; if (sag < 22) { h.push([b, k], [sag - p, k], [sag - p, v1]); r.push(.8, .1, 0) } else { h.push([b, v1]); r.push(0) } if (sol > 1) { h.push([sol + p, v1], [sol + p, k], [a, k]); r.push(0, .1, .8) } else { h.push([a, v1]); r.push(0) } return yuvarla(h, r, 3) }

// ---------- Tek tuş mekanizması ----------
export class Mekanizma extends Calgi {
  constructor(id = 'mekanizma') {
    super(id)
    const Zm = 300, yan = (h, w, o, x = 0) => yandan(h, w, o, x, Zm), yer = (g, p) => { g.position.set(0, p[1], Zm - p[0]); return g }, G = (...c) => { const g = new THREE.Group(); c.flat().forEach(m => g.add(m)); return g }
    const ladin = M.hamLadin({ yon: 'z', a: '#efd6a6', b: '#cda366', cila: .15, puruz: .6 }), akca = mAkca({ cila: .2, puruz: .55 }), celik = M.celik({ roughness: .2 }), pirinc = M.pirinc({ roughness: .22 }), kirmizi = M.kece('#b5202c'), beyaz = M.kece('#f3ecdc'), guderi = M.deri('#c99a63', { roughness: .95 }), P = { pah: .7, pahSeg: 2 }

    // --- tuş ---
    const yerK = g => g.translate(0, -K0[1], K0[0] - Zm), hat = tusHat(4.55, 19.02, 39.6, 191).map(p => [p[0] - 11.785, p[1]]), hatA = tusHat(4.55, 19.02, 41, 191, .15).map(p => [p[0] - 11.785, p[1]])
    const duz = (h, y0, y1, o) => { const g = plan(h, y0, y1, o); return g.translate(0, 0, Zm - Z0) }
    const fil = birlestir(duz(hat, 47, 50, { pah: .7, pahSeg: 3 }), duz(yuvarla([[-11.2, 39.9], [11.2, 39.9], [11.2, 41.4], [-11.2, 41.4]], .5), 26, 47.4))
    const kol = birlestir(duz(hatA, 24, 47), yan(yuvarla([[186, 24], [186, 46.5], [424, 46.5], [448, 46.5], [548, 46.5], [548, 24]], [0, 0, 1, 1, 1.5, 1.5]), 12, P), yan(yuvarla([[262, 46], [262, 51.5], [266, 54], [294, 54], [298, 51.5], [298, 46]], 1), 9.4, P))
    const kap = torna([[0, 0], [4.4, 0], [4.4, 1.2], [2.6, 1.6], [2.6, 5.4], [4.7, 5.8], [4.7, 8.6], [4, 9.8], [2.4, 10.7], [0, 11]], { dilim: 28 }).translate(0, 46.5, Zm - 410)
    const tut = yan(yuvarla([[513.6, 86.6], [511.6, 77], [513.8, 66], [517, 63.6], [524, 63.6], [526.4, 70], [526, 81], [524.6, 86.6]], 1.5), 9.4, P), tutK = yan([[512.6, 86.4], [510.3, 77], [512.6, 65], [514, 65.2], [511.8, 77], [513.9, 86.2]], 9.2), tutT = boru([[0, 67, Zm - 521], [0, 56, Zm - 523.5], [0, 44, Zm - 529]], 1.5, { kenar: 10 })
    const pad = kutu(9, 2.2, 14, .5, 0, 47.4, Zm - 540)
    this.gTus = yer(G([[fil, M.fildisi()], [kol, ladin], [kap, pirinc], [tut, akca], [tutK, guderi], [tutT, celik], [pad, kirmizi]].map(([g, m]) => ag(yerK(g), m))), K0)
    const pim = birlestir(torna([[0, 0], [2.5, 0], [2.5, 38], [1.6, 40.4], [0, 40.8]], { dilim: 20 }).translate(0, 20, Zm - 280), torna([[0, 0], [2.2, 0], [2.2, 25], [1.4, 27], [0, 27.3]], { dilim: 20 }).scale(1, 1, 1.5).translate(0, 8, Zm - 70)), delik = silindir(3.6, .5, 'y', 0, 54, Zm - 280, 24)
    this.gTus.add(ag(yerK(delik), M.kaucuk()))
    this.ekle('m-tus', [this.gTus, ag(pim, celik)], { sok: [0, -30, 20], sira: 0, uc: [0, 50, Zm - 80] })

    // --- kaldıraç (wippen) ---
    const kg = kaldiracGeo(true), Pw = [P0[0] - W0[0], P0[1] - W0[1]], Jw = [J0[0] - W0[0], J0[1] - W0[1]]
    const mil = (p, r = 1.25, w = 10.6) => silindir(r, w, 'x', 0, p[1], -p[0], 14)
    this.gKal = yer(G(ag(kg.ahsap, akca), ag(kg.kece, kirmizi), ag(birlestir(mil(Jw, 1.2, 9), mil([0, 0], 1.25, 10.4)), pirinc)), W0)
    this.ekle('m-kaldirac', this.gKal, { sok: [0, 24, 0], sira: .35, uc: [4, 74, Zm - 446] })

    // --- itici (jack) ---
    this.gIt = G(ag(yandan(yuvarla(iticiHat, .5, 3), 4, { pah: .35, pahSeg: 2 }, 0, 0), M.hamAkcaagac({ a: '#e3c48e', b: '#b98b52', yon: 'y', cila: .25, puruz: .5 })), ag(silindir(2.3, 4.3, 'x', 0, 0, 0, 18), kirmizi))
    this.gItD = G(this.gIt); this.gItD.position.set(0, Jw[1], -Jw[0]); this.gItK = yer(G(this.gItD), W0)
    this.ekle('m-itici', this.gItK, { sok: [0, 40, 84], sira: .5, uc: [2, 84, Zm - 389] })

    // --- tekrar kolu ve yayı ---
    const dayak = kutu(8, 1.6, 7, .4, 0, 0, 0), yay = []
    for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 4 + .6; yay.push([3 + i * .035, 10.6 + Math.sin(a) * 2.7, 27 + Math.cos(a) * 2.7]) } // kaldıraç gövdesindeki sarım
    yay.push([3.4, 13.4, 34], [3.4, 17, 46], [3.4, 20.4, 56], [3.4, 22.6, 62])
    this.gTek = G(ag(tekrarGeo(true), akca), ag(dayak.rotateX(THY).translate(0, 15.4, 50.4), guderi), ag(mil([0, .2], 1.2, 9.6), pirinc),
      ag(torna([[0, -12.4], [3, -12.4], [3, -9.6], [1.1, -9.2], [1.1, 7.2], [2, 7.3], [2, 8.1], [0, 8.4]], { dilim: 18 }).translate(0, 0, -12.5), pirinc))
    this.gTekD = G(this.gTek); this.gTekD.position.set(0, Pw[1], -Pw[0]); this.gTekK = yer(G(this.gTekD, ag(boru(yay, .55, { kenar: 8, n: 150 }), celik)), W0)
    this.ekle('m-tekrar', this.gTekK, { sok: [0, 74, 0], sira: .65, uc: [4, 100, Zm - 455] })

    // --- çekiç ---
    const cg = cekicGeo(true), bas = [ag(cg.kalip, M.hamAkcaagac({ a: '#d9a870', b: '#a06b3a', yon: 'y', cila: .3, puruz: .5 })), ag(cg.kece, beyaz), ag(cg.alt, kirmizi)]; bas.forEach(m => m.position.z = -130)
    this.gCek = yer(G(ag(cg.sap, akca), ag(cg.topuz, guderi), ag(silindir(1.7, 9.2, 'x', 0, -9, -17, 16), kirmizi), ag(mil([0, 0], 1.25, 10), pirinc), bas), H0)
    this.ekle('m-cekic', this.gCek, { sok: [0, 128, 0], sira: .8, uc: [5, 126, Zm - 500] })

    // --- susturucu ---
    const kolS = yan(yuvarla([[534, 50.6], [534, 57], [538, 60], [590, 61.5], [600, 62], [606, 60], [607.5, 56], [606, 52], [600, 50.4]], 1.4), 8.4, P)
    this.gSusK = yer(G(ag(kolS.translate(0, -D0[1], D0[0] - Zm), akca)), D0)
    const uz = [], bb = yan(yuvarla([[546, 60.5], [546, 70], [549, 72], [555, 72], [558, 70], [558, 60.5]], 1.2), 8, P)
    for (const [a, b] of [[529, 549.4], [554.6, 575]]) for (const x of [-4.2, 0, 4.2]) uz.push(kamaKece(a, b, x, Zm))
    const kafa = yan(yuvarla([[527, 187.6], [527, 199], [531, 204], [573, 204], [577, 199], [577, 187.6]], 1.8), 14, { pah: 1.1, pahSeg: 3 }), taban = yan([[527.6, 186.4], [527.6, 188.2], [576.4, 188.2], [576.4, 186.4]], 13.4)
    this.gSus = G(ag(kafa, M.lake({ roughness: .3 })), ag(taban, kirmizi), ag(birlestir(uz), beyaz), ag(silindir(.85, 132, 'y', 2.1, 128, Zm - 552, 10), celik), ag(bb, pirinc))
    this.ekle('m-susturucu', [this.gSusK, this.gSus], { sok: [0, 60, -130], sira: .55, uc: [7, 196, Zm - 566] })

    // --- tel: burguluk ve plaka kesiti, akort pimleri, agraf, üç tel ---
    const X3 = [-4.2, 0, 4.2], telMat = titre(celik.clone(), this.uTel = { uG: { value: [0] }, uF: { value: 0 } })
    const ince = X3.map((x, i) => { const p = [[x, 191.4, 386 - 24 * i], [x, 180, 436]]; const t = [0, 0]; for (let k = 1; k <= 24; k++) { p.push([x, 180, 436 + 212 * k / 24]); t.push(k / 24 * .5) } p.push([x, 180, 648.2]); t.push(.5); return { p, t, ri: p.map((_, k) => k < p.length - 1 ? .52 : .01), no: 0 } })
    const telM = ag(telGeo(ince, 8, Zm), telMat)
    const pimler = X3.map((x, i) => akortPimi(true).translate(x + 4.3, 182, Zm - (386 - 24 * i)))
    const agraf = birlestir(yan(yuvarla([[431.5, 169], [431.5, 184], [433, 187.6], [436, 189], [439, 187.6], [440.5, 184], [440.5, 169]], 1), 13, { pah: .8, pahSeg: 2 }), silindir(4, 14, 'y', 0, 163, Zm - 436, 24))
    const plk = yan(yuvarla([[322, 172], [322, 182], [396, 182], [414, 168.4], [448, 168.4], [448, 158], [416, 158], [402, 172]], [0, 2, 6, 6, 2, 2, 5, 3]), 30, { pah: .8, pahSeg: 2 }), burg = yan([[322, 142], [322, 171.9], [401, 171.9], [401, 142]], 29.4, { pah: .5 })
    const kat = []; for (let i = 1; i < 6; i++) kat.push(kutu(29.8, .5, 79.4, 0, 0, 142 + i * 5, Zm - 361.5))
    this.ekle('m-tel', [telM, ag(birlestir(pimler), M.nikel()), ag(agraf, pirinc), ag(plk, mDemir()), ag(burg, M.hamAkcaagac({ a: '#d8b483', b: '#a87c48', yon: 'z' })), ag(birlestir(kat), M.hamAkcaagac({ a: '#8c5a30', b: '#6e4422', yon: 'z' }))], { sok: [0, 200, 0], sira: 1, uc: [4.2, 180, Zm - 610] })

    // --- raylar, flanşlar, ayak ---
    const kapali = yuvarla([[318, -8], [322, 14], [330, 60], [334, 84], [334, 112], [340, 119], [366, 119], [372, 110], [376, 95], [400, 84], [440, 70], [456, 66], [484, 66], [488, 58], [498, 14], [508, -8], [470, -8], [466, 12], [458, 40], [440, 52], [400, 62], [374, 66], [362, 54], [356, 14], [352, -8]], [1, 4, 10, 8, 6, 4, 5, 8, 10, 20, 12, 4, 4, 10, 10, 1, 1, 6, 14, 14, 20, 14, 10, 10, 1])
    const ayak = yan(kapali, 5, P, -21), arka = yan(yuvarla([[592, -8], [592, 50], [608, 60], [608, 134], [600, 140], [543, 140], [543, 151], [612, 151], [620, 142], [620, -8]], [1, 4, 4, 6, 4, 2, 2, 8, 8, 1]), 5, P, -21)
    const ray = (v0, v1, y0, y1, r = 1.5) => yan(yuvarla([[v0, y0], [v0, y1], [v1, y1], [v1, y0]], r), 31, P, -8)
    const raylar = birlestir(ray(338, 366, 100, 118, 3), ray(346, 380, 84, 95), ray(459, 481, 57, 65), ray(592, 618, 30, 48), ray(545, 559, 141, 150))
    const cat = [yan(yuvarla([[343, 118], [343, 130], [346, 132], [366, 132], [369, 130.4], [381, 129], [381, 121], [369, 119.5], [366, 118]], 1), 4.4, P), yan(yuvarla([[343, 118.2], [343, 130], [346, 132], [364.6, 132], [364.6, 118.2]], 1), 10, P)]
    const cw = [yan(yuvarla([[459, 65], [459, 67], [481, 67], [481, 65]], .4), 10), ...[-1, 1].map(s => yan(yuvarla([[463.6, 66], [464.4, 75], [467, 78], [473, 78], [476, 75], [478, 66]], 1.4), 2.5, {}, s * 3.6))], cd = [-1, 1].map(s => yan(yuvarla([[594, 47], [596.4, 59], [599, 61.6], [605, 61.6], [608, 59], [612, 47]], 1.4), 2.4, {}, s * 5.6))
    const vida = (v, y, r = 3.8) => torna([[0, 0], [r, 0], [r, 1.1], [r * .72, 2.2], [0, 2.5]], { dilim: 24 }).translate(0, y, Zm - v)
    const dug = torna([[0, YB], [3.4, YB], [3.7, YB + .6], [3.7, YB + 3], [1.3, YB + 3.4], [1.3, 90], [0, 90]], { dilim: 22 }).translate(0, 0, Zm - 376), dus = torna([[0, YV], [2.6, YV], [2.6, YV + 1.6], [1.1, YV + 2], [1.1, 131], [2.2, 131.2], [2.2, 133.6], [0, 134]], { dilim: 18 }).translate(0, 0, Zm - 373)
    const cer = [yan([[48, -8], [48, 10.6], [96, 10.6], [96, -8]], 31, P, -8), yan([[256, -8], [256, 20], [262, 22.4], [298, 22.4], [304, 20], [304, -8]], 31, P, -8), yan([[462, -8], [462, 19.4], [512, 19.4], [512, -8]], 31, P, -8), yan([[34, -22], [34, -8], [630, -8], [630, -22]], 42, { pah: 1.2 }, -5), kutu(8, 10, 420, 1, -18.5, -3, Zm - 284)]
    const kece = [silindir(10, 4, 'y', 0, 12.8, Zm - 70, 28), silindir(9, 1.6, 'y', 0, 23.2, Zm - 280, 28), kutu(28, 4.4, 34, 1.2, -7, 21.7, Zm - 487)]
    this.ekle('m-ray', [ag(birlestir(raylar, cer), M.hamAkcaagac({ a: '#c9a06a', b: '#9a6f3f', yon: 'x', cila: .2, puruz: .55 })), ag(birlestir(cat, cw, cd), akca), ag(birlestir(ayak, arka), mDemir()), ag(birlestir(vida(352, 131.6), dus), celik), ag(dug, M.hamAkcaagac({ a: '#e6c794', b: '#c09258' })), ag(birlestir(kece), kirmizi)], { sok: [-50, -215, 0], sira: .2, uc: [7, 110, Zm - 345] })
    this.bas(0)
  }
  _yaz(k) {
    this.gTus.rotation.x = k.tk; this.gKal.rotation.x = this.gItK.rotation.x = this.gTekK.rotation.x = k.tw
    this.gItD.rotation.x = k.psi; this.gTekD.rotation.x = k.tr; this.gCek.rotation.x = k.th; this.gSusK.rotation.x = -k.td; this.gSus.position.y = k.kaldir
  }
  /** Bütün hareket, t 0..1: tuş iner, itici fırlatır ve kaçar, çekiç vurur, düşüp yakalanır */
  bas(t) {
    t = clamp(t); this._bas = t; const tK = .435, tV = .55, tY = .74, in_ = q => 10 * smooth(0, .62, q)
    let th = null; const d = in_(t)
    if (t > tK) {
      const h0 = kinematik(in_(tK)).th
      if (t < tV) { const u = (t - tK) / (tV - tK); th = lerp(h0, 0, u) } else if (t < tY) { const u = (t - tV) / (tY - tV); th = CEK * (1.12 * u * (2 - u) - .12 * u * u) } else th = CEK
    }
    this._yaz(this._k = kinematik(d, th)); return this._k
  }
  /** Ağır çekim gösterim: tuş basılır, süre boyunca tutulur, bırakılır */
  cal({ sure = 1 } = {}) { this._oyn = { t: 0, sure } }
  guncelle(t, dt) {
    const o = this._oyn, u = this.uTel; u.uF.value = t * 90
    if (u.uG.value[0] > .004) u.uG.value[0] *= Math.exp(-dt / (this._k.td > .004 ? .9 : .07)); else u.uG.value[0] = 0
    if (!o) return
    o.t += dt; const bs = .85, tut = bs + o.sure, br = .4
    if (o.t < tut) { const a = this._bas; this.bas(Math.min(1, o.t / bs)); if (a < .55 && this._bas >= .55) u.uG.value[0] = 1.5 } else {
      const q = clamp((o.t - tut) / br), d = 10 * (1 - smooth(0, 1, q)); this._yaz(this._k = kinematik(d, lerp(CEK, TH0, smooth(.05, .95, q)))); this._bas = 0
      if (q >= 1) { this.bas(0); this._oyn = null }
    }
  }
}
const CEK = -.142 // yakalanmış çekicin açısı

/** Teller arasına oturan kama kesitli keçe */
function kamaKece(a, b, x, zm) { const w = 2.05, s = new THREE.Shape([[-w, 7.6], [w, 7.6], [w, 3], [.5, .3], [-.5, .3], [-w, 3]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false }); return g.translate(x, 179.6, zm - b) }
/** Akort pimi: yivli gövde, tel sarımı, kare baş */
function akortPimi(ince) {
  const p = [[3.4, 0], [3.4, 7]], n = ince ? 4 : 3, y0 = 7.2, h = ince ? 1.15 : 1.5; for (let i = 0; i < n; i++) ince ? p.push([3.6, y0 + i * h], [4.25, y0 + i * h + .2], [4.5, y0 + i * h + .57], [4.25, y0 + i * h + .95]) : p.push([3.6, y0 + i * h], [4.5, y0 + i * h + .75])
  p.push([3.5, y0 + n * h], [3.4, 26], [2.7, 28.5]); const g = torna(p, { dilim: ince ? 24 : 7, kirik: 60 }), K = []
  for (const [y, w] of ince ? [[26.4, 2.45], [37, 2.05], [38, 1.5]] : [[26.6, 2.4], [37.6, 1.9]]) K.push([[w, y, w], [-w, y, w], [-w, y, -w], [w, y, -w]])
  return birlestir(g, kesitler(K, { kirik: 20 }))
}
/** Tel demeti: [{ p: [[x, y, v]...], t: [0..1...], r, no }]. aNo: nota, aT: titreşim oranı, uv.y: boy (mm) */
function telGeo(L, kenar, z0) {
  let nv = 0, ni = 0; for (const s of L) { nv += s.p.length * kenar; ni += (s.p.length - 1) * kenar * 6 }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), no = new Float32Array(nv), at = new Float32Array(nv), idx = new Uint32Array(ni), C = Array.from({ length: kenar }, (_, j) => [Math.cos(j / kenar * 2 * PI), Math.sin(j / kenar * 2 * PI)]); let b = 0, k = 0
  for (const s of L) {
    const n = s.p.length; let boy = 0
    for (let i = 0; i < n; i++) {
      const p = s.p[i], a = s.p[Math.max(0, i - 1)], c = s.p[Math.min(n - 1, i + 1)]; let dx = c[0] - a[0], dy = c[1] - a[1], dz = -(c[2] - a[2]); const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l
      if (i) boy += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2])
      const h = Math.hypot(dx, dz), ax = -dz / h, az = dx / h, bx = -dy * az, by = dz * ax - dx * az, bz = dy * ax, r = s.ri ? s.ri[i] : s.r // a: yatay dik, b: a x d
      for (let j = 0; j < kenar; j++) { const [cs, sn] = C[j], x = ax * cs + bx * sn, y = by * sn, z = az * cs + bz * sn, q = b + i * kenar + j; pos.set([p[0] + x * r, p[1] + y * r, z0 - p[2] + z * r], q * 3); nor.set([x, y, z], q * 3); uv[q * 2] = j / kenar; uv[q * 2 + 1] = boy; no[q] = s.no; at[q] = s.t[i] }
      if (i) for (let j = 0; j < kenar; j++) { const q = b + (i - 1) * kenar, j2 = (j + 1) % kenar; idx.set([q + j, q + j2, q + kenar + j, q + j2, q + kenar + j2, q + kenar + j], k); k += 6 }
    }
    b += n * kenar
  }
  const g = new THREE.BufferGeometry(); for (const [ad, d, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aNo', no, 1], ['aT', at, 1]]) g.setAttribute(ad, new THREE.BufferAttribute(d, m))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  { const e = (i, j) => [0, 1, 2].map(q => pos[idx[i] * 3 + q] - pos[idx[j] * 3 + q]), u = e(1, 0), w = e(2, 0), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = idx[0] * 3; if (N[0] * nor[q] + N[1] * nor[q + 1] + N[2] * nor[q + 2] < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t } }
  return g
}
/** Tel titreşimi köşe gölgelendiricisinde; sarim: bakır sarımın yivi (mm) */
function titre(mat, u, adet = 1, sarim = 0) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aNo,aT; uniform float uG[${adet}]; uniform float uF; varying float vBoy;`).replace('#include <begin_vertex>', `#include <begin_vertex>
 vBoy=uv.y; float gn=uG[int(aNo+.5)]; if(gn>0.){ float q=sin(aT*3.14159); transformed.x+=gn*(q*sin(uF+aNo)+.35*sin(aT*6.28318)*sin(uF*2.03+1.)); transformed.y+=gn*.4*q*cos(uF*.97+aNo); }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBoy;')
    if (sarim) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n { float c=vBoy/${sarim.toFixed(2)}, w=clamp(1.4-fwidth(c)*2.2,0.,1.), y=abs(fract(c)-.5)*2.; diffuseColor.rgb*=mix(.86,1.12-.75*y*y*y,w); }`)
  }
  mat.customProgramCacheKey = () => 'piyano-tel-' + adet + '-' + sarim; return mat
}

// ---------- Piyano ölçekleri ----------
const N = 88, BOL = [0, 20, 43, 61, 75, 88], ARA = [30, 14, 14, 14], ADIM = (1225 - 72) / 88, BEYAZ = 1225 / 52
const bolum = n => { let i = 0; while (n >= BOL[i + 1]) i++; return i }
const XH = Array.from({ length: N }, (_, n) => { let g = 0; for (let i = 0; i < bolum(n); i++) g += ARA[i]; return -612.5 + ADIM * (n + .5) + g }) // çekiç ve tel hattında x
const EGIM = n => n < 20 ? lerp(.115, .2, n / 19) : ara([[20, -.10], [33, -.015], [43, .05], [60, .10], [75, .10], [87, .085]], n) // telin v başına x kayması
const BOY = n => n < 20 ? 1500 * Math.pow(1165 / 1500, n / 19) : Math.exp(ara([[20, Math.log(1290)], [39, Math.log(660)], [51, Math.log(340)], [63, Math.log(178)], [75, Math.log(94)], [87, Math.log(52)]], n)) // titreşen boy
const VURUS = n => BOY(n) / ara([[0, 8.4], [20, 8.6], [45, 9], [65, 11], [78, 15], [87, 17]], n)
const KAC = n => n < 10 ? 1 : n < 20 ? 2 : 3 // nota başına tel
const TEL = Array.from({ length: N }, (_, n) => {
  const vA = TV - VURUS(n), sl = EGIM(n), vB = vA + BOY(n) / Math.hypot(1, sl), vH = vB + 22 + (n < 20 ? 95 : ara([[20, 75], [43, 80], [60, 70], [75, 45], [87, 26]], n)), k = KAC(n), bas = n < 20
  const rs = bas ? lerp(.8, .55, n / 19) : ara([[20, .6], [87, .42]], n), rd = bas ? lerp(2.75, 1.4, n / 19) : rs, yA = bas ? 868 : 860, yB = bas ? 884 : 860
  return { n, k, sl, vA, vB, vH, rs, rd, yA, yB, x: v => XH[n] + sl * (v - TV), kay: j => (j - (k - 1) / 2) * 4.2, y: v => yA + (yB - yA) * clamp((v - vA) / (vB - vA)) }
})
/** Kolların (kaburga) ekseni: bölüm aralarından geçer. 0: bas kolu tellerin üstünden köprüler */
const KOL = [1, 2, 3, 4].map(i => { const a = TEL[BOL[i] - 1], b = TEL[BOL[i]], x0 = (XH[a.n] + XH[b.n]) / 2, s = (a.sl + b.sl) / 2; return i === 1 ? { x: v => v < TV ? x0 + s * (v - TV) : a.x(v) + (x0 - XH[a.n]), bas: true } : { x: v => x0 + s * (v - TV) } })
const vAgraf = (() => { const t = TEL.map(q => [q.x(q.vA), q.vA]); return x => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < N; i++) if (x < t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[N - 1][1] } })()

/** Gövdenin dış hattı: sağ ön köşeden kuyruğu dolanıp sol ön köşeye (saat yönünün tersi) */
const DIS = (() => {
  const on = [0]; for (let i = 1; i <= 7; i++) on.push(22 * (1 - Math.cos(i / 7 * PI / 2))); for (let v = 34; v < 112; v += 13) on.push(v); for (let v = 114; v <= 232; v += 4) on.push(v); for (let v = 250; v < 690; v += 40) on.push(v)
  const c = bezier([[[740, 690], [740, 868], [604, 946], [450, 1086]], [[450, 1086], [296, 1226], [66, 1350], [24, 1672]], [[24, 1672], [-14, 1964], [-134, 2110], [-372, 2110]], [[-372, 2110], [-604, 2110], [-740, 2046], [-740, 1826]]], 30)
  const sol = []; for (let v = 1786; v > 250; v -= 60) sol.push(v); return [...on.map(v => [740, v]), ...c, ...sol.map(v => [-740, v]), ...on.filter(v => v <= 250).reverse().map(v => [-740, v])]
})()
const NOR = DIS.map((p, i) => { const a = DIS[Math.max(0, i - 1)], b = DIS[Math.min(DIS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] })
/** Dış hattın d mm içi; v0 dan geride kalan bölüm, ucu v0 da kesilir */
function icHat(d, v0 = 0, d2 = d) { const q = DIS.map((p, i) => { const e = lerp(d2, d, smooth(-738, -560, p[0])); return [p[0] - NOR[i][0] * e, p[1] - NOR[i][1] * e] }).filter(p => p[1] > v0 + .5); return [[q[0][0], v0], ...q, [q[q.length - 1][0], v0]] }
const UST = v => { const a = v < 22 ? 718 + 66 * Math.sqrt(Math.max(0, 1 - (1 - v / 22) ** 2)) : 784; return a + 206 * smooth(118, 226, v) } // yan duvarın üst kenarı
const ALT = v => lerp(655, 690, smooth(590, 720, v))
/** Hat boyunca duvar: d0..d1 içeri kayma, y0/y1 sayı ya da v fonksiyonu, r: üst köşe yuvarlağı */
function duvar(d0, d1, y0, y1, { v0 = 0, v1 = 0, r = 2.4, kapak = true, seyrek = false } = {}) {
  const f = q => typeof q === 'function' ? q : () => q, Y0 = f(y0), Y1 = f(y1), K = []
  DIS.forEach((p, i) => {
    if (p[1] < (p[0] > 0 ? v0 : v1) || seyrek && i & 1) return
    const [nx, nv] = NOR[i], a = Y0(p[1]), b = Y1(p[1]), at = (d, y) => [p[0] - nx * d, y, Z0 - p[1] + nv * d], s = [at(d0 + 1, a), at(d0, a + 1)]
    for (let k = 0; k <= 3; k++) { const q = k / 3 * PI / 2; s.push(at(d0 + r * (1 - Math.cos(q)), b - r * (1 - Math.sin(q)))) }
    for (let k = 0; k <= 3; k++) { const q = k / 3 * PI / 2; s.push(at(d1 - r * (1 - Math.sin(q)), b - r * (1 - Math.cos(q)))) }
    s.push(at(d1, a + 1), at(d1 - 1, a)); K.push(s)
  })
  return kesitler(K, { kirik: 42, kapak })
}
/** Döküm plakanın üst yüksekliği */
const HB = [[TEL[0].x(TEL[0].vH), TEL[0].vH], [TEL[19].x(TEL[19].vH), TEL[19].vH]]
const TABLA = 40 // pim tablasının arka kenarı agraf hattının bu kadar önünde
const plakaY = (x, v) => v < vAgraf(x) - TABLA ? 862 : v > 1500 && parcaUzak(x, v, HB[0], HB[1]) < 16 ? 868 : 847
const TAHTA_Y = (x, v, d) => 818 + 7 * smooth(0, 300, d)

export class Piyano extends Calgi {
  constructor(id = 'piyano') {
    super(id); this._kasa(); this._ahsapIc(); this._plaka(); this._teller(); this._klavye(); this._mekanik(); this._kapak(); this._alt()
    this._hal = Array.from({ length: N }, () => ({ d: 0, th: TH0 })); this._etkin = new Map(); this._tel = new Map(); this.kapakAc(1)
    this.kok.traverse(o => { if (o.isMesh && o.userData.golgesiz) o.castShadow = false }) // küçük parçalar gölge haritasına girmez
  }

  // ---------- gövde ----------
  _kasa() {
    const lake = M.lake(), maun = M.maun({ uv: true, a: '#824a2a', b: '#64341b', ara: 3.4, cila: 1, puruz: .3 }), akca = M.hamAkcaagac({ uv: true, a: '#dcb988', b: '#b98d58', cila: .15 }), P = { pah: 2, pahSeg: 2 }
    const dis = duvar(0, 34, ALT, UST), kaplama = duvar(33.6, 35.6, 846, 986, { v0: 236, v1: 236, r: .8, seyrek: true }), ic = duvar(33.5, 84, 690, 808.6, { v0: 548, v1: 610, r: 1.5, seyrek: true })
    const alt = kutu(1478, 47, 640, 6, 0, 631.5, Z0 - 324), on = [yandan(yuvarla([[17, 654], [17, 713], [33, 713], [33, 654]], [1, 4, 4, 1]), 1410, P)]
    for (const s of [-1, 1]) on.push(yandan(yuvarla([[35, 654], [35, 745], [38.5, 749], [192, 749], [192, 654]], [1, 4, 3, 1, 1]), 91, P, s * 660))
    // göğüs kirişi ve alt kirişler
    const kiris = plan([[-658, 612], [352, 612], [442, 548], [704, 548], [704, 590], [456, 590], [366, 652], [-658, 652]], 690, 808.4, { pah: 1.5 }), hatIc = icHat(80, 640), kr = []
    for (const [x, dx] of [[-560, .02], [-330, .04], [-90, .02], [130, .06], [330, .03]]) { const a = [x, 640], l = Math.hypot(dx, 1), d = [dx / l, 1 / l], t = isin(hatIc, a, d) + 6; const g = kutu(56, 74, t, 3, 0, 733, 0); g.rotateY(-Math.atan2(d[0], d[1])); g.translate(a[0] + d[0] * t / 2, 0, Z0 - a[1] - d[1] * t / 2); kr.push(g) }
    const pabuc = kutu(330, 20, 170, 5, -330, 687, Z0 - 1720)
    this.ekle('kasa', [ag(birlestir(dis, alt, on, pabuc), lake), golgesiz(ag(kaplama, maun)), ag(ic, akca), ag(kiris, M.hamAkcaagac({ a: '#d6b07c', b: '#b0854f', yon: 'x' })), ag(birlestir(kr), M.hamLadin({ yon: 'z', a: '#e4c591', b: '#bd9258' }))], { sok: [0, 0, 0], sira: 1, kabuk: true, uc: [740, 850, Z0 - 420] })
  }

  // ---------- ses tahtası, kaburga, eşik, burguluk ----------
  _ahsapIc() {
    // damar 45 derece: geometri döndürülüp mesh ters yöne çevrilir
    const kay = -2400, q = PI / 4, yat45 = g => g.rotateY(-q).translate(kay, 0, 0), don45 = m => { const v = V(-kay, 0, 0).applyAxisAngle(V(0, 1, 0), q); m.rotation.y = q; m.position.copy(v); return m }
    const hat = [[704, 550], ...icHat(42, 552).slice(1, -1), [-698, 614], [354, 614], [444, 550]]
    const tahta = yat(levha({ hat, ust: TAHTA_Y, alt: (x, y, d) => TAHTA_Y(x, y, d) - 9, adim: 52, sinir: 16, eps: 2 }))
    this.ekle('ses-tahtasi', don45(ag(yat45(tahta), M.ladin({ yon: 'z', a: '#e8b96c', b: '#ac7230', ara: 2.6, cila: .6, puruz: .42, parlak: .28 }))), { sok: [0, 780, 0], sira: .75, ic: true, uc: [330, 824, Z0 - 830] })
    const poly = [[620, 592], ...icHat(88, 594).slice(1, -1), [-650, 656], [368, 656], [460, 592]], kb = [], uD = [Math.SQRT1_2, Math.SQRT1_2], dD = [-Math.SQRT1_2, Math.SQRT1_2] // çıta yönü ve dizilim
    for (let k = -4; k < 22; k++) { // damara dik çıtalar
      const o = [-90 + dD[0] * (k * 112 - 200), 900 + dD[1] * (k * 112 - 200)]; let s0 = null; const ar = []
      for (let s = -1500; s <= 1500; s += 6) { const p = [o[0] + uD[0] * s, o[1] + uD[1] * s], i = icinde(poly, ...p); if (i && s0 === null) s0 = s; if (!i && s0 !== null) { ar.push([s0, s - 6]); s0 = null } }
      for (const [a, b] of ar) { const L = b - a; if (L < 120) continue; const K = []; for (let i = 0; i <= 16; i++) { const e = i / 16, s = lerp(a, b, e), p = [o[0] + uD[0] * s, o[1] + uD[1] * s], h = 7 + 17 * smooth(0, .16, e) * smooth(0, .16, 1 - e), t = TAHTA_Y(...p, uzaklik(hat, ...p)) - 8.8, w = 12; K.push([[-w, t], [w, t], [w, t - h + 3], [w - 3, t - h], [-w + 3, t - h], [-w, t - h + 3]].map(([x, y]) => [p[0] + dD[0] * x, y, Z0 - p[1] - dD[1] * x])) } kb.push(kesitler(K, { kirik: 30 })) }
    }
    this.ekle('kaburga', don45(ag(yat45(birlestir(kb)), M.hamLadin({ yon: 'x', a: '#ecd0a0', b: '#c79c60' }))), { sok: [0, 380, 0], sira: .85, ic: true, uc: [170, 795, Z0 - 1010] })
    // eşikler: S kıvrımlı uzun eşik + bas eşiği
    const uzun = [], sey = i => { const t = TEL[i]; return [t.x(t.vB + 11), t.vB + 11] }; for (let n = 87; n >= 20; n -= 4) uzun.push(sey(n)); uzun.push(sey(20)); const bas = [sey(19), sey(13), sey(6), sey(0)]
    const uzat2 = (p, e) => { const a = p[0], b = p[1], c = p[p.length - 1], d = p[p.length - 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]), m = Math.hypot(c[0] - d[0], c[1] - d[1]); return [[a[0] + (a[0] - b[0]) / l * e, a[1] + (a[1] - b[1]) / l * e], ...p, [c[0] + (c[0] - d[0]) / m * e, c[1] + (c[1] - d[1]) / m * e]] }
    const esik = (p, yF, w0, w1, n) => { const c = egri(uzat2(p, 22), n), K = c.map((a, i) => { const b = c[Math.max(0, i - 1)], d = c[Math.min(n, i + 1)], l = Math.hypot(d[0] - b[0], d[1] - b[1]), nx = (d[1] - b[1]) / l, nv = -(d[0] - b[0]) / l, u = clamp(Math.min(i, n - i) / 3), t = yF - (1 - smooth(0, 1, u)) * 9, f = TAHTA_Y(...a, uzaklik(hat, ...a)) - 1; return [[-w1, f], [-w0 - .6, t - 7], [-w0 + 2.4, t], [w0 - 2.4, t], [w0 + .6, t - 7], [w1, f]].map(([x, y]) => [a[0] + nx * x, y, Z0 - a[1] - nv * x]) }); return kesitler(K, { kirik: 32 }) }
    const eg = birlestir(esik(uzun, 859.3, 14.5, 16, 110), esik(bas, 881.6, 16, 21, 40)), pim = []; for (const t of TEL) for (let j = 0; j < t.k; j++) for (const [v, s] of [[t.vB, 1], [t.vB + 22, -1]]) pim.push([t.x(v) + t.kay(j) + s * (t.rs + .9), t.yB - t.rs, Z0 - v])
    this.ekle('esik', [ag(eg, M.hamAkcaagac({ a: '#c98f4c', b: '#93602b', yon: 'z', ara: 6, cila: .5, puruz: .45 })), golgesiz(ornekli(silindir(.95, 5, 'y', 0, 1.4, 0, 4), M.pirinc(), pim.length, i => matris(...pim[i])))], { sok: [0, 1080, 0], sira: .65, ic: true, uc: [TEL[52].x(TEL[52].vB), 860, Z0 - TEL[52].vB - 10] })
    // burguluk: plakanın altında, kademeli arka kenar
    const on = 218, kn = [[-704, on], [704, on], [704, 446]]; for (let i = 24; i >= 0; i--) { const x = lerp(-700, 690, i / 24); kn.push([x, vAgraf(x) - 50]) } kn.push([-704, vAgraf(-704) - 50])
    const lam = []; for (let i = 0; i < 5; i++) lam.push(plan(kn, 822 + i * 6, 827.6 + i * 6, {}), plan(kn.map(([x, v]) => [x * .9995, v - (v > 300 ? .5 : -.5)]), 827.5 + i * 6, 828.1 + i * 6, {}))
    this.ekle('burguluk', [ag(birlestir(lam.filter((_, i) => !(i & 1))), M.hamAkcaagac({ a: '#ddb780', b: '#ad8149', yon: 'x', cila: .2 })), golgesiz(ag(birlestir(lam.filter((_, i) => i & 1)), M.hamAkcaagac({ a: '#8a5a30', b: '#6b421f', yon: 'x' })))], { sok: [0, 1180, 900], sira: .62, ic: true, uc: [560, 835, Z0 - 440] })
  }

  // ---------- döküm çerçeve ----------
  _plaka() {
    const demir = mDemir(), on = 226, tb = []; for (let i = 0; i <= 40; i++) { const x = lerp(-703.6, 703.6, i / 40); tb.push([x, vAgraf(clamp(x, -625, 611)) - TABLA]) }
    const hat = [...icHat(36.4, 452).slice(1, -1), ...tb.map(([x, v]) => [x, v - 8])]
    // ana açıklık
    const pay = n => ara([[20, 24], [60, 20], [87, 12]], n), A = [], kose = []
    for (let i = 0; i <= 46; i++) { const x = lerp(-655, 668, i / 46), v = Math.min(vAgraf(x) + 7, 485); A.push([x, x < -626 ? TEL[0].vA + 7 : v]); kose.push(i === 0 || i === 46 ? 16 : 4) }
    A.push([668, 578]); kose.push(14); for (let n = 87; n >= 20; n -= 3) { const t = TEL[n], v = t.vH - pay(n); A.push([t.x(v), v]); kose.push(10) } A.push([TEL[20].x(1690) - 50, TEL[20].vH - 26], [-612, 1640], [-655, 1560]); kose.push(40, 60, 60)
    const ana = yuvarla(A, kose, 4)
    // bas eşiği açıklığı
    const b0 = [TEL[0].x(TEL[0].vB + 11), TEL[0].vB + 11], b1 = [TEL[19].x(TEL[19].vB + 11), TEL[19].vB + 11], l = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), u = [(b1[0] - b0[0]) / l, (b1[1] - b0[1]) / l], w = [-u[1], u[0]], P = (s, t) => [b0[0] + u[0] * s + w[0] * t, b0[1] + u[1] * s + w[1] * t]
    const basD = yuvarla([P(-52, -42), P(l + 46, -42), P(l + 46, 40), P(-52, 40)], 32, 6)
    // yuvarlak delikler: tel bağlama hattı ile gövde arasında, kolların arasına
    const rim = icHat(36.4, 230), delik = [ana, basD], yuv = []
    for (const [n0, n1] of [[76, 86], [60, 75], [51, 62], [42, 52], [28, 43]]) { // her aralıkta kollara ve öbür deliklere en uzak, en geniş yer
      let en = null
      for (let n = n0; n <= n1; n++) {
        const t = TEL[n], a = [t.x(t.vH + 14), t.vH + 14]; let m = 1e9, c = null; for (const p of rim) { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d < m) { m = d; c = p } }
        const o = [lerp(a[0], c[0], .53), lerp(a[1], c[1], .53)], r = Math.min(clamp(m * .3, 15, 62), uzaklik(ana, ...o) - 26, uzaklik(basD, ...o) - 24, Math.hypot(o[0] - c[0], o[1] - c[1]) - 42, ...KOL.map(k => Math.abs(k.x(o[1]) - o[0]) * .98 - 21), ...yuv.map(q => Math.hypot(q[0] - o[0], q[1] - o[1]) - q[2] - 34)); if (!en || r > en[2]) en = [...o, r]
      }
      const [x, v, r] = en; yuv.push(en); delik.push(Array.from({ length: 40 }, (_, i) => [x + r * Math.cos(i / 40 * 2 * PI), v + r * Math.sin(i / 40 * 2 * PI)]))
    }
    const ust = () => 847, yuv7 = d => d < 7 ? 7 - Math.sqrt(49 - (7 - d) ** 2) : 0, alt = (x, v, d) => v > 620 ? lerp(819, 837, smooth(12, 20, d)) : 837
    const govde = yat(levha({ hat, delik, ust, alt, adim: 70, sinir: 16, delikSinir: 9, halka: [12.5, 20], eps: .8 }))
    const tabla = yat(levha({ hat: [[703.6, on], ...tb.slice().reverse(), [-703.6, on]], ust: (x, v, d) => 862 - yuv7(d), alt: (x, v) => v > vAgraf(x) - TABLA - 9 ? 838 : 852.2, adim: 90, sinir: 12, halka: [.8, 2.4, 4.6, 7.2], eps: .3 }))
    const bB = egri([[HB[0][0] - 26, HB[0][1] + 27], HB[0], HB[1], [HB[1][0] + 16, HB[1][1] - 17]], 24), bG = kesitler(bB.map((p, i) => { const nx = w[0], nv = w[1], q = Math.min(1, Math.min(i, 24 - i) / 2.5), h = lerp(850, 868, Math.sqrt(q)), k = lerp(.5, 1, q); return [[-26, 845], [-20, 850], [-15, h - 4], [-12, h - .8], [-9, h], [9, h], [12, h - .8], [15, h - 4], [20, 850], [26, 845]].map(([a, y]) => [p[0] + nx * a * k, y, Z0 - p[1] - nv * a * k]) }), { kirik: 50 })
    // dökümün kalın dudakları
    const dudak = (p, r, n) => boru((n ? ornekHat(p, n) : p).map(([x, v]) => [x, plakaY(x, v) - .5, Z0 - v]), r, { kenar: 8, kapali: true, n: n || p.length })
    const ek = [dudak(ana, 4.2, 190), dudak(basD, 4.2, 60), ...yuv.map(([x, v, r]) => torna([[r + 11, -3], [r + 11, .6], [r + 8.6, 4.2], [r + 5, 5.4], [r + 1.5, 4.4], [r - 1, 1], [r - 3, -6]], { dilim: 44, kirik: 60 }).translate(x, 847, Z0 - v))]
    // çevre kaburgası
    const cv = icHat(56, 300).filter((_, i) => !(i % 2)); const cev = cv.filter((p, i) => !i || p[1] > 560); ek.push(boru(cev.map(([x, v]) => [x, 848, Z0 - v]), 6, { kenar: 8, n: 110 }))
    // kollar
    const son = icHat(50, 230) // kollar gövdeye 50 mm kala biter
    const kolG = KOL.map((k, i) => {
      let v1 = 600; while (v1 < 2050 && icinde(son, k.x(v1), v1)) v1 += 4
      const n1 = BOL[i + 1], vK = TEL[n1].vH - pay(n1), vO = Math.min(vAgraf(k.x(480)) + 7, 485), K = [], vs = []; for (let i = 0; i <= 12; i++) vs.push(lerp(on + 5, 300, i / 12)); for (let v = 318; v < v1 - 116; v += 22) vs.push(v); if (!k.bas) vs.push(vO - 2, vO + 10, vO + 22, vK - 14, vK, vK + 14); else vs.push(355, 368, 380, 470, 500); for (let i = 0; i <= 12; i++) vs.push(lerp(v1 - 112, v1, i / 12)); vs.sort((a, b) => a - b)
      for (const v of vs.filter((v, i) => !i || v - vs[i - 1] > 2)) {
        const x = k.x(v), sx = (k.x(v + 1) - k.x(v - 1)) / 2, c = 1 / Math.hypot(1, sx), nx = c, nv = -sx * c, bas = k.bas
        let t = lerp(860, 906, smooth(on - 6, on + 62, v)), a = v < vAgraf(x) - TABLA ? 857 : 842
        if (bas) { t = lerp(t, 926, smooth(400, 500, v)); a = lerp(a, 893, smooth(362, 384, v)); a = lerp(a, 842, smooth(v1 - 100, v1 - 60, v)) } else a = lerp(a, 866, smooth(vO - 2, vO + 20, v) * (1 - smooth(vK - 12, vK + 12, v)))
        t = lerp(t, 845.6, smooth(v1 - 112, v1, v)); a = Math.min(a, t - 5)
        const w = bas ? lerp(6, 8, smooth(500, 700, v)) + 7 * smooth(v1 - 120, v1, v) : lerp(5.4, 7.5, smooth(600, 800, v)) + 7 * smooth(v1 - 120, v1, v), h = t - a, r = Math.min(4, h * .4), s = [[-w, a], [-w * .8, t - r], [-w * .62, t - r * .3], [-w * .3, t], [w * .3, t], [w * .62, t - r * .3], [w * .8, t - r], [w, a]]
        K.push(s.map(([q, y]) => [x + nx * q, y, Z0 - v - nv * q]))
      }
      return kesitler(K, { kirik: 38 })
    })
    // kapo: son iki bölümde tellerin üstünden bastıran çubuk
    const kp = []; for (const [xa, xb] of [[KOL[2].x(495), KOL[3].x(495)], [KOL[3].x(497), 690]]) { const K = []; for (let i = 0; i <= 12; i++) { const x = lerp(xa, xb, i / 12), v = vAgraf(Math.min(x, 620)); K.push([[-1.2, 860.7], [1.2, 860.7], [9, 872], [10, 886], [6, 894], [-9, 894], [-14, 887], [-13, 873]].map(([a, y]) => [x, y, Z0 - v - a])) } kp.push(kesitler(K, { kirik: 50 })) } kp.push(kutu(26, 56, 60, 4, 687, 868, Z0 - 502))
    // vidalar
    const vd = [], cevre = icHat(44, 262), toplam = ornekHat(cevre, 25, true); for (const [x, v] of toplam) if (!KOL.some(k => Math.abs(k.x(v) - x) < 22 && v > 700)) vd.push([x, plakaY(x, v) - .3, Z0 - v, 1]); for (const x of [-560, -430, -210, -60, 110, 250, 380, 520, 640]) vd.push([x, plakaY(x, 236) - .3, Z0 - 236.5, .72])
    const vg = torna([[0, -2], [11.5, -2], [11.5, 1.4], [8.2, 2], [8.2, 5.6], [7, 7], [3.6, 8.2], [0, 8.5]], { dilim: 10, kirik: 60 }), yarik = vd.map(([x, y, z, s], i) => kutu(12 * s, 1, 1.7 * s, 0, 0, 0, 0).rotateY(i * 1.7).translate(x, y + 8.1 * s, z))
    // agraflar
    const ga = birlestir(yandan(yuvarla([[-4, -10], [-4, 5], [-2.6, 7.6], [2.6, 7.6], [4, 5], [4, -10]], 1, 2), 12, {}, 0, 0), silindir(3.6, 14, 'y', 0, -16, 0, 8)), an = 61
    this.ekle('dokum-cerceve', [ag(birlestir(govde, tabla, bG, ek, kolG, kp), demir), golgesiz(ornekli(vg, M.pirinc({ roughness: .24 }), vd.length, i => matris(vd[i][0], vd[i][1], vd[i][2], 0, vd[i][3], vd[i][3], vd[i][3]))), golgesiz(ag(birlestir(yarik), M.kaucuk({ color: '#3a2410' }))), golgesiz(ornekli(ga, M.pirinc(), an, i => { const t = TEL[i]; return matris(t.x(t.vA), t.yA, Z0 - t.vA, 0, [.55, .8, 1][t.k - 1]) }))], { sok: [0, 1440, 0], sira: .5, uc: [yuv[2][0], 851, Z0 - yuv[2][1] - yuv[2][2] - 6] })
  }

  // ---------- teller, akort pimleri ----------
  _teller() {
    const cel = [], bak = [], pim = [], bag = []
    for (const t of TEL) for (let j = 0; j < t.k; j++) {
      const o = t.kay(j), x = v => t.x(v) + o, sira = t.k === 3 ? j : t.k === 2 ? j : t.n & 1, vP = t.vA - 62 - 24 * sira, yp = plakaY(x(vP), vP), p = [], T = [], r = [], ek = (v, y, tt, rr) => { p.push([x(v), y, v]); T.push(tt); r.push(rr) }
      pim.push([x(vP) + 4.2, yp - .5, Z0 - vP]); bag.push([x(t.vH) + 2.2, plakaY(x(t.vH), t.vH), Z0 - t.vH])
      ek(vP, yp + 9.4, 0, t.rs); ek(t.vA, t.yA, 0, t.rs); const L = t.vB - t.vA, m = Math.round(clamp(L / 85, 3, 15)); for (let i = 1; i <= m; i++) ek(lerp(t.vA, t.vB, i / m), lerp(t.yA, t.yB, i / m), i / m, t.rs); ek(t.vB + 22, t.yB, 1, t.rs); ek(t.vH, plakaY(x(t.vH), t.vH) + 3.4, 1, t.rs)
      cel.push({ p, t: T, r: t.rs, ri: r, no: t.n })
      if (t.n < 20) { const a = t.vA + 20, b = t.vB - 14, q = [], qt = [], qr = []; for (let i = 0; i <= 16; i++) { const v = lerp(a, b, i / 16); if (!i) { q.push([x(v - 2), t.y(v - 2), v - 2]); qt.push((v - 2 - t.vA) / L); qr.push(t.rs) } q.push([x(v), t.y(v), v]); qt.push((v - t.vA) / L); qr.push(t.rd); if (i === 16) { q.push([x(v + 2), t.y(v + 2), v + 2]); qt.push((v + 2 - t.vA) / L); qr.push(t.rs) } } bak.push({ p: q, t: qt, ri: qr, no: t.n }) }
    }
    this.uTel = { uG: { value: new Array(N).fill(0) }, uF: { value: 0 } }
    const a = ag(telGeo(cel, 4, Z0), titre(M.celik({ color: '#d4d6d9', roughness: .22 }), this.uTel, N)), b = ag(telGeo(bak, 8, Z0), titre(M.bakir({ color: '#d07a45', roughness: .27 }), this.uTel, N, 1.15))
    const bg = silindir(1.9, 11, 'y', 0, 3.5, 0, 7)
    this.ekle('teller', [a, b, golgesiz(ornekli(bg, M.pirinc(), bag.length, i => matris(bag[i][0], bag[i][1], bag[i][2], .16)))], { sok: [0, 1830, 0], sira: .4, uc: [TEL[8].x(1300), 878, Z0 - 1300] })
    this.ekle('akort-pimleri', ornekli(akortPimi(false), M.nikel({ roughness: .26 }), pim.length, i => matris(...pim[i])), { sok: [0, 1420, 900], sira: .42, uc: [pim[150][0], pim[150][1] + 36, pim[150][2]] })
  }

  // ---------- klavye ----------
  _klavye() {
    const fil = M.fildisi({ color: '#ece5d6' }), ahs = M.hamLadin({ yon: 'z', a: '#ecd2a2', b: '#c99f62' }), siy = M.lake({ color: '#0a0a0b', roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }), ZK = Z0 - K0[0], YK = YM + K0[1], yerel = g => g.translate(0, -YK, -ZK)
    const KUY = { 0: [0, 14.4], 2: [4.53, 19.04], 4: [9.17, 24], 5: [0, 13.34], 7: [3.47, 16.73], 9: [6.85, 20.09], 11: [10.22, 24] }, OFS = { 1: 21.25, 3: 49.46, 6: 90.9, 8: 117.86, 10: 144.8 }
    this.tuslar = []; const tur = new Map(), siyahlar = []; let w = 0
    for (let n = 0; n < N; n++) {
      const pc = (21 + n) % 12; if (pc in OFS) { const xC = -612.5 + (w - [0, 1, 0, 2, 0, 0, 4, 0, 5, 0, 6][pc]) * BEYAZ; this.tuslar.push({ n, siyah: true, x: xC + OFS[pc], orta: xC + OFS[pc] }); siyahlar.push(n); continue }
      const k = n === 0 ? [0, 20.09] : n === 87 ? [0, 24] : KUY[pc], ad = k.join(), x = -612.5 + w * BEYAZ; this.tuslar.push({ n, siyah: false, x, orta: x + (k[0] + Math.min(k[1], BEYAZ)) / 2 }); if (!tur.has(ad)) tur.set(ad, { k, l: [] }); tur.get(ad).l.push(n); w++
    }
    this._tusAg = [] // { m, l: nota listesi }
    const kaydet = (g, mat, l, f) => { const m = ornekli(g, mat, l.length, i => f(l[i])); m.userData.notalar = l.map(n => 21 + n); l.forEach((n, i) => { (this.tuslar[n].ag ||= []).push([m, i, f(n).clone()]) }); this._tusAg.push(m); return m }
    const duz = n => new THREE.Matrix4().makeTranslation(this.tuslar[n].x, YK, ZK), hepsi = []
    for (const { k, l } of tur.values()) {
      const a = plan(tusHat(k[0], k[1], 39.6, 238), 727, 730, { pah: .6, pahSeg: 1 }), f = kutu(22.86, 20, 1.6, 0, 11.78, 717.4, Z0 - 40.7), b = plan(tusHat(k[0], k[1], 41, 238, .2), 704, 727.1)
      hepsi.push(golgesiz(kaydet(gruplu(yerel(birlestir(a, f)), yerel(b)), [fil, ahs], l, duz)))
    }
    const K = []; for (const [v, t] of [[93.6, 50.4], [94, 53], [95.6, 57], [97.3, 60], [99.2, 61.6], [101.4, 62], [238, 62]]) { const h = t - 48, q = y => 5.65 - .95 * (y - 48) / 14, r = Math.min(1.5, h * .4), y = o => YM + o, z = Z0 - v; K.push([[-q(48), y(48), z], [-q(t - r), y(t - r), z], [-q(t) + r * .3, y(t - r * .3), z], [-q(t) + r, y(t), z], [q(t) - r, y(t), z], [q(t) - r * .3, y(t - r * .3), z], [q(t - r), y(t - r), z], [q(48), y(48), z]]) }
    hepsi.push(kaydet(gruplu(yerel(birlestir(kesitler(K, { kirik: 44 }), kutu(9.9, 13, 144.6, 0, 0, YM + 41.7, Z0 - 166.6))), yerel(kutu(9.6, 12, 144, 0, 0, YM + 30, Z0 - 167))), [siy, ahs], siyahlar, duz))
    // tuş çubukları: arkaya doğru çekiç hattına açılır (kaykılma matriste)
    const cub = yandan([[234, YM + 24.2], [234, YM + 46.5], [548, YM + 46.5], [548, YM + 24.2]], 11.4), dug = yandan([[268, YM + 46], [270, YM + 52.5], [290, YM + 52.5], [292, YM + 46]], 7.4), kap = torna([[0, 0], [2.6, 0], [2.6, 5.4], [4.5, 5.8], [4.5, 9.4], [0, 11]], { dilim: 6 }).translate(0, YM + 46.5, Z0 - 410)
    const tut = yandan([[513.4, YM + 86], [511.4, YM + 77], [514.4, YM + 65], [525, YM + 64], [526, YM + 80], [524.6, YM + 86]], 8.4), tt = boru([[0, YM + 66, Z0 - 521], [0, YM + 55, Z0 - 523.5], [0, YM + 45, Z0 - 529]], 1.5, { kenar: 5, n: 3, uc: false })
    const egik = n => { const t = this.tuslar[n], s = (XH[n] - t.orta) / (545 - 190); return new THREE.Matrix4().set(1, 0, -s, t.orta + s * (K0[0] - 190), 0, 1, 0, YK, 0, 0, 1, ZK, 0, 0, 0, 1) }
    const H = Array.from({ length: N }, (_, i) => i); hepsi.push(golgesiz(kaydet(gruplu(yerel(birlestir(cub, dug, tut)), yerel(birlestir(kap, tt))), [ahs, M.pirinc()], H, egik)))
    // tuş çerçevesi
    const R = (v0, v1, y0, y1) => yandan(yuvarla([[v0, y0], [v0, y1], [v1, y1], [v1, y0]], 2, 2), 1230, {}), cer = [R(48, 96, 655.4, 691), R(256, 304, 655.4, 702.4), R(462, 512, 655.4, 700)]; for (const x of [-606, -205, 205, 606]) cer.push(kutu(46, 16, 462, 1, x, 663.5, Z0 - 280))
    const kc = [kutu(1220, 4, 20, 1, 0, 693, Z0 - 70), kutu(1220, 1.7, 18, .5, 0, 703.2, Z0 - 280), kutu(1220, 4.2, 40, 1.4, 0, 702, Z0 - 487)]
    this.ekle('klavye', [...hepsi, golgesiz(ag(birlestir(cer), M.hamAkcaagac({ a: '#d9b37e', b: '#af8450', yon: 'x' }))), golgesiz(ag(birlestir(kc), M.kece('#7d1822'))), golgesiz(ornekli(torna([[2.3, 20], [2.3, 57], [1.2, 59.6], [0, 60]], { dilim: 7 }), M.celik(), N, n => matris(this.tuslar[n].orta + (XH[n] - this.tuslar[n].orta) * 90 / 355, YM, ZK)))], { sok: [0, -40, 900], sira: .1, uc: [this.tuslar[60].orta, 730, Z0 - 60] })
    // klavye kapağı
    const pr = yuvarla([[192, 752], [190.6, 764], [193, 790], [203, 846], [212.5, 900], [218.4, 933], [224.5, 941], [233, 940], [236, 931], [226, 876], [212, 800], [208, 766], [206, 754], [199, 748.6]], [4, 6, 20, 30, 20, 8, 4, 4, 5, 20, 30, 8, 4, 5], 4), kk = yandan(pr, 1408, { pah: 1.4, pahSeg: 2 }), egim = Math.atan2(212.5 - 203, 900 - 846)
    const yazi = ag(new THREE.PlaneGeometry(330, 82.5), altinYazi()); yazi.position.set(0, 853, Z0 - 204.3 + 1.1); yazi.rotation.x = -egim
    this.ekle('klavye-kapagi', [ag(kk, M.lake()), golgesiz(yazi), golgesiz(ag(kutu(1222, 6, 6, 1.5, 0, 746.6, Z0 - 199), M.kece('#b3202c')))], { sok: [0, 290, 1000], sira: .05, kabuk: true, uc: [150, 860, Z0 - 204] })
  }

  // ---------- çekiç, kaldıraç, susturucu ----------
  _mekanik() {
    const H = i => i, akca = mAkca(), cg = cekicGeo(false), kg = kaldiracGeo(false), Zh = Z0 - H0[0], Yh = YM + H0[1], xs = n => XH[n]
    this.cekOlc = TEL.map(t => { const n = t.n, u = n / 87; return [lerp(1.06, .82, u), (t.y(TV) - t.rd - Yh) / 54.5, lerp(1.02, .74, u)] })
    const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(); this._sapM = (n, th) => matris(xs(n), Yh, Zh, th, 1, 1, 1, m1); this._basM = (n, th) => { const [a, b, c] = this.cekOlc[n]; matris(0, 0, -130, 0, a, b, c, m2); return m1.multiplyMatrices(matris(xs(n), Yh, Zh, th, 1, 1, 1, m1), m2) }
    const sp = ornekli(gruplu(cg.sap, cg.topuz), [akca, M.deri('#c08f58', { roughness: .95 })], N, n => this._sapM(n, TH0)), bs = ornekli(gruplu(cg.kalip, cg.kece, cg.alt), [M.hamAkcaagac({ a: '#d3a068', b: '#9c6636', yon: 'y' }), M.kece('#f1eadb'), M.kece('#b3202c')], N, n => this._basM(n, TH0))
    this.ekle('cekicler', [sp, bs], { sok: [0, 880, 900], sira: .22, ic: true, uc: [XH[58], Yh + 20, Zh - 130] }); this._sap = sp; this._bas = bs
    // kaldıraç takımı: itici ve tekrar kolu birlikte
    const itg = yandan(iticiHat.filter((_, i) => i % 2 === 0 || i > 5 && i < 8), 4, {}, 0, 0).translate(0, J0[1] - W0[1], W0[0] - J0[0]), tkg = tekrarGeo(false).translate(0, P0[1] - W0[1], W0[0] - P0[0])
    this._kalM = (n, tw) => matris(xs(n), YM + W0[1], Z0 - W0[0], tw, 1, 1, 1, m1); this._kal = ornekli(gruplu(birlestir(kg.ahsap, itg, tkg), kg.kece), [akca, M.kece('#b3202c')], N, n => this._kalM(n, 0))
    const fl = birlestir(yandan([[343, 118], [343, 131], [366, 132], [381, 129], [381, 121], [366, 118]], 8.6, {}, 0, 0), silindir(3.4, 3, 'y', 0, 132.4, -353, 6), silindir(2.2, 20, 'y', 0, 120, -373, 5), silindir(3.4, 5.6, 'y', 0, YB + 2.8, -376, 6), yandan([[462, 65], [464, 76], [470, 78], [477, 76], [479, 65]], 9.6, {}, 0, 0))
    const R = (v0, v1, y0, y1) => yandan(yuvarla([[v0, y0], [v0, y1], [v1, y1], [v1, y0]], 2.5, 3), 1262, {}).translate(0, YM, 0), ray = [R(338, 366, 100, 118), R(346, 380, 84, 95), R(459, 481, 57, 65), R(592, 612, 30, 48)]
    const ayak = [-628, ...KOL.map(k => k.x(420)), 628].map(x => yandan(yuvarla([[318, -24], [324, 20], [332, 60], [334, 84], [334, 114], [340, 119], [366, 119], [372, 110], [376, 95], [400, 84], [440, 70], [456, 66], [486, 66], [492, 40], [600, 34], [614, 30], [614, -24], [598, -24], [596, 20], [500, 22], [470, 40], [440, 52], [400, 62], [374, 66], [362, 54], [354, 14], [350, -24]], 8, 3), 5, {}, x).translate(0, YM, 0))
    const kolS = yandan([[-68, -5], [-68, 2], [-62, 4.5], [0, 6], [5, 3], [5, -4], [0, -6]], 8, {}, 0, 0), blok = kutu(7, 13, 9, 0, 0, 10, 50), ns = 69
    this._skM = (n, td) => matris(xs(n), YM + D0[1], Z0 - D0[0], -td, 1, 1, 1, m1); this._sk = ornekli(gruplu(kolS, blok), [akca, M.pirinc()], ns, n => this._skM(n, 0))
    this.ekle('mekanik', [this._kal, golgesiz(ornekli(fl, akca, N, n => matris(xs(n), YM, Z0))), golgesiz(this._sk), golgesiz(ag(birlestir(ray), M.hamAkcaagac({ a: '#c99f68', b: '#9c7140', yon: 'x' }))), ag(birlestir(ayak), mDemir())], { sok: [0, 590, 900], sira: .18, ic: true, uc: [XH[70], YM + 110, Z0 - 345] })
    // susturucular
    const kafa = yandan(yuvarla([[-24, 7], [-24, 17], [-20, 22], [20, 22], [24, 17], [24, 7]], [0, 1.6, 1.6, 1.6, 1.6, 0], 2), 10.4, { pah: .8, pahSeg: 1 }, 0, 0), ks = birlestir(kutu(9.6, 7.6, 20.5, 0, 0, 3.6, 12.6), kutu(9.6, 7.6, 20.5, 0, 0, 3.6, -12.6)), kr = kutu(10, 1.6, 47.4, 0, 0, 7.2, 0), VS = 552
    this._susM = (n, h) => { const t = TEL[n]; return matris(t.x(VS), t.y(VS) + t.rd * .3 + h, Z0 - VS, 0, 1, 1, lerp(1.02, .74, n / 68), m1) }
    this._sus = ornekli(gruplu(kafa, ks, kr), [M.lake({ roughness: .3 }), M.kece('#efe8d8'), M.kece('#a81f2b')], ns, n => this._susM(n, 0))
    this._teM = (n, h) => { const t = TEL[n], y = t.y(VS), a = YM + 66; return matris(t.x(VS) + (t.k === 1 ? 3.9 : t.k === 2 ? 0 : 2.1), (a + y + 12) / 2 + h, Z0 - VS, 0, 1, y + 12 - a, 1, m1) }; this._te = ornekli(silindir(.85, 1, 'y', 0, 0, 0, 6), M.celik(), ns, n => this._teM(n, 0))
    this.ekle('susturucular', [this._sus, golgesiz(this._te)], { sok: [0, 2090, 0], sira: .32, uc: [TEL[50].x(VS), 878, Z0 - VS] })
  }

  // ---------- kapak, destek, nota sehpası ----------
  _kapak() {
    const lake = M.lake(), r = 5, yv = d => d < r ? r - Math.sqrt(r * r - (r - d) ** 2) : 0, L = hat => levha({ hat, ust: (x, y, d) => 20 - yv(d), alt: (x, y, d) => yv(d * 2.2) * .5, adim: 90, sinir: 14, halka: [.7, 2, 4.8], eps: .12 })
    const X0 = -742, arka = icHat(-12, 500.6, -2)
    const ana = yat(L(yuvarla(arka, arka.map((_, i) => i === 0 || i === arka.length - 1 ? 3 : 0), 3))).translate(-X0, 0, 0), on = yat(L(yuvarla([[752, 204], [752, 499.6], [X0, 499.6], [X0, 204]], [14, 3, 3, 6], 5))).translate(-X0, -20.6, -(Z0 - 500))
    this.kapak = new THREE.Group(); this.kapak.position.set(X0, 991, 0); this.onKanat = new THREE.Group(); this.onKanat.position.set(0, 20.6, Z0 - 500); this.onKanat.add(ag(on, lake))
    const ms = silindir(2.6, 1486, 'x', 747, 20.4, Z0 - 500, 10), yuva = [torna([[0, -3], [6, -3], [7, -7], [9.4, -7], [11, -3], [17, -2], [17, 0], [0, 0]], { dilim: 28 }).translate(1032, 1, Z0 - 612)]
    const men = []; for (const v of [620, 1110, 1640]) { men.push(silindir(6, 84, 'z', -5, .5, Z0 - v, 16)); for (const s of [-1, 1]) men.push(kure(5, -5, .5, Z0 - v + s * 42, 10)); men.push(kutu(4, 26, 78, .8, -.6, 12, Z0 - v)) }
    this.kapak.add(ag(ana, lake), this.onKanat, ag(birlestir(ms, yuva, men), M.pirinc({ roughness: .22 })))
    this.ekle('kapak', this.kapak, { sok: [0, 2380, 0], sira: 0, kabuk: true, uc: null })
    // destek çubuğu
    this.dU = 905; const cb = torna([[0, 0], [8, 0], [9.5, 6], [9.5, 120], [11.5, 300], [11, 560], [8.6, this.dU - 60], [8, this.dU - 34], [0, this.dU - 34]], { dilim: 20 }), uc = torna([[0, this.dU - 40], [8.4, this.dU - 40], [8.8, this.dU - 36], [8.8, this.dU - 22], [5, this.dU - 14], [4.4, this.dU - 3], [0, this.dU]], { dilim: 20 })
    this.destek = new THREE.Group(); this.dB = V(690, 966, Z0 - 612); this.destek.position.copy(this.dB); this.destek.add(ag(cb, lake), ag(birlestir(uc, silindir(12, 15, 'z', 0, 0, 0, 24)), M.pirinc()))
    const yv2 = ag(birlestir(kutu(4, 40, 46, 1, 704 - 1, 962, Z0 - 612), kutu(26, 22, 4, 1, 692, 966, Z0 - 612 + 10.5), kutu(26, 22, 4, 1, 692, 966, Z0 - 612 - 10.5)), M.pirinc())
    this.ekle('kapak-destegi', [this.destek, yv2], { sok: [0, 2380, 0], sira: 0, uc: [430, 1310, Z0 - 612] })
    // nota sehpası
    const P = { pah: 1.4, pahSeg: 2 }, ray = [kutu(1409, 18, 20, 2, 0, 921, Z0 - 250)]; for (const s of [-1, 1]) ray.push(kutu(24, 16, 224, 2, s * 290, 922, Z0 - 368))
    const yr = bezier([[[410, 0], [410, 90], [418, 150], [396, 196]], [[396, 196], [372, 240], [300, 214], [214, 226]], [[214, 226], [120, 238], [70, 258], [0, 258]]], 14), tam = [...yr, ...yr.slice(0, -1).reverse().map(p => [-p[0], p[1]])]
    const oy = (x, y, w, h) => yuvarla([[x - w, y - h], [x + w, y - h], [x + w * .82, y + h], [x - w * .82, y + h]], 14, 5), pano = uzat(tam, 14, { ...P, delik: [oy(-262, 118, 74, 52), oy(262, 118, 74, 52)] }).translate(0, 2, 0)
    this.sehpa = new THREE.Group(); this.sehpa.position.set(0, 934, Z0 - 262); this.sehpa.add(ag(birlestir(pano, kutu(822, 9, 40, 3, 0, 3.5, 26)), lake))
    const kol = kutu(12, 135, 7, 2, 0, 67.5, 0); this.sKol = [-1, 1].map(s => { const m = ag(kol, lake); m.userData.x = s * 290; return m })
    this.ekle('nota-sehpasi', [ag(birlestir(ray), lake), this.sehpa, ...this.sKol, ag(birlestir(...[-1, 1].map(s => silindir(4.6, 60, 'x', s * 290, 934, Z0 - 262, 16))), M.pirinc())], { sok: [0, 1640, 900], sira: .06, uc: [330, 1130, Z0 - 340] })
  }

  // ---------- ayaklar, pedallar ----------
  _alt() {
    const lake = M.lake(), pr = M.pirinc({ roughness: .2 }), ayak = (x, v, ust) => {
      const K = [[70, 31], [96, 32.5], [440, 47], [446, 51], [452, 53], [460, 53], [466, 51], [472, 47.5], [482, 49], [500, 57], [514, 62], [522, 64.5], [534, 65.5], [606, 65.5]].map(([y, w]) => kareHalka(w, w, Math.min(7, w * .16), y > 500 ? y + ust - 608.5 : y > 430 ? y + (ust - 608.5) : y, 3)); K.push(kareHalka(65.5, 65.5, 7, ust, 3)); return kesitler(K, { kirik: 32 }).translate(x, 0, Z0 - v) }
    const teker = (x, v) => { const g = [kesitler([[62, 30], [64, 33.6], [92, 35], [95, 33]].map(([y, w]) => kareHalka(w, w, 5, y, 2)), { kirik: 30 }), silindir(10, 24, 'y', 0, 52, 0, 18), torna([[0, 41], [19, 41], [20, 44], [19, 47], [0, 47]], { dilim: 26 }), silindir(5, 40, 'x', 0, 27, 10, 14)]; for (const s of [-1, 1]) g.push(torna([[0, -7], [9, -7], [10, -5], [20, -4.4], [22, -6.5], [26, -6.5], [27, -5], [27, 5], [26, 6.5], [22, 6.5], [20, 4.4], [10, 5], [9, 7], [0, 7]], { eksen: 'x', dilim: 30 }).translate(s * 13, 27, 10)); g.push(kutu(6, 26, 14, 2, 0, 35, 6)); return birlestir(g).translate(x, 0, Z0 - v) }
    const Y = [[-610, 150, 608.5], [610, 150, 608.5], [-330, 1720, 677.5]]
    this.ekle('ayaklar', [ag(birlestir(Y.map(a => ayak(...a))), lake), ag(birlestir(Y.map(a => teker(a[0], a[1]))), pr)], { sok: [0, -640, 0], sira: .3, uc: [610, 330, Z0 - 150 + 42] })
    // lir
    const dir = s => { const K = [], c = egri([[52, 120], [84, 200], [108, 300], [98, 400], [66, 480], [70, 566]], 30), n = c.length; c.forEach(([x, y], i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, w = 11 + 5 * Math.cos(i / (n - 1) * 2 * PI) ** 2, d = 17, r = 4, h = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (let q = 0; q <= 2; q++) { const e = a0 + q / 2 * PI / 2; h.push([sx * (w - r) + Math.cos(e) * r, sz * (d - r) + Math.sin(e) * r]) } K.push(h.map(([p, z]) => [s * (x + nx * p), y + ny * p, Z0 - 214 + z])) }); return kesitler(K, { kirik: 32 }) }
    const kutuA = yandan(yuvarla([[172, 58], [168, 72], [170, 112], [178, 124], [252, 124], [258, 114], [258, 62], [252, 56]], [6, 8, 8, 6, 6, 6, 6, 6], 4), 286, { pah: 2.5, pahSeg: 3 }), ust = kutu(236, 44, 96, 4, 0, 587, Z0 - 214), bilezik = [kutu(190, 12, 44, 3, 0, 560, Z0 - 214)]
    const cub = []; for (const x of [-26, 0, 26]) cub.push(silindir(3.6, 446, 'y', x, 343, Z0 - 214, 12)); for (const s of [-1, 1]) cub.push(boru([[s * 92, 104, Z0 - 256], [s * 118, 330, Z0 - 372], [s * 140, 610, Z0 - 516]], 5.4, { kenar: 12, n: 14 }))
    const pedal = x => { const K = []; for (let i = 0; i <= 26; i++) { const u = i < 15 ? i / 15 * .86 : .86 + .14 * Math.sin((i - 14) / 12 * PI / 2), v = lerp(200, 72, u), w = lerp(9, 23, smooth(.35, .8, u)) * (u > .86 ? Math.sqrt(Math.max(.004, 1 - ((u - .86) / .1403) ** 2)) : 1), y = 82 + 9 * Math.sin(u * PI * .9) - 12 * smooth(.6, 1, u), h = lerp(6, 4.4, u) * (u > .86 ? Math.sqrt(Math.max(.05, 1 - ((u - .86) / .1403) ** 4)) : 1), hl = []; for (let j = 0; j < 14; j++) { const a = j / 14 * 2 * PI, c = Math.cos(a), s = Math.sin(a); hl.push([x + w * Math.sign(c) * Math.abs(c) ** .6, y + h * Math.sign(s) * Math.abs(s) ** .8, Z0 - v]) } K.push(hl) } return kesitler(K, { kirik: 65 }) }
    this.ekle('pedallar', [ag(birlestir(dir(1), dir(-1), kutuA, ust, bilezik), lake), ag(birlestir(cub, [-72, 0, 72].map(pedal)), pr)], { sok: [0, -640, 480], sira: .3, uc: [72, 88, Z0 - 95] })
  }

  /** Kapak 0 kapalı, 1 açık. Sırayla: ön kanat katlanır, sehpa kalkar, kapak yükselir; destek ucu kapağın altında kayar */
  kapakAc(t) {
    t = clamp(t); this._ac = t; const a = smooth(.4, 1, t) * 38 * PI / 180, k = smooth(0, .42, t), s = smooth(.3, .75, t)
    this.onKanat.rotation.x = -PI * k; this.kapak.rotation.z = a
    const kx = -742, ky = 991, D = [kx - this.dB.x, ky - this.dB.y], u = [Math.cos(a), Math.sin(a)], q = D[0] * u[0] + D[1] * u[1], r = -q - Math.sqrt(Math.max(0, q * q - D[0] ** 2 - D[1] ** 2 + this.dU ** 2)), px = kx + u[0] * r - this.dB.x, py = ky + u[1] * r - this.dB.y; this.destek.rotation.z = Math.atan2(-px, py)
    // sehpa panosu: 0 yatık, 1 dik (66 derece); destek kolları rayda kayar
    const f = lerp(0, 66 * PI / 180, s), qz = 130 * Math.cos(f), qy = 130 * Math.sin(f), ez = Math.sqrt(135 ** 2 - qy * qy); this.sehpa.rotation.x = -(PI / 2 - f)
    for (const m of this.sKol) { m.position.set(m.userData.x, 934, Z0 - 262 - qz - ez); m.rotation.x = Math.atan2(ez, qy) }
    const ds = this.parcalar.get('kapak-destegi'); if (ds) { ds.uc = V(this.dB.x + px * .55, this.dB.y + py * .55, this.dB.z); ds._k = null }
    const uc = this.parcalar.get('kapak'); if (uc) { const X = 1290, w = V(kx + u[0] * X, ky + u[1] * X, Z0 - 900); uc.uc = w; uc._k = null }
  }

  /** Raycaster kesişiminden nota (midi) ya da null */
  notaBul(k) { const l = k && k.object && k.object.userData.notalar; return l && k.instanceId != null ? l[k.instanceId] ?? null : null }

  /** nota: { midi, sure } */
  cal({ midi, sure = 1, tel } = {}) {
    if (midi == null) midi = tel > 20 ? tel : 60 + (tel || 0)
    const n = Math.round(midi) - 21; if (n < 0 || n >= N) return null
    const h = this._hal[n]; this._etkin.set(n, { t: 0, sure: Math.max(.1, sure), d0: h.d, th0: h.th, geri: h.d > 2 ? .045 : 0, vurdu: false }); return n
  }
  _notaYaz(n, d, th) {
    const h = this._hal[n]; h.d = d; h.th = th; const k = kinematik(d, th), rx = new THREE.Matrix4().makeRotationX(k.tk), m = new THREE.Matrix4(), isaret = q => { q.instanceMatrix.needsUpdate = true }
    for (const [q, i, b] of this.tuslar[n].ag) { q.setMatrixAt(i, m.multiplyMatrices(b, rx)); isaret(q) }
    this._sap.setMatrixAt(n, this._sapM(n, th)); this._bas.setMatrixAt(n, this._basM(n, th)); this._kal.setMatrixAt(n, this._kalM(n, k.tw)); isaret(this._sap); isaret(this._bas); isaret(this._kal)
    if (n < 69) { this._sk.setMatrixAt(n, this._skM(n, k.td)); this._sus.setMatrixAt(n, this._susM(n, k.kaldir)); this._te.setMatrixAt(n, this._teM(n, k.kaldir)); isaret(this._sk); isaret(this._sus); isaret(this._te) }
  }
  guncelle(t, dt) {
    this.uTel.uF.value = t * 97
    for (const [n, e] of this._etkin) {
      e.t += dt; const u = e.t - e.geri, bs = .062, br = .13; let d, th
      if (u < 0) { d = lerp(e.d0, 1.2, e.t / e.geri); th = lerp(e.th0, TH0, e.t / e.geri) } else if (u < Math.max(e.sure, .1)) {
        const q = clamp(u / bs), d1 = e.geri ? 1.2 : e.d0, h1 = e.geri ? TH0 : e.th0; d = lerp(d1, 10, q * (.35 + .65 * q)); th = q < 1 ? lerp(h1, 0, q ** 1.6) : lerp(0, CEK, smooth(0, 1, (u - bs) / .055))
        if (q >= 1 && !e.vurdu) { e.vurdu = true; this._tel.set(n, lerp(2.7, .4, n / 87)) }
      } else { const q = clamp((u - Math.max(e.sure, .1)) / br); d = 10 * (1 - smooth(0, 1, q)); th = lerp(CEK, TH0, smooth(.05, 1, q)); if (q >= 1) { d = 0; th = TH0; this._etkin.delete(n) } }
      this._notaYaz(n, d, th)
    }
    const G = this.uTel.uG.value
    for (const [n, g] of this._tel) { const acik = n > 68 || this._hal[n].d > 3.8, y = g * Math.exp(-dt / (acik ? lerp(2.4, .35, n / 87) : .06)); if (y < .012) { this._tel.delete(n); G[n] = 0 } else { this._tel.set(n, y); G[n] = y } }
  }
}
/** Açık ya da kapalı hattı eşit aralıkla n noktaya böler */
function ornekHat(p, n, acik = false) { const q = acik ? p : [...p, p[0]], L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const T = L[L.length - 1], o = []; let j = 0; for (let i = 0; i < n; i++) { const s = i / (acik ? n - 1 : n) * T; while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j] || 1); o.push([lerp(q[j][0], q[j + 1][0], f), lerp(q[j][1], q[j + 1][1], f)]) } return o }
/** Klavye kapağındaki altın yazı */
function altinYazi() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '600 128px Georgia, "Times New Roman", serif'; if ('letterSpacing' in x) x.letterSpacing = '6px'; x.fillText('Can Direği', 515, 118)
  x.fillRect(372, 214, 104, 3); x.fillRect(548, 214, 104, 3); x.save(); x.translate(512, 215.5); x.rotate(PI / 4); x.fillRect(-8, -8, 16, 16); x.restore()
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ color: '#f0c062', metalness: .7, roughness: .34, emissive: '#6b4a14', emissiveIntensity: .55, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
}
