// Üflemeliler: yan flüt (Böhm düzeni, do ayaklı) ve si bemol trompet. Ölçüler milimetre.
// Bu iki çalgı x ekseni boyunca uzanır: üfleme ucu -x. Flütte perdeler +z, trompette düğmeler +y yönüne bakar.
import Delaunator from 'delaunator'
import { THREE, V, lerp, clamp, smooth, icinde } from '../kit.js'
import { M } from '../malzeme.js'
import { Calgi, ag } from './parca.js'

const PI = Math.PI, TAU = PI * 2, DER = PI / 180

// ---------------------------------------------------------------- geometri takımı (bu dosyaya özel, hızlı ve normalleri kesin)
function yap(pos, nor, idx) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx)
  return g
}
/** Geometrileri tek parçada toplar (konum + normal) */
function topla(...gs) {
  gs = gs.flat(Infinity).filter(Boolean); let n = 0, m = 0
  for (const g of gs) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count }
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), I = new Uint32Array(m); let a = 0, b = 0
  for (const g of gs) {
    const c = g.attributes.position.count; p.set(g.attributes.position.array, a * 3); q.set(g.attributes.normal.array, a * 3)
    if (g.index) { const A = g.index.array; for (let i = 0; i < A.length; i++) I[b + i] = A[i] + a; b += A.length } else { for (let i = 0; i < c; i++) I[b + i] = a + i; b += c }
    a += c
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g
}
/** Yay boyu ile okunan yol: her noktada teğet ve burulmasız çerçeve verir. Uçların dışına düz uzar. */
class Yol {
  constructor(pts, ref = [0, 0, 1]) {
    const P = this.P = []; for (const p of pts) { const v = p.isVector3 ? p.clone() : V(...p); if (!P.length || P[P.length - 1].distanceTo(v) > .05) P.push(v) }
    const n = P.length, S = this.S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); this.L = S[n - 1]
    const T = this.T = P.map((p, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize())
    let k = V(...ref); if (Math.abs(k.dot(T[0])) > .95) k = Math.abs(T[0].y) < .9 ? V(0, 1, 0) : V(1, 0, 0)
    k.addScaledVector(T[0], -k.dot(T[0])).normalize(); const N = this.N = [k.clone()]
    for (let i = 1; i < n; i++) { const ax = T[i - 1].clone().cross(T[i]), s = ax.length(); if (s > 1e-7) k.applyAxisAngle(ax.normalize(), Math.atan2(s, T[i - 1].dot(T[i]))); k.addScaledVector(T[i], -k.dot(T[i])).normalize(); N.push(k.clone()) }
  }
  at(s) {
    const { P, S, T, N } = this, n = P.length; let p, t, k
    if (s <= 0 || s >= this.L) { const i = s <= 0 ? 0 : n - 1; t = T[i].clone(); k = N[i].clone(); p = P[i].clone().addScaledVector(t, s - S[i]) }
    else { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m } const u = (s - S[a]) / (S[b] - S[a]); p = P[a].clone().lerp(P[b], u); t = T[a].clone().lerp(T[b], u).normalize(); k = N[a].clone().lerp(N[b], u); k.addScaledVector(t, -k.dot(t)).normalize() }
    return { p, t, n: k, b: t.clone().cross(k) }
  }
  /** Eşit aralıklı noktalar */
  noktalar(adim = 3, s0 = 0, s1 = this.L) { const n = Math.max(1, Math.ceil((s1 - s0) / adim)), o = []; for (let i = 0; i <= n; i++) o.push(this.at(s0 + (s1 - s0) * i / n).p); return o }
}
/** Köşeleri R yarıçaplı yayla yuvarlanmış yol noktaları */
function koseli(pts, R, adim = 7) {
  pts = pts.map(p => p.isVector3 ? p : V(...p)); const out = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const b = pts[i], r = Array.isArray(R) ? R[i - 1] : R, d1 = pts[i - 1].clone().sub(b).normalize(), d2 = pts[i + 1].clone().sub(b).normalize(), a = Math.acos(clamp(d1.dot(d2), -1, 1))
    if (a > PI - 1e-3) { out.push(b); continue }
    const t = r / Math.tan(a / 2), st = b.clone().addScaledVector(d1, t), c = b.clone().add(d1.clone().add(d2).normalize().multiplyScalar(r / Math.sin(a / 2))), u = st.clone().sub(c).normalize(), w = d1.clone().negate(), top = PI - a, n = Math.ceil(top / DER / adim)
    for (let k = 0; k <= n; k++) { const q = top * k / n; out.push(c.clone().addScaledVector(u, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r)) }
  }
  out.push(pts[pts.length - 1]); return out
}
/**
 * Yol boyunca torna. profil: [[s, yarıçap], ...]; s artarken yüzey dışa, azalırken içe bakar (oyuk borular tek profille çizilir).
 * kirik: bu açıdan keskin profil köşeleri yumuşatılmaz.
 */
function tor(yol, profil, { dilim = 28, kirik = 32 } = {}) {
  if (!(yol instanceof Yol)) yol = new Yol(yol)
  const pos = [], nor = [], idx = [], kos = Math.cos(kirik * DER), n = profil.length, m = dilim + 1, C = [], Sn = []
  for (let j = 0; j <= dilim; j++) { const a = j / dilim * TAU; C.push(Math.cos(a)); Sn.push(Math.sin(a)) }
  const sn = []; for (let i = 0; i < n - 1; i++) { const ds = profil[i + 1][0] - profil[i][0], dr = profil[i + 1][1] - profil[i][1], l = Math.hypot(ds, dr); sn.push(l < 1e-9 ? null : [-dr / l, ds / l]) }
  const dg = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > kos, ort = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l] }
  let sira = 0
  const satir = (s, r, k) => {
    const f = yol.at(s)
    for (let j = 0; j <= dilim; j++) { const c = C[j], q = Sn[j], x = f.n.x * c + f.b.x * q, y = f.n.y * c + f.b.y * q, z = f.n.z * c + f.b.z * q; pos.push(f.p.x + x * r, f.p.y + y * r, f.p.z + z * r); nor.push(x * k[1] + f.t.x * k[0], y * k[1] + f.t.y * k[0], z * k[1] + f.t.z * k[0]) }
    return sira++
  }
  let son = -1
  for (let i = 0; i < n - 1; i++) {
    if (!sn[i]) continue
    const [s0, r0] = profil[i], [s1, r1] = profil[i + 1], o = i > 0 ? sn[i - 1] : null, g = i < n - 2 ? sn[i + 1] : null
    if (!dg(o, sn[i]) || son < 0) son = satir(s0, r0, sn[i])
    let ro = r0; const ekle = (s, r, k) => { const y = satir(s, r, k); for (let j = 0; j < dilim; j++) { const a = son * m + j, c = y * m + j; if (ro > 1e-6) idx.push(a, a + 1, c); if (r > 1e-6) idx.push(a + 1, c + 1, c) } son = y; ro = r }
    if (Math.abs(s1 - s0) > 1e-6 && yol.S.length > 2) { const A = yol.S.filter(s => s > Math.min(s0, s1) + 1e-3 && s < Math.max(s0, s1) - 1e-3); if (s1 < s0) A.reverse(); for (const s of A) ekle(s, lerp(r0, r1, (s - s0) / (s1 - s0)), sn[i]) }
    ekle(s1, r1, dg(sn[i], g) ? ort(sn[i], g) : sn[i])
  }
  return yap(pos, nor, idx)
}
const eksen = (p, d) => new Yol([V(...p), V(...p).add(V(...d).normalize())])
const XE = (y = 0, z = 0) => new Yol([[0, y, z], [1, y, z]]) // x ekseni boyunca yol: s = x
const YE = (x = 0, z = 0) => new Yol([[x, 0, z], [x, 1, z]]) // y ekseni boyunca yol: s = y
/** Nokta ızgarası: P[i][j], j kapalı halka. bak: ilk şeridin normali bu noktadan dışarı (yon=1) ya da içeri (yon=-1) bakar */
function izgara(P, { bak, yon = 1, kapali = true } = {}) {
  const n = P.length, m = P[0].length, pos = [], idx = [], N = new Float32Array(n * m * 3), M2 = kapali ? m : m - 1
  for (const r of P) for (const p of r) p.isVector3 ? pos.push(p.x, p.y, p.z) : pos.push(p[0], p[1], p[2])
  const yuz = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
  let isaret = 0
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < M2; j++) {
    const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m
    for (const [x, y, z] of [[a, b, c], [b, d, c]]) { const k = yuz(x, y, z), l = Math.hypot(...k); if (l < 1e-10) continue; idx.push(x, y, z); for (const q of [x, y, z]) { N[q * 3] += k[0]; N[q * 3 + 1] += k[1]; N[q * 3 + 2] += k[2] } if (i === 0 && bak) isaret += k[0] * (pos[x * 3] - bak.x) + k[1] * (pos[x * 3 + 1] - bak.y) + k[2] * (pos[x * 3 + 2] - bak.z) }
  }
  const ters = bak && isaret * yon < 0
  for (let i = 0; i < N.length; i += 3) { const l = (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1) * (ters ? -1 : 1); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  if (ters) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t }
  return yap(pos, N, idx)
}
/** Değişken elips kesitli kol: perde kolları, kancalar, halkalar. en/kal: t => yarı ölçü; ust: kalınlık yönü; yan: düzlemsel eğrilerde sabit genişlik yönü */
function kol(pts, en, kal, { ust = [0, 0, 1], n = 18, dilim = 12, us = .85, yuvar = true, yan = null } = {}) {
  pts = pts.map(p => p.isVector3 ? p : V(...p)); const c = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(...pts), L = c.getLength(), U = V(...ust), E = typeof en === 'function' ? en : () => en, K = typeof kal === 'function' ? kal : () => kal
  const ts = []; for (let i = 0; i <= n; i++) ts.push(i / n)
  const e0 = Math.min(.45, E(0) / L), e1 = Math.min(.45, E(1) / L); if (yuvar) for (const q of [.008, .04, .1, .2, .34, .52, .75]) ts.push(e0 * q, 1 - e1 * q); ts.sort((a, b) => a - b)
  const pos = [], nor = [], idx = [], m = dilim; let f = 1
  ts.forEach((t, i) => {
    const p = c.getPointAt(t), T = c.getTangentAt(t), s = yan ? V(...yan) : T.clone().cross(U).normalize(), u = s.clone().cross(T)
    if (yuvar) { const q = Math.min(1, t / e0, (1 - t) / e1); f = Math.max(.002, Math.sqrt(1 - (1 - q) * (1 - q))) }
    const w = E(t) * f, h = K(t) * f, uc = yuvar ? (t < e0 ? -(1 - t / e0) : t > 1 - e1 ? 1 - (1 - t) / e1 : 0) : 0
    for (let j = 0; j < m; j++) { const a = j / m * TAU, cs = Math.cos(a), sn = Math.sin(a), x = Math.sign(cs) * Math.abs(cs) ** us * w, y = Math.sign(sn) * Math.abs(sn) ** us * h; pos.push(p.x + s.x * x + u.x * y, p.y + s.y * x + u.y * y, p.z + s.z * x + u.z * y); const k = V().addScaledVector(s, cs * f / E(t)).addScaledVector(u, sn * f / K(t)).addScaledVector(T, uc / ((t < .5 ? e0 : e1) * L)).normalize(); nor.push(k.x, k.y, k.z) }
    if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + (j + 1) % m, C = i * m + j, d = i * m + (j + 1) % m; idx.push(a, b, C, b, d, C) }
  })
  for (const [u, s] of [[0, -1], [ts.length - 1, 1]]) { const T = c.getTangentAt(ts[u]), b = pos.length / 3; for (let j = 0; j < m; j++) { const k = (u * m + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); nor.push(T.x * s, T.y * s, T.z * s) } for (let j = 1; j < m - 1; j++) s > 0 ? idx.push(b, b + j, b + j + 1) : idx.push(b, b + j + 1, b + j) }
  return yonDuzelt(yap(pos, nor, idx))
}
/** Üçgen yönlerini köşe normallerine uydurur */
function yonDuzelt(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t } }
  return g
}
/** Tırtıllı bilezik: yol üzerinde s0..s1 arası, n diş */
function tirtil(yol, s0, s1, r, n, h = .35) {
  const pos = [], nor = [], idx = [], A = yol.at(s0), B = yol.at(s1), nk = (f, a, q) => f.p.clone().addScaledVector(f.n, Math.cos(a) * q).addScaledVector(f.b, Math.sin(a) * q)
  for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU, b = (i + 1) / n / 2 * TAU, ra = r + (i & 1 ? h : 0), rb = r + (i & 1 ? 0 : h), p = [nk(A, a, ra), nk(A, b, rb), nk(B, a, ra), nk(B, b, rb)], k = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(), v = pos.length / 3; for (const q of p) { pos.push(q.x, q.y, q.z); nor.push(k.x, k.y, k.z) } idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2) }
  return yap(pos, nor, idx)
}
const daire = (r, n = 40) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)])
const superEl = (a, b, us, n = 56) => Array.from({ length: n }, (_, i) => { const q = i / n * TAU, c = Math.cos(q), s = Math.sin(q); return [a * Math.sign(c) * Math.abs(c) ** (2 / us), b * Math.sign(s) * Math.abs(s) ** (2 / us)] })
/**
 * Delikleri gerçekten açık boru (x ekseni). delik: { fi, x, hat: [[enine, boyuna], ...] }, fi: +z'den -y'ye doğru açı.
 * R, r: dış ve iç yarıçap (sayı ya da x => sayı). orta: dikişin karşısındaki açı. duvar: delik kenarına et kalınlığı çizilsin
 */
function delikliBoru({ x0, x1, R, r, delik, orta = 0, adim = 2.1, boyAdim = 5, duvar = true, uc = true }) {
  const Rf = typeof R === 'function' ? R : () => R, rf = typeof r === 'function' ? r : () => r, R0 = Rf((x0 + x1) / 2), H = PI * R0, k = adim / boyAdim, P = [], D = []
  const nv = Math.ceil(2 * H / adim), nu = Math.ceil((x1 - x0) / boyAdim)
  for (let i = 0; i <= nv; i++) { const v = -H + 2 * H * i / nv; P.push([v, x0 * k], [v, x1 * k]) }
  for (let i = 1; i < nu; i++) { const u = lerp(x0, x1, i / nu) * k; P.push([-H, u], [H, u]) }
  for (const d of delik) { const q = d.hat.map(([l, b]) => [(d.fi - orta + Math.asin(clamp(l / Rf(d.x + b), -1, 1))) * R0, (d.x + b) * k]); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const p of q) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); e = Math.max(e, p[1]); P.push(p) } q.bb = [a, b, c, e]; D.push(q) }
  const icte = (x, y, pay) => D.some(q => { const b = q.bb; if (x < b[0] - pay || x > b[2] + pay || y < b[1] - pay || y > b[3] + pay) return false; if (icinde(q, x, y)) return true; return pay > 0 && q.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < pay * pay) })
  const hy = adim * .866; let sr = 0
  for (let y = x0 * k + hy * .8; y < x1 * k - hy * .4; y += hy, sr++) for (let x = -H + adim * (sr & 1 ? .5 : 1); x < H - adim * .3; x += adim) if (!icte(x, y, adim * .55)) P.push([x, y])
  const T = Delaunator.from(P).triangles, n = P.length, pos = [], nor = [], idx = []
  for (const [f, s] of [[Rf, 1], [rf, -1]]) for (const [v, u] of P) { const x = u / k, a = v / R0 + orta, q = f(x), y = -Math.sin(a), z = Math.cos(a); pos.push(x, y * q, z * q); nor.push(0, y * s, z * s) }
  for (let i = 0; i < T.length; i += 3) {
    const [a, b, c] = [T[i], T[i + 1], T[i + 2]], A = P[a], B = P[b], C = P[c], s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
    if (Math.abs(s) < 1e-6 || icte((A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, 0)) continue
    s > 0 ? idx.push(a, b, c, n + a, n + c, n + b) : idx.push(a, c, b, n + a, n + b, n + c)
  }
  const gs = [yap(pos, nor, idx)], nk = (q, f) => q.map(([v, u]) => { const x = u / k, a = v / R0 + orta, w = f(x); return V(x, -Math.sin(a) * w, Math.cos(a) * w) })
  if (duvar) for (const q of D) { const a = nk(q, Rf), b = nk(q, rf), m = V(); a.forEach(p => m.add(p)); gs.push(izgara([a, b], { bak: m.divideScalar(a.length), yon: -1 })) }
  if (uc) gs.push(tor(XE(), [[x0, rf(x0)], [x0, Rf(x0)]], { dilim: 48 }), tor(XE(), [[x1, Rf(x1)], [x1, rf(x1)]], { dilim: 48 }))
  return topla(gs)
}
/** Yükseltilmiş ton deliği bacası: boru yüzeyinden pahla yükselir, ağzı kıvrıktır. fi, x: yer; h: iç yarıçap; ust: ağız yüksekliği (eksenden) */
function baca({ fi, x, h, R, r, ust, et = .4, f = 1.1, n = 40 }) {
  const A = V(0, -Math.sin(fi), Math.cos(fi)), B = V(0, Math.cos(fi), Math.sin(fi)), dw = h + et, zR = q => Math.sqrt(Math.max(.01, R * R - q * q)), zr = q => Math.sqrt(Math.max(.01, r * r - q * q)), P = [], rb = .55
  const sat = fn => P.push(Array.from({ length: n }, (_, j) => { const t = j / n * TAU, c = Math.cos(t), s = Math.sin(t), [q, z] = fn(c, s); return V(x + s * q, 0, 0).addScaledVector(B, c * q).addScaledVector(A, z) }))
  for (const t of [0, .2, .4, .6, .8, 1]) sat(c => { const zb = zR(dw * c), f2 = Math.min(f, (ust - 1 - zb) * .8), a = [dw + f, zR((dw + f) * c)], b = [dw, zb], e = [dw, zb + Math.max(.1, f2)], u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * e[0], u * u * a[1] + 2 * u * t * b[1] + t * t * e[1]] })
  sat(() => [dw, ust - 1.15])
  for (let i = 0; i <= 8; i++) { const a = lerp(-.9, PI, i / 8); sat(() => [h + .5 + rb * Math.cos(a), ust - rb + rb * Math.sin(a)]) }
  sat(() => [h, ust - 1]); sat(c => [h, zr(h * c)]); sat(c => [dw + f + .04, zr((dw + f) * c) - .01])
  return izgara(P, { bak: V(x, 0, 0).addScaledVector(A, R * .6), yon: 1 })
}
const bacaKenar = h => h < 5 ? 32 : 40, bacaHat = h => daire(h + .4 + 1.1, bacaKenar(h))
/** Piston ekseni çevresindeki silindire oturtur: boru ucu kovan ya da piston yüzeyine tam değer. ic: silindirin içi mi kalacak dışı mı */
function oturt(g, X, ro, yon, ic) {
  const P = g.attributes.position, d = V(...yon)
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) - X, z = P.getZ(i), e = Math.hypot(x, z); if (ic ? e <= ro : e >= ro) continue
    const a = x * d.x + z * d.z, l = x * d.z - z * d.x; if (ic && a < 0) continue
    const k = Math.sqrt(Math.max(.05, ro * ro - l * l)) - a; P.setX(i, P.getX(i) + d.x * k); P.setZ(i, z + d.z * k)
  }
  return g
}
const pchip = (X, Y) => x => { let i = 0; while (i < X.length - 2 && X[i + 1] < x) i++; const h = X[i + 1] - X[i], t = clamp((x - X[i]) / h), eg = j => j < 1 || j > X.length - 2 ? (Y[Math.min(X.length - 1, j + 1)] - Y[Math.max(0, j - 1)]) / (X[Math.min(X.length - 1, j + 1)] - X[Math.max(0, j - 1)]) : (() => { const a = (Y[j] - Y[j - 1]) / (X[j] - X[j - 1]), b = (Y[j + 1] - Y[j]) / (X[j + 1] - X[j]); return a * b <= 0 ? 0 : 2 * a * b / (a + b) })(), m0 = eg(i) * h, m1 = eg(i + 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * m1 }

// ================================================================ FLÜT
const E0 = -266.5 // üfleme deliğinin merkezi
const boehm = n => E0 + 670 * 2 ** (-n / 12) - 68.5 // Böhm'ün ton deliği dizisi: n yarım ses yukarıdaki deliğin yeri
const FR = 9.9, Fr = 9.45, AGIZ = 12.2 // boru dış ve iç yarıçapı, baca ağzının eksenden yüksekliği
const ANA = [-15.6, 10.2], TRIL = [-18.6, 5], ALT = [-17.2, -3.2], AYAK = [13.9, 12.5] // millerin (y, z) yeri
/** Perdeler. x, fi: delik yeri; h: delik; c: kapak yarıçapı; mil: döndüğü mil; acik: durağan halde açık mı; halka: Fransız tipi delikli kapak */
const PERDE = [
  { ad: 'cis', x: -25, fi: 0, h: 3.9, c: 5.5, mil: ANA, m: [-34, -14.6], nota: 73, acik: 1 },
  { ad: 'do', x: -1.5, fi: 0, h: 5.7, c: 7.7, mil: ANA, m: [-10.2, 9], nota: 72, acik: 1 },
  { ad: 'sib', x: boehm(11), fi: 0, h: 6.7, c: 8.6, mil: ANA, m: [9.4, 30.2], nota: 70, acik: 1 },
  { ad: 'la', x: boehm(10), fi: 0, h: 6.8, c: 8.8, mil: ANA, m: [30.6, 49.6], nota: 69, acik: 1, halka: 1 },
  { ad: 'sol', x: boehm(9), fi: 0, h: 6.9, c: 8.8, mil: ANA, m: [54.4, 74.8], nota: 67, acik: 1, halka: 1 },
  { ad: 'sol2', x: boehm(8), fi: 0, h: 6.9, c: 8.8, mil: ANA, m: [78.2, 97.4], nota: 67, acik: 1 },
  { ad: 'fas', x: boehm(7), fi: 0, h: 7, c: 8.8, mil: ANA, m: [102, 124.6], nota: 66, acik: 1 },
  { ad: 'fa', x: boehm(6), fi: 0, h: 7, c: 8.8, mil: ANA, m: [125, 150.4], nota: 65, acik: 1, halka: 1 },
  { ad: 'mi', x: boehm(5), fi: 0, h: 7, c: 8.8, mil: ANA, m: [155.4, 180], nota: 64, acik: 1, halka: 1 },
  { ad: 're', x: boehm(4), fi: 0, h: 7, c: 8.8, mil: ANA, m: [183.6, 203.2], nota: 62, acik: 1, halka: 1 },
  { ad: 'bas', x: 1.5, fi: 160 * DER, h: 6.7, c: 8.6, mil: ALT, m: [-9.5, 13], nota: 71, acik: 1 },
  { ad: 'solis', x: boehm(8), fi: 160 * DER, h: 6.9, c: 8.6, mil: ALT, m: [77, 98], nota: 68, acik: 0 },
  { ad: 'tril1', x: -48.5, fi: 42 * DER, h: 3.7, c: 5.3, mil: TRIL, m: [-54.5, -42.5], nota: 74, acik: 0 },
  { ad: 'tril2', x: -63.5, fi: 42 * DER, h: 3.7, c: 5.3, mil: TRIL, m: [-69.5, -57.5], nota: 75, acik: 0 },
]
const AYAKP = [
  { ad: 'dis', x: boehm(3), fi: -118 * DER, h: 7, c: 8.7, mil: AYAK, m: [215.6, 233], nota: 63, acik: 0 },
  { ad: 'adis', x: boehm(2), fi: 8 * DER, h: 7.1, c: 8.8, mil: AYAK, m: [243.6, 275], nota: 61, acik: 1 },
  { ad: 'ado', x: boehm(1), fi: 8 * DER, h: 7.1, c: 8.8, mil: AYAK, m: [275.4, 306], nota: 60, acik: 1 },
]
/** Parmak düzeni. T baş parmak, 1 2 3 sol el, 4 5 6 sağ el, g sol diyez, d re diyez, c do diyez ayağı, C do ayağı, t u tril perdeleri */
const PARMAK = {
  60: 'T123456C', 61: 'T123456c', 62: 'T123456', 63: 'T123456d', 64: 'T12345d', 65: 'T1234d', 66: 'T1236d', 67: 'T123d', 68: 'T123gd', 69: 'T12d', 70: 'T14d', 71: 'T1d', 72: '1d', 73: 'd',
  74: 'T23456', 75: 'T23456d', 76: 'T12345d', 77: 'T1234d', 78: 'T1236d', 79: 'T123d', 80: 'T123gd', 81: 'T12d', 82: 'T14d', 83: 'T1d', 84: '1d', 85: 'd',
  86: 'T23d', 87: 'T123g456d', 88: 'T1245d', 89: 'T134d', 90: 'T136d', 91: '123d', 92: '23gd', 93: 'T24d', 94: 'T4u', 95: 'T13t', 96: '123g4',
}
/** Parmağın bastığı ya da açtığı kapaklar (bağlı perdeler birlikte iner) */
const BAGLI = { T: ['bas'], 1: ['do', 'cis'], 2: ['la', 'sib'], 3: ['sol', 'sol2'], 4: ['fa', 'fas', 'sib'], 5: ['mi', 'fas'], 6: ['re', 'fas'], g: ['solis', 'solisKol'], d: ['dis'], c: ['adis'], C: ['ado', 'adis'], t: ['tril1'], u: ['tril2'] }
/** Her temel notanın sesi hangi delikten çıkar */
const CIKIS = { 61: 'ado', 62: 'adis', 63: 'dis', 64: 're', 65: 'mi', 66: 'fa', 67: 'fas', 68: 'solis', 69: 'sol', 70: 'la', 71: 'sib', 72: 'bas', 73: 'cis' }

/** Perdenin yerel düzlemi: a delik ekseni, b mile doğru, pb/pa mil yeri, yon açılma dönüşünün işareti */
function duzlem(p) {
  const a = V(0, -Math.sin(p.fi), Math.cos(p.fi)), m = V(0, ...p.mil); let b = V(0, a.z, -a.y); if (b.dot(m) < 0) b.negate()
  return { a, b, pb: b.dot(m), pa: a.dot(m), yon: V(1, 0, 0).cross(b).dot(a) < 0 ? 1 : -1, nk: (x, q, z) => V(x, 0, 0).addScaledVector(b, q).addScaledVector(a, z) }
}
function kapak(p) {
  const d = duzlem(p), c = p.c, t = AGIZ + .95, k = c / 8.8, h = lerp(2.7, 3.5, clamp((c - 5) / 3.8)), y = eksen(d.nk(p.x, 0, t).toArray(), d.a.toArray()), g = []
  const dis = [[h - .7, p.halka ? 4 : 0], [h - .7, c - .9], [.2, c - .8], [0, c - .7], [0, c - .1], [.15, c], [h * .62, c + .05], [h * .8, c - .12], [h * .93, c - .6], [h, c - 1.5]]
  const pr = p.halka ? [...dis, [h + .06, 5.75], [h - .12, 5.5], [h + .12, 5.2], [h + .3, 4.8], [h + .22, 4.35], [h - .1, 4.1], [-.7, 4.05]]
    : [...dis, [h + .08, c * .66], [h - .1, c * .635], [h + .06, c * .6], [h + .2, c * .3], [h + .24, 0]]
  g.push(tor(y, pr, { dilim: 44, kirik: 34 }))
  // kol: milden kapağın üstüne, kapalı kapakta merkeze kadar uzanan sivri Fransız kolu
  const u = t + h, uc = p.halka ? 4.9 : c * .1, b0 = d.pb - .5, a0 = d.pa + 1.3, b2 = c - .1, a2 = u - .35
  g.push(kol([d.nk(p.x, b0, a0), d.nk(p.x, lerp(b0, b2, .42), lerp(a0, a2, .58)), d.nk(p.x, b2, a2), d.nk(p.x, lerp(b2, uc, .35), u + .15), d.nk(p.x, uc, u + .2)], s => (s < .55 ? lerp(1.9, 2.5, smooth(.2, .55, s)) : lerp(2.5, p.halka ? 1 : .5, smooth(.55, 1, s))) * k ** .5, s => lerp(1.25, .5, smooth(.1, .75, s)), { yan: [1, 0, 0], n: 16, dilim: 12 }))
  return { g, d }
}
/** Perdenin mil üzerinde dönen kovanı: uçlarında ince bilezik */
const kovan = (mil, x0, x1, r = 1.95) => tor(XE(...mil), [[x0, .9], [x0, r + .25], [x0 + .2, r + .45], [x0 + 1.1, r + .45], [x0 + 1.3, r], [x1 - 1.3, r], [x1 - 1.1, r + .45], [x1 - .2, r + .45], [x1, r + .25], [x1, .9], [x0, .9]], { dilim: 18 })
function yastik(p) {
  const d = duzlem(p), y = eksen(d.nk(p.x, 0, AGIZ).toArray(), d.a.toArray()), r = p.c - .85
  return tor(y, p.halka ? [[2.1, 4.2], [.25, 4.2], [0, 4.5], [-.02, r - .9], [.15, r - .25], [.5, r], [2, r], [2.1, r - .3], [2.1, 4.2]] : [[.12, 0], [.1, 1.2], [0, 1.6], [-.02, r - .9], [.15, r - .25], [.5, r], [2, r], [2.1, r - .3], [2.1, 0]], { dilim: 40, kirik: 50 })
}
/** Direk: gövdeden mile uzanan, küre başlı */
const direk = (x, mil, R = FR, bas = 2.65) => { const l = Math.hypot(...mil), y = eksen([x, 0, 0], [0, mil[0], mil[1]]); return tor(y, [[R - .45, 0], [R - .45, 3.1], [R + 1.1, 3], [R + 1.5, 2.4], [R + 2.2, 1.6], [l - 3.6, 1.35], [l - bas - .35, 1.75], [l - bas * .8, bas * .62], [l - bas * .45, bas * .9], [l, bas], [l + bas * .45, bas * .9], [l + bas * .8, bas * .6], [l + bas * .97, bas * .25], [l + bas, 0]], { dilim: 20, kirik: 50 }) }
/** Vida başı: direğin ucunda, yarığıyla */
const vida = (x, mil, s) => tor(XE(...mil), s > 0 ? [[x + 2, 1.3], [x + 2.75, 1.3], [x + 2.95, 1.1], [x + 2.95, .35], [x + 2.6, .3], [x + 2.6, 0]] : [[x - 2.6, 0], [x - 2.6, .3], [x - 2.95, .35], [x - 2.95, 1.1], [x - 2.75, 1.3], [x - 2, 1.3]], { dilim: 16 })
/** Kaburga: direklerin lehimlendiği, boruya oturan ince şerit */
function kaburga(x0, x1, fi, w, R = FR, t = .95) {
  const K = []; for (let i = 0; i <= 8; i++) { const u = lerp(-1, 1, i / 8), a = fi + u * w; K.push([a, R + t * (1 - Math.abs(u) ** 6 * .55)]) } K.unshift([fi - w, R - .3]); K.push([fi + w, R - .3])
  const s = x => K.map(([a, q]) => V(x, -Math.sin(a) * q, Math.cos(a) * q)), orta = x => K.map(() => V(x, -Math.sin(fi) * (R + .2), Math.cos(fi) * (R + .2)))
  return topla(izgara([s(x0), s(x1)], { bak: V((x0 + x1) / 2, 0, 0), kapali: false }), izgara([orta(x0), s(x0)], { bak: V(x1, 0, 0), kapali: false }), izgara([orta(x1), s(x1)], { bak: V(x0, 0, 0), kapali: false }),
    izgara([x0, x1].map(x => [s(x)[0], orta(x)[0], s(x)[K.length - 1]]), { bak: V((x0 + x1) / 2, -Math.sin(fi) * (R + 9), Math.cos(fi) * (R + 9)), kapali: false }))
}
/** Parmak dokunma yüzeyi: hafif bombeli damla */
const damla = (pts, en, kal = .75, ust = [0, 0, 1], yan = null) => kol(pts, en, kal, { ust, yan, n: 36, dilim: 18, us: .92 })

/** Parlak metal: siyah kalan yansımada da rengi okunsun diye bir parça mat pay ve bir üstüne çıkan yansıma */
const metal = (renk, puruz, kat = 1.15, o = {}) => ({ color: new THREE.Color(renk).multiplyScalar(kat), roughness: puruz, metalness: .9, ...o })
const G = (p = .16, r = '#f0eeea', k = 1.12) => M.gumus(metal(r, p, k)), PR = (p = .2, r = '#f0b445', k = 1.15) => M.pirinc(metal(r, p, k, { clearcoat: .5, metalness: .8 })), NK = (p = .2, r = '#dcd8d0', k = 1.1) => M.nikel(metal(r, p, k))

export class Flut extends Calgi {
  constructor(id) {
    super(id); this.perde = new Map(); this._kalan = 0; this._nota = null
    const mB = G(.1, '#f2f0ec', 1.2), mK = G(.14, '#f8f6f1', 1.24), mM = G(.2, '#e8e6e2', 1.15), mCelik = M.celik({ roughness: .22 }), mYay = M.celik({ color: '#7f93c8', roughness: .3 })
    const mYastik = new THREE.MeshPhysicalMaterial({ color: '#e6c88f', roughness: .5, sheen: .5, sheenColor: new THREE.Color('#fff2d0'), clearcoat: .25, clearcoatRoughness: .4 })
    const mMantar = new THREE.MeshPhysicalMaterial({ color: '#b88650', roughness: .92 })

    // --- taç: başlığın ucundaki kapak
    const X = XE()
    this.ekle('tac', ag(tor(X, [...Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI / 2; return [-329.4 - 5.6 * Math.cos(a), 9.05 * Math.sin(a) ** .92] }), [-329.2, 9.05], [-328.9, 8.7], [-328.4, 8.7], [-328, 9.2], [-327.4, 9.75], [-326.2, 9.95], [-325, 9.75], [-324.4, 9.2], [-324.4, 8.3], [-317, 8.2], [-317, 2.6], [-324, 2.6], [-324, 0]], { dilim: 56, kirik: 28 }), mK), { sok: [-146, 0, 0], sira: 0, uc: [-331, 5, 7.4] })

    // --- mantar ve ayar çubuğu (mantarın yüzü üfleme deliğinden 17 mm geride)
    const mx = E0 - 17.3, dis = []; for (let x = mx - 40; x < mx - 24; x += 1) dis.push([x, 1.75], [x + .5, 2.15])
    const mantar = ag(tor(X, [[mx - 21.5, 1], [mx - 21.5, 8.1], [mx - 21.1, 8.45], [mx - 2, 8.5], [mx - 1.6, 8.1], [mx - 1.6, 1]], { dilim: 40 }), mMantar)
    const cubuk = ag(topla(tor(X, [[mx - 41, 0], [mx - 41, 1.6], ...dis, [mx - 24, 1.9], [mx - 24, 7.4], [mx - 23.6, 7.7], [mx - 22, 7.7], [mx - 21.6, 7.4], [mx - 21.6, 1]], { dilim: 40 }), tor(X, [[mx - 1.6, 1], [mx - 1.6, 7.9], [mx - 1.2, 8.2], [mx - .3, 8.2], [mx, 7.9], [mx, 0]], { dilim: 40 })), mM)
    this.ekle('mantar', [mantar, cubuk], { sok: [-122, 0, 0], sira: .06, ic: true, uc: [mx - 10, 0, 8.4] })

    // --- baş boru: hafif konik, üfleme deliği açık
    const hR = x => lerp(8.95, 9.75, smooth(-330, -130, x)), hr = x => hR(x) - .42, agizHat = superEl(5.15, 6.2, 2.45) // enine 10.3, boyuna 12.3
    const basG = delikliBoru({ x0: -325, x1: -92, R: hR, r: hr, delik: [{ fi: 0, x: E0, hat: agizHat }], orta: 0, boyAdim: 6 })
    this.ekle('baslik', ag(topla(basG, tor(X, [[-325, hR(-325) - .1], [-325, 9.4], [-324.6, 9.55], [-323, 9.55], [-322.6, 9.35], [-322.6, hR(-322) - .1]], { dilim: 48 })), mB), { sok: [-70, 0, 0], sira: .2, kabuk: true, uc: [-200, 2, hR(-200) - .2] })

    // --- dudaklık: kavisli plaka, baca, oval delik
    this.ekle('dudaklik', ag(dudaklik(agizHat, hR(E0), hr(E0)), mK), { sok: [-70, 0, 46], sira: .06, uc: [E0 + 13, -4, 13] })

    // --- gövde borusu: yuva, ton delikleri, kıvrık ağızlı bacalar
    const delikler = PERDE.map(p => ({ fi: p.fi, x: p.x, hat: bacaHat(p.h) }))
    const govde = [delikliBoru({ x0: -84, x1: 213, R: FR, r: Fr, delik: delikler, orta: 80 * DER, duvar: false })]
    for (const p of PERDE) govde.push(baca({ fi: p.fi, x: p.x, h: p.h, R: FR, r: Fr, ust: AGIZ, n: bacaKenar(p.h) }))
    govde.push(tor(X, [[-90, Fr], [-90, 9.95], [-124.6, 9.95], [-125, 10.3], [-125, 11.6], [-124.6, 12], [-123.2, 12.1], [-122.6, 11.7], [-122.2, 11.1], [-121, 11], [-120.6, 11.35], [-119.8, 11.35], [-119.4, 11], [-92.6, 10.95], [-92.2, 11.3], [-91.4, 11.3], [-91, 10.95], [-88.6, 10.95], [-88, 11.5], [-86.8, 11.75], [-85.6, 11.5], [-85, 10.9], [-83.4, 10.2], [-82, FR - .02]], { dilim: 56, kirik: 30 }))
    govde.push(tor(X, [[205.2, FR - .1], [205.2, 10.8], [205.7, 11.1], [207, 11.1], [207.5, 10.8], [207.5, FR - .1]], { dilim: 48 }))
    this.ekle('govde', ag(topla(govde), mB), { sira: .3, kabuk: true, uc: [-70, 3, 9.4] })

    // --- perdeler ve yastıklar
    const pk = [], yk = []
    const kur = (p, ek = []) => {
      const { g, d } = kapak(p); g.push(kovan(p.mil, ...p.m), ...ek)
      const tas = q => q.translate(0, -p.mil[0], -p.mil[1]), m = ag(tas(topla(g)), mK, { p: [0, ...p.mil] }), y = ag(tas(yastik(p)), mYastik, { p: [0, ...p.mil] })
      m.userData.nota = p.nota; y.userData.nota = p.nota
      const k = { ...p, aci: d.yon * 2.3 / d.pb, b: 0, h: 0, ag: [m, y] }; this.perde.set(p.ad, k); m.rotation.x = y.rotation.x = p.acik ? k.aci : 0
      return [m, y]
    }
    // tırnak: milden gövdeye uzanan ayak (mantar tabanlı) ve komşu perdeye basan dil
    const ayakT = (x, w = 1.5) => kol([[x, ANA[0] + .8, ANA[1] - 1.4], [x, -13, 7.4], [x, -10.4, 7.2]], w, .55, { ust: [0, .5, 1], n: 8, dilim: 10 })
    const dil = (x0, x1) => topla(kol([[x0, ANA[0] - .2, ANA[1] + 2.1], [(x0 + x1) / 2, ANA[0] - .2, ANA[1] + 2.75], [x1, ANA[0] - .2, ANA[1] + 2.5]], 1.25, .5, { n: 8, dilim: 10 }), tor(eksen([x1 - .8, ANA[0] - .2, ANA[1] + 2.4], [0, 0, 1]), [[0, .8], [1.1, .8], [1.3, .6], [1.3, 0]], { dilim: 12 }))
    // iki tril perdesi aynı eksende döner: birinin mili ötekinin borusunun içinden geçer
    const trilKol = (x, x0, x1, rm) => [kovan(TRIL, x - 4.2, x + 4.2, 1.7), tor(XE(...TRIL), [[Math.min(x0, x1), rm], [Math.max(x0, x1), rm]], { dilim: 14 }),
      damla([[x, TRIL[0] - 1.2, TRIL[1] + 1], [x, -21.6, 9.4], [x, -19.6, 14.4], [x, -14, 17], [x, -7.5, 17.5], [x, -1, 16.9], [x, 4.2, 15.4]], s => lerp(1.3, 3.1, smooth(.5, .82, s)) * lerp(1, .8, smooth(.88, 1, s)), .8, [0, 0, 1], [1, 0, 0])]
    const ekler = {
      la: [ayakT(36), dil(33.5, 26)], fa: [ayakT(132), dil(129.5, 120.5)], sol: [ayakT(58.5), dil(72, 81)], mi: [ayakT(160)], re: [ayakT(190)], do: [ayakT(4), dil(-7.2, -17.6)],
      // baş parmak perdesinin si ve si bemol dokunma kolları
      bas: [damla([[-8, -15.6, -6.2], [-13, -11.5, -12.2], [-21, -7.5, -14.9], [-31, -5.6, -15.2]], s => lerp(1.6, 4.1, smooth(.15, .6, s)), .7, [0, -.35, -.94]), damla([[-6, -16.2, -6.4], [-10.5, -16.4, -11.4], [-17, -15.6, -13.2], [-24, -14.6, -13.4]], s => lerp(1.2, 2.5, smooth(.2, .6, s)), .7, [0, -.6, -.8])],
      tril1: trilKol(152.9, -48.5, 152.9, 1.4), tril2: trilKol(181.9, -63.5, 181.9, 1.15),
    }
    for (const p of PERDE) { const [m, y] = kur(p, ekler[p.ad]); pk.push(m); yk.push(y) }
    { // sol diyez kolu: sol el serçe parmağı, iki sol kapağının arasından geçer
      const x = 76.5, tas = g => g.translate(0, -ANA[0], -ANA[1]), m = ag(tas(topla(kovan(ANA, 75.1, 77.9), damla([[x, ANA[0] + .3, ANA[1] + 1.4], [x, -12, 14.6], [x, -6, 15.7], [x - .2, 2, 15.4], [x - .8, 9.5, 13.9], [x - 3, 15.5, 12.2], [x - 8, 20.2, 11], [x - 14, 22.4, 10.4]], s => lerp(1.5, 4, smooth(.6, .84, s)) * lerp(1, .82, smooth(.9, 1, s)), .8))), mK, { p: [0, ...ANA] })
      m.userData.nota = 68; pk.push(m); this.perde.set('solisKol', { ad: 'solisKol', acik: 0, aci: -.07, b: 0, h: 0, ag: [m] })
    }
    this.ekle('perdeler', pk, { sok: [0, 0, 118], sira: 0, uc: [boehm(6), 6, AGIZ + 4.6] })
    this.ekle('yastiklar', yk, { sok: [0, 0, 58], sira: .1, ic: true, uc: [boehm(5), 6, AGIZ + .8] })

    // --- miller: direkler, çelik miller, kaburgalar, iğne yaylar
    const dx = [-36.2, -12.4, 52, 99.8, 152.9, 205.2 - 1.4], tx = [-73, -39, 23, 87, 141, 189.5], ax = [-12, 15.6, 74.6, 100.4], mg = [], cg = [], yg = []
    for (const x of dx) mg.push(direk(x, ANA)); for (const x of tx) mg.push(direk(x, TRIL, FR, 2.3)); for (const x of ax) mg.push(direk(x, ALT, FR, 2.4))
    mg.push(kaburga(-41, 207, 60 * DER, .2), kaburga(-78, 194, 80 * DER, .13), kaburga(-16, 20, 100.5 * DER, .16), kaburga(70, 105, 100.5 * DER, .16))
    mg.push(vida(dx[0], ANA, -1), vida(dx[5], ANA, 1), vida(tx[0], TRIL, -1), vida(tx[5], TRIL, 1), vida(ax[0], ALT, -1), vida(ax[1], ALT, 1), vida(ax[2], ALT, -1), vida(ax[3], ALT, 1))
    const mil = (m, x0, x1, r = 1.1) => cg.push(tor(XE(...m), [[x0, 0], [x0, r], [x1, r], [x1, 0]], { dilim: 14 }))
    mil(ANA, dx[0], dx[5]); mil(TRIL, tx[0], tx[5], .95); mil(ALT, ax[0], ax[1]); mil(ALT, ax[2], ax[3])
    for (const [x, s] of [[-12.4, 1], [-12.4, -1], [52, -1], [52, 1], [99.8, -1], [99.8, 1], [152.9, -1], [152.9, 1], [203.8, -1]]) yg.push(tor(new Yol([[x, -13, 7.6], [x + s * 9, -13.2, 7.9], [x + s * 17, -13.8, 8.5]]), [[0, .34], [17.2, .2], [17.2, 0]], { dilim: 6 }))
    this.ekle('miller', [ag(topla(mg), mM), ag(topla(cg), mCelik), ag(topla(yg), mYay)], { sok: [0, -94, 20], sira: .2, uc: [99.8, ANA[0] - 1.6, ANA[1] + 1.8] })

    // --- do ayağı
    const kg = [delikliBoru({ x0: 214, x1: 334, R: FR, r: Fr, delik: AYAKP.map(p => ({ fi: p.fi, x: p.x, hat: bacaHat(p.h) })), orta: -55 * DER, duvar: false, uc: false })]
    for (const p of AYAKP) kg.push(baca({ fi: p.fi, x: p.x, h: p.h, R: FR, r: Fr, ust: AGIZ }))
    kg.push(tor(X, [[216, Fr], [216, FR + .05], [208.2, FR + .05], [208, 10.3], [208, 11.3], [208.4, 11.7], [209.8, 11.7], [210.2, 11.2], [214.2, 11.1], [214.6, 11.5], [215.6, 11.5], [216.2, 10.8], [217, FR - .02]], { dilim: 52, kirik: 30 }))
    kg.push(tor(X, [[332, FR - .02], [332.2, 10.5], [332.8, 10.9], [334.2, 10.95], [334.8, 10.6], [335, 10.1], [334.9, 9.7], [334.4, Fr], [330, Fr]], { dilim: 52, kirik: 40 }))
    const fx = [213.8 + 4, 238.4, 308.4].map((x, i) => i ? x : 214.2), fd = []; for (const x of fx) fd.push(direk(x, AYAK, FR, 2.5)); fd.push(kaburga(217.6, 242, -48 * DER, .17), kaburga(301, 313, -48 * DER, .17), vida(fx[0], AYAK, -1), vida(fx[2], AYAK, 1))
    const fm = tor(XE(...AYAK), [[fx[0], 0], [fx[0], 1.1], [fx[2], 1.1], [fx[2], 0]], { dilim: 14 }), kp = [ag(topla(kg), mB), ag(topla(fd), mM), ag(fm, mCelik)]
    const rulo = (y, z, x0 = 231.8, x1 = 241.4) => [tor(XE(y, z), [[x0, 0], [x0, 1.4], [x0 + .4, 1.75], [x1 - .4, 1.75], [x1, 1.4], [x1, 0]], { dilim: 16 }), tor(XE(y, z), [[x0 - 1.4, 0], [x0 - 1.4, .6], [x1 + 1.4, .6], [x1 + 1.4, 0]], { dilim: 8 })]
    const ayakEk = {
      dis: [damla([[221, AYAK[0] - .4, AYAK[1] + 1.4], [221.4, 9, 15.6], [221.8, 2, 16.2], [221.8, -5, 14.8], [221.6, -11, 12.2], [221.2, -17, 9]], s => lerp(1.6, 4.4, smooth(.42, .72, s)) * lerp(1, .8, smooth(.88, 1, s)), .8)],
      adis: [kol([[247, AYAK[0] - .4, AYAK[1] + 1.4], [247, 8, 15.6], [246.6, -1, 15.7], [246, -9, 13.5], [244.4, -14, 11]], 1.4, .75, { n: 16 }), damla([[245.4, -13.4, 11.3], [238, -14.4, 10.7], [230.6, -13.8, 11.1]], 3.3, .8, [0, -.4, .9]), kol([[230.6, -12.4, 11.8], [230.2, -8, 14.4]], 1, .7, { n: 6 }), kol([[243, -12.4, 11.8], [243, -8, 14.4]], 1, .7, { n: 6 }), ...rulo(-8.4, 14.3)],
      ado: [kol([[277.6, AYAK[0] - .4, AYAK[1] + 1.4], [275, 8.6, 16.2], [266, 6.6, 18.7], [255, 5, 19.2], [247, 3.4, 19.1], [243.4, .6, 17.6], [243, -3.4, 16.3], [243, -5.4, 15.6]], 1.2, .8, { n: 34 }), kol([[230.2, -5.4, 15.6], [230.2, -3, 16.3], [230.2, -.2, 16.7]], 1, .7, { n: 8 }), kol([[243, -.4, 17], [236.6, 0, 16.9], [230.2, -.4, 16.7]], 1, .7, { n: 8 }), ...rulo(-4.2, 15.9)],
    }
    for (const p of AYAKP) kp.push(...kur(p, ayakEk[p.ad]))
    this.ekle('kuyruk-boru', kp, { sok: [78, 0, 0], sira: .25, uc: [boehm(1), 3, AGIZ + 4.6] })
  }
  cal({ midi, tel, sure = .5 } = {}) {
    midi = midi ?? tel; if (midi == null) return
    while (midi < 60) midi += 12; while (midi > 96) midi -= 12
    this._nota = midi; this._kalan = sure; for (const k of this.perde.values()) k.h = 0
    for (const c of PARMAK[midi]) for (const a of BAGLI[c]) this.perde.get(a).h = 1
  }
  guncelle(t, dt) {
    if (this._kalan > 0 && (this._kalan -= dt) <= 0) for (const k of this.perde.values()) k.h = 0
    const e = 1 - Math.exp(-dt * 34)
    for (const k of this.perde.values()) { if (k.b === k.h) continue; k.b += (k.h - k.b) * e; if (Math.abs(k.b - k.h) < .002) k.b = k.h; const a = k.aci * (k.acik ? 1 - k.b : k.b); for (const m of k.ag) m.rotation.x = a }
  }
  /** Havanın yolu: üfleme deliği, boru ekseni, sesin çıktığı ilk açık delik. basili: midi numarası (yoksa son çalınan nota, o da yoksa en pes do) */
  havaYolu(basili) {
    let n = typeof basili === 'number' ? basili : this._nota ?? 60; while (n > 73) n -= 12; while (n < 60) n += 12
    const p = CIKIS[n] && [...PERDE, ...AYAKP].find(q => q.ad === CIKIS[n]), bas = [[E0 - 1, -11, 21], [E0 - .5, -4, 16.5]]
    const yol = new THREE.CatmullRomCurve3([...bas.map(q => V(...q)), V(E0, 1.2, 11), V(E0 + 3, .8, 4.5), V(E0 + 12, 0, .6), V(E0 + 22, 0, 0)], false, 'centripetal').getSpacedPoints(24), x1 = p ? p.x - 14 : 335
    for (let x = E0 + 25; x < x1; x += 3) yol.push(V(x, 0, 0))
    if (!p) return [...yol, V(335, 0, 0), V(341, 0, 0), V(348, 0, 0), V(356, 0, 0)]
    const { nk } = duzlem(p); return [...yol, ...new THREE.CatmullRomCurve3([V(x1, 0, 0), nk(p.x - 5, 0, 1.2), nk(p.x - .4, 0, 6.5), nk(p.x, 0, 11), nk(p.x + 1.5, -3, 15.4), nk(p.x + 3, -13, 19)], false, 'centripetal').getSpacedPoints(20).slice(1)]
  }
}

/** Dudaklık: iç duvar, yuvarlak dudak, kavisli plaka, kenar, alt yüz ve baca tek ızgarada. hat: [enine, boyuna] */
function dudaklik(hat, R, r) {
  const n = hat.length, P = [], pk = superEl(1, 1, 2.5, n), eX = 19, eF = 71 * DER, ro = (x, f) => 14.5 - 3.4 * Math.abs(x / 19) ** 2.2 - .9 * smooth(.25, 1.2, f) * (1 - (x / 19) ** 2) + .15 * smooth(.2, .9, -f)
  // f: +z'den -y'ye açı (dudağın yaslandığı yan f>0)
  const nk = (x, f, q) => V(E0 + x, -Math.sin(f) * q, Math.cos(f) * q), sat = fn => P.push(hat.map((h, j) => fn(h, pk[j], j)))
  const duz = (h, k, z) => V(E0 + h[1] * k, -h[0] * k, z), zi = (h, k) => Math.sqrt(r * r - (h[0] * k) ** 2), ust = (h, k) => { const l = h[0] * k, f0 = Math.asin(l / 14.4); return Math.sqrt(ro(h[1] * k, f0) ** 2 - l * l) }
  const u = t => (h, o) => { const k = 1.13, f0 = Math.asin(h[0] * k / 14.4), x0 = h[1] * k; return [lerp(x0, o[1] * eX, t), lerp(f0, o[0] * eF, t)] }
  sat(h => duz(h, 1.03, zi(h, 1.03) - .05)); sat(h => duz(h, 1.01, lerp(zi(h, 1), ust(h, 1), .35))); sat(h => duz(h, 1, ust(h, 1) - 1.1)); sat(h => duz(h, 1.005, ust(h, 1) - .6)); sat(h => duz(h, 1.035, ust(h, 1.03) - .2)); sat(h => duz(h, 1.08, ust(h, 1.08) - .03))
  for (const t of [0, .06, .14, .24, .36, .48, .6, .72, .82, .9, .96]) sat((h, o) => { const [x, f] = u(t)(h, o); return nk(x, f, ro(x, f)) })
  for (const [t, d] of [[.985, .08], [1, .35], [1.004, .65], [.995, .95], [.97, 1.1], [.9, 1.15], [.7, 1.15], [.45, 1.15], [.2, 1.15]]) sat((h, o) => { const [x, f] = u(t)(h, o); return nk(x, f, ro(Math.min(19, Math.max(-19, x)), f) - d) })
  sat(h => { const k = 1.32, l = h[0] * k, x = h[1] * k, f = Math.asin(l / 13.3); return V(E0 + x, -l, Math.sqrt(Math.max(1, (ro(x, f) - 1.3) ** 2 - l * l))) })
  sat(h => { const k = 1.3, l = h[0] * k; return V(E0 + h[1] * k, -l, Math.sqrt(R * R - l * l) + .9) }); sat(h => { const k = 1.42, l = h[0] * k; return V(E0 + h[1] * k, -l, Math.sqrt(R * R - l * l) - .1) })
  return izgara(P, { bak: V(E0, 0, 11), yon: -1 })
}

// ================================================================ TROMPET
const TX = [-71.5, -47.5, -23.5] // 1., 2., 3. pistonun x yeri
const UST = 29, ALTT = -29, ZA = 18, ZK = -19.5, INIS = 16 // üst ve alt boru sırası, ağız borusu ve kalağın z yeri, piston inişi
const BT = 6.35, BI = 5.85, DT = 7 // boru dış, boru iç, dış kılıf yarıçapı
const GD = [[-38, ALTT], [-38, -38], [ALTT, -38]] // her pistonun [giriş, çıkış] yüksekliği (giriş +x, çıkış -x yüzünden)
const SY = [[-22, -39], [-28, -45], [-34, -51]] // sürgü ayaklarının yüksekliği [önce, sonra]
const SZ = 17 // 1. ve 3. sürgünün z yeri
const TRPARMAK = { 54: '123', 55: '13', 56: '23', 57: '12', 58: '1', 59: '2', 60: '', 61: '123', 62: '13', 63: '23', 64: '12', 65: '1', 66: '2', 67: '', 68: '23', 69: '12', 70: '1', 71: '2', 72: '', 73: '12', 74: '1', 75: '2', 76: '', 77: '1', 78: '2', 79: '', 80: '23', 81: '12', 82: '1', 83: '2', 84: '', 85: '12', 86: '1', 87: '2', 88: '' }
const SURGU = [ // her sürgünün hava yolu: kovandan çıkar, döner, kovana girer
  () => koseli([[TX[0], SY[0][0], 4], [TX[0], SY[0][0], SZ], [-141.5, SY[0][0], SZ], [-141.5, SY[0][1], SZ], [TX[0], SY[0][1], SZ], [TX[0], SY[0][1], 4]], [7.4, 8.499, 8.499, 7.4]),
  () => koseli([[TX[1], SY[1][0], 4], [TX[1], SY[1][0], 39.5], [TX[1], SY[1][1], 39.5], [TX[1], SY[1][1], 4]], [8.499, 8.499]),
  () => koseli([[TX[2], SY[2][0], 4], [TX[2], SY[2][0], SZ], [92.5, SY[2][0], SZ], [92.5, SY[2][1], SZ], [TX[2], SY[2][1], SZ], [TX[2], SY[2][1], 4]], [7.4, 8.499, 8.499, 7.4]),
]
const beziyer = (a, b, c, d, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push(V().addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t)) } return o }
/** Pistonun içindeki geçitler (piston basılı değilken çalgı uzayında, dy kadar yukarıda) */
function gecit(i, tur, dy = 0) {
  const X = TX[i], [g, c] = GD[i], [a, b] = SY[i], k = 5
  const G = V(X + 8.5, g + dy, 0), C = V(X - 8.5, c + dy, 0), A = V(X, a + dy, 8.5), B = V(X, b + dy, 8.5)
  if (tur === 0) return beziyer(G, G.clone().setX(X + 8.5 - k), C.clone().setX(X - 8.5 + k), C)
  if (tur === 1) return beziyer(G, G.clone().setX(X + 2.2), A.clone().setZ(2.2), A)
  return beziyer(B, B.clone().setZ(2.2), C.clone().setX(X - 2.2), C)
}

export class Trompet extends Calgi {
  constructor(id) {
    super(id); this._kalan = 0; this.piston = [0, 1, 2].map(() => ({ b: 0, h: 0, ag: [], yay: null }))
    const mP = PR(), mP2 = PR(.27, '#e6aa42'), mG = G(.14), mN = NK(.2), mPis = NK(.24, '#d8d4cc'), mIc = M.bakir({ roughness: .4, color: '#c98a4e' }), mYay = M.celik({ roughness: .3 }), mSedef = M.sedef(), mKece = M.kece('#b3202b'), mMantar = new THREE.MeshPhysicalMaterial({ color: '#b88650', roughness: .92 })

    // --- ağızlık: kase, boğaz, arka delik tek tornada
    const AY = XE(UST, ZA), m0 = -250
    this.ekle('agizlik', ag(tor(AY, [
      [m0 + 11.6, 1.85], [m0 + 10.6, 2.3], [m0 + 9.6, 3.6], [m0 + 8, 5.4], [m0 + 6, 6.75], [m0 + 4, 7.55], [m0 + 2.2, 8], [m0 + 1.1, 8.35], [m0 + .45, 8.9], [m0 + .1, 9.7], [m0, 10.5], [m0 + .1, 11.3], [m0 + .5, 12.3], [m0 + 1.2, 13.05], [m0 + 2.2, 13.5], [m0 + 3.6, 13.6], [m0 + 4.6, 13.35], [m0 + 5.2, 12.9], [m0 + 5.5, 12.75],
      [m0 + 8, 12.7], [m0 + 12, 12.3], [m0 + 16, 11.2], [m0 + 20, 9.5], [m0 + 24, 7.7], [m0 + 27, 6.6], [m0 + 29, 6.2], [m0 + 29.6, 6.2], [m0 + 30.2, 6.9], [m0 + 31.2, 7.2], [m0 + 32.2, 6.9], [m0 + 32.8, 6.1], [m0 + 34, 5.75], [m0 + 40, 5.45], [m0 + 60, 5.15], [m0 + 87, 4.8], [m0 + 87, 4.3], [m0 + 60, 3.2], [m0 + 34, 2.2], [m0 + 20, 1.85], [m0 + 11.6, 1.85]], { dilim: 64, kirik: 30 }), mG), { sok: [-132, 40, 88], sira: .1, uc: [m0 + 14, UST + 5, ZA + 10.6] })

    // --- ağız borusu (leadpipe) ve akort sürgüsünün üst kılıfı
    this.ekle('agiz-borusu', [ag(tor(AY, [[-163, 4.85], [-190, 5.25], [-190.2, 5.6], [-190.2, 7.6], [-189.8, 8.1], [-188.6, 8.3], [-187.6, 8.1], [-187.1, 7.5], [-160, 7.15], [-159.6, 7.7], [-158.6, 7.95], [-157.2, 7.95], [-156.2, 7.7], [-155.8, 6.9], [-154.6, 6.3], [-153.6, 5.95], [-90, 6.05], [-24, BT], [-23.6, 7.3], [-23, 7.75], [-22, 7.75], [-21.4, 7.3], [-19.4, 7.3], [-18.8, 7.75], [-17.8, 7.75], [-17.2, DT], [46, DT], [46.4, 7.5], [47, 7.75], [50.4, 7.75], [51, 7.5], [51, 6.45], [-12, 6.45], [-12, BI], [-154, 5.2]], { dilim: 40, kirik: 30 }), mP)], { sok: [-88, 40, 88], sira: .3, uc: [-110, UST + 3, ZA + 5.2] })

    // --- akort sürgüsü: iç ayaklar nikel, dirsek pirinç, iki dikme
    const ucA = [86, UST, ZA], ucB = [86, ALTT, 0], yR = Math.hypot(58, ZA) / 2, AK = new Yol([V(-10, UST, ZA), ...koseli([ucA, [86 + yR, UST, ZA], [86 + yR, ALTT, 0], ucB], yR - .001, 5), V(-10, ALTT, 0)]), aL = AK.L, sB = 96, sS = aL - 96
    { // sB: üst ayağın dirseğe girdiği yer, sS: dirsekten çıktığı yer
      const ayak = (s0, s1, d) => tor(AK, d > 0 ? [[s0, BI], [s0, BT], [s1, BT]] : [[s0, BT], [s1, BT], [s1, BI]], { dilim: 36 }), icd = tor(AK, [[aL, BI], [0, BI]], { dilim: 24 })
      const s1 = 62.4, s2 = aL - 62.4, dirsek = tor(AK, [[s1, BT - .1], [s1, 7.3], [s1 + .5, 7.75], [s1 + 1.6, 7.75], [s1 + 2.1, 7.2], [s1 + 6, 7.2], [s1 + 6.4, 7.55], [s1 + 7.2, 7.55], [s1 + 7.6, 6.95], [sB - 7, 6.9], [sB - 6.6, 7.4], [sB - 5.8, 7.7], [sB - 1.6, 7.7], [sB - .8, 7.4], [sB - .4, 6.75], [sS + .4, 6.75], [sS + .8, 7.4], [sS + 1.6, 7.7], [sS + 5.8, 7.7], [sS + 6.6, 7.4], [sS + 7, 6.9], [s2 - 7.6, 6.95], [s2 - 7.2, 7.55], [s2 - 6.4, 7.55], [s2 - 6, 7.2], [s2 - 2.1, 7.2], [s2 - 1.6, 7.75], [s2 - .5, 7.75], [s2, 7.3], [s2, BT - .1]], { dilim: 36, kirik: 30 })
      const dik = x => dikme([x, UST, ZA], [x, ALTT, 0], 6.6, 6.6)
      this.ekle('akort-surgusu', [ag(topla(ayak(0, s1 + .2, 1), ayak(s2 - .2, aL, -1), icd), mN), ag(topla(dirsek, dik(64.6), dik(80.5)), mP)], { sok: [128, 0, 0], sira: .12, uc: [86 + yR + 4, 4, ZA * .55 + 5] })
      this.AK = AK
    }

    // --- piston kovanları, kapaklar, kılıflar, dirsekler
    const kv = [], kn = []
    TX.forEach((x, i) => {
      const Y = YE(x)
      kv.push(tor(Y, [[-62, 8.7], [-66, 8.7], [-66, 9.7], [-60.4, 9.7], [-60, 10.15], [-58.6, 10.25], [-58, 9.8], [-8, 9.75], [-7.4, 10.3], [-6.4, 10.75], [-5.2, 10.5], [-4.6, 10.2], [-3.6, 10.2], [-3, 10.5], [-1.8, 10.75], [-.8, 10.3], [0, 10.05], [31, 10.05], [31.6, 10.5], [33, 10.6], [33.6, 10.2], [40, 10.2], [40, 8.7], [-62, 8.7]], { dilim: 44, kirik: 30 }))
      // üst kapak: tırtıllı bilezik, kubbe, mil deliği
      kv.push(tor(Y, [[35.4, 10], [35.4, 11.2], [35.9, 11.5], [36.4, 11.5], [36.6, 11.2]], { dilim: 44 }), tirtil(Y, 36.6, 39.8, 11.1, 54), tor(Y, [[36.6, 11.45], [36.6, 11.1]], { dilim: 44 }), tor(Y, [[39.8, 11], [39.8, 11.45], [40.4, 11.45], [41.2, 11.1], [42.6, 10.2], [43.6, 8.6], [44.1, 6.4], [44.3, 5.2], [45.6, 5], [46.6, 4.7], [46.9, 4.2], [46.9, 3.3], [40.5, 3.3], [40.5, 8.6]], { dilim: 44, kirik: 30 }))
      // alt kapak: tırtıl, içe çökük taban, hava deliği
      kv.push(tirtil(Y, -69.4, -65.6, 11, 54), tor(Y, [[-65.6, 10.9], [-65.6, 11.35], [-65.2, 11.35], [-64.6, 10.9], [-64.4, 9.6]], { dilim: 44 }), tor(Y, [[-62.5, 0], [-68.6, 0]].slice(1).concat([[-68.6, 1.5], [-70, 1.7], [-70.6, 2.6], [-69.4, 4.4], [-69.6, 7.6], [-70.8, 9], [-71, 10.2], [-70.4, 11.1], [-69.4, 11.35], [-69.4, 10.9]]), { dilim: 44, kirik: 30 }))
    })
    // kovanlar arası geçiş boruları ve küçük köprüler
    for (const [a, b, y] of [[0, 1, -38], [1, 2, -38]]) kv.push(tor(XE(y, 0), [[TX[a] + 6, 6.6], [TX[a] + 11, 6.6], [TX[a] + 11.2, 7.3], [TX[b] - 11.2, 7.3], [TX[b] - 11, 6.6], [TX[b] - 6, 6.6]], { dilim: 32 }))
    for (const y of [4, -54, 26]) for (const i of [0, 1]) kv.push(tor(XE(y, 0), [[TX[i] + 9, 2.6], [TX[i] + 10.6, 2.4], [TX[i] + 11, 1.5], [TX[i] + 11.4, 2], [TX[i] + 12, 2.3], [TX[i] + 12.6, 2], [TX[i] + 13, 1.5], [TX[i] + 13.4, 2.4], [TX[i] + 15, 2.6]], { dilim: 18 }))
    const kovanB = 9.2
    // akort sürgüsünün alt kılıfı: 3. pistona girer
    kv.push(oturt(tor(XE(ALTT, 0), [[TX[2] + 4, BT], [TX[2] + 12.2, BT], [TX[2] + 12.4, 7.4], [TX[2] + 13, 7.8], [TX[2] + 14.4, 7.8], [TX[2] + 15, 7.4], [TX[2] + 15.2, DT], [46, DT], [46.4, 7.5], [47, 7.75], [50.4, 7.75], [51, 7.5], [51, 6.45], [-10.4, 6.45], [-10.4, BI], [TX[2] + 4, BI]], { dilim: 36, kirik: 30 }), TX[2], kovanB, [1, 0, 0], false))
    // sürgü kılıfları: dirsek + düz kılıf + ağız bileziği
    const kilif = (i, ayak, son) => {
      const y = SY[i][ayak], X = TX[i], s = i === 0 ? -1 : 1, yol = i === 1 ? new Yol([[X, y, 4], [X, y, son]]) : new Yol(koseli([[X, y, 4], [X, y, SZ], [son, y, SZ]], 7.4)), L = yol.L, d = i === 1 ? 11.2 : 20
      const pr = i === 1 ? [[0, BT], [7.4, BT], [7.6, 7.4], [8.2, 7.75], [9.2, 7.75], [9.8, 7.4], [10, DT]] : [[0, BT], [6.6, BT], [6.8, 7.15], [7.6, 7.4], [8.4, 7.15], [8.6, BT + .05], [d, BT + .05], [d + .2, 7.4], [d + .8, 7.75], [d + 1.8, 7.75], [d + 2.4, 7.4], [d + 2.6, DT]]
      return oturt(tor(yol, [...pr, [L - 4.6, DT], [L - 4.2, 7.45], [L - 3.6, 7.7], [L - .6, 7.7], [L, 7.45], [L, 6.45], [d + 4, 6.45], [d + 4, BI], [0, BI]], { dilim: 34, kirik: 30 }), X, kovanB, [0, 0, 1], false)
    }
    for (const a of [0, 1]) kv.push(kilif(0, a, -119), kilif(1, a, 24), kilif(2, a, 45))
    // kılıf çiftlerini tutan kısa dikmeler
    kv.push(dikme([-104, SY[0][0], SZ], [-104, SY[0][1], SZ], 6.7, 6.7, 1.7), dikme([24, SY[2][0], SZ], [24, SY[2][1], SZ], 6.7, 6.7, 1.7))
    this.ekle('piston-kovani', ag(topla(kv), mP), { sira: .4, kabuk: true, uc: [TX[1], 16, 10.2] })

    // --- pistonlar: delikli gövde, içteki geçitler, yay, kılavuz
    const pis = [], dug = []
    TX.forEach((x, i) => {
      const [g, c] = GD[i], [a, b] = SY[i], h = daire(BI, 36), dl = [[90, g], [-90, c], [90, g + INIS], [-90, c + INIS], [0, a + INIS], [0, b + INIS]].map(([f, y]) => ({ fi: f * DER, x: y, hat: h }))
      const y0 = -49.5, y1 = 7, govde = delikliBoru({ x0: y0 + .5, x1: y1 - .5, R: 8.5, r: 8.15, delik: dl, orta: 0, adim: 1.7, boyAdim: 3.2, uc: false }); govde.rotateZ(PI / 2); govde.translate(x, 0, 0)
      const Y = YE(x), kap = topla(tor(Y, [[y1 - .5, 8.5], [y1, 8.2], [y1, 4.6], [y1 + 1.6, 4.4], [y1 + 1.8, 3.4], [y1 + 3, 3.1], [33.8, 3.1], [33.8, 6.2], [34.1, 6.5], [35.2, 6.5], [35.5, 6.2], [35.5, 2.7], [38, 2.7], [38, 0]], { dilim: 36 }), tor(Y, [[y0, 0], [y0, 1.6], [y0 + 1.4, 1.8], [y0 + 1.4, 4.4], [y0, 4.6], [y0, 8.1], [y0 + .5, 8.5]], { dilim: 36 }))
      // yay kılavuzu: kovana oturan iki kanatlı halka, piston inerken yerinde kalır
      const kil = topla(tor(Y, [[9.2, 3.3], [9.2, 7.6], [9.5, 7.9], [11, 7.9], [11.3, 7.6], [11.3, 3.3]], { dilim: 32 }), kol([[x, 10.2, 6.6], [x, 10.2, 9]], 1.6, .8, { ust: [0, 1, 0], n: 4 }), kol([[x, 10.2, -6.6], [x, 10.2, -9]], 1.1, .8, { ust: [0, 1, 0], n: 4 }))
      const gec = [0, 1, 2].map(t => { const yol = new Yol(gecit(i, t, t ? INIS : 0)), q = tor(yol, [[yol.L + .4, BI - .12], [-.4, BI - .12]], { dilim: 26 }), u = t === 0 ? [[1, 0, 0], [-1, 0, 0]] : t === 1 ? [[1, 0, 0], [0, 0, 1]] : [[0, 0, 1], [-1, 0, 0]]; for (const d of u) oturt(q, x, 8.35, d, true); return q })
      // yay: kılavuz ile milin bileziği arasında, piston inince sıkışır
      const tur = 6.5, hx = []; for (let k = 0; k <= tur * 16; k++) { const t = k / tur / 16, q = t * tur * TAU; hx.push(V(Math.cos(q) * 5.4, t * 21.4 + .6, Math.sin(q) * 5.4)) } const yay = ag(tor(new Yol(hx), [[0, 0], [0, .5], [1e4, .5], [1e4, 0]].map((p, j) => [Math.min(p[0], new Yol(hx).L), p[1]]), { dilim: 7 }), mYay, { p: [x, 11.3, 0] })
      const m = [ag(topla(govde, kap), mPis), ag(topla(gec), mIc), ag(kil, mP2)]; pis.push(m[0], m[1], m[2], yay); const p = this.piston[i]; p.ag.push(m[0], m[1]); p.yay = yay
      // düğme: mil, sedef taş, keçe
      const dg = [ag(topla(tor(Y, [[38.2, 0], [38.2, 2.5], [62, 2.5], [62.4, 3.4], [63.4, 5.4], [64, 7], [64.4, 7.6], [65, 7.9], [66.6, 7.95], [67.4, 7.8], [67.9, 7.4], [68, 6.9], [67.6, 6.7]], { dilim: 40, kirik: 34 })), mP), ag(tor(Y, [[67.5, 6.8], [68.1, 6.5], [68.35, 5.4], [68.3, 3], [68.2, 0]], { dilim: 36 }), mSedef), ag(tor(Y, [[59.8, 2.6], [59.8, 4.6], [62.3, 4.6], [62.3, 2.6]], { dilim: 28 }), mKece)]
      for (const q of [...dg]) { q.userData.nota = [63, 64, 60][i]; p.ag.push(q); dug.push(q) }
      m[0].userData.nota = [63, 64, 60][i]
    })
    this.ekle('pistonlar', pis, { sok: [0, 122, 0], sira: .08, ic: true, uc: [TX[1], -4, 8.5] })
    this.ekle('dugmeler', dug, { sok: [0, 158, 0], sira: 0, uc: [TX[2] + 4, 68, 4] })

    // --- valf sürgüleri
    const surgu = (i, s0, s1) => { // s0: iç ayağın başladığı, s1: dirseğin başladığı yer (yol boyu)
      const y = new Yol(SURGU[i]()), L = y.L
      const ic = topla(tor(y, [[s0, BI], [s0, BT], [s1 + .2, BT]], { dilim: 32 }), tor(y, [[L - s1 - .2, BT], [L - s0, BT], [L - s0, BI]], { dilim: 32 }), tor(y, [[L - s0, BI], [s0, BI]], { dilim: 22 }))
      const bil = s => [[s, BT - .1], [s, 7.3], [s + .5, 7.7], [s + 1.5, 7.7], [s + 2, 7.25], [s + 3.6, 7.25], [s + 4, 7.55], [s + 4.7, 7.55], [s + 5.1, 6.7]], A = bil(s1), B = bil(s1).map(p => [L - p[0], p[1]]).reverse()
      return { ic, dirsek: tor(y, [...A, ...B], { dilim: 34, kirik: 30 }) }
    }
    const topuz = (p, d) => tor(eksen(p, d), [[5.6, 0], [5.6, 2.2], [7.4, 1.8], [7.8, 1.5], [8.4, 1.5], [8.8, 2.2], [9.6, 2.7], [10.6, 2.75], [11.6, 2.3], [12.1, 1.3], [12.2, 0]], { dilim: 20, kirik: 45 })
    { // 1. sürgü: baş parmak eyeri
      const s = surgu(0, 24, 60.6), x = -128, y = SY[0][0]
      const eyer = topla(kol([[x + 8, y + 7.1, SZ], [x + 2, y + 7.6, SZ], [x - 6, y + 7, SZ]], 3.2, .7, { ust: [0, 1, 0], n: 10 }), kol([[x + 9.2, y + 24.5, SZ], [x + 8.8, y + 17, SZ], [x + 5.6, y + 10.6, SZ], [x + .4, y + 8.4, SZ], [x - 4.8, y + 10.6, SZ], [x - 8, y + 17, SZ], [x - 8.4, y + 24.5, SZ]], 4, .75, { yan: [0, 0, 1], n: 34, dilim: 14 }))
      this.ekle('surgu-1', [ag(s.ic, mN), ag(topla(s.dirsek, eyer, topuz([-141.5 - 1.6, (y + SY[0][1]) / 2, SZ], [-1, 0, 0])), mP)], { sok: [-62, -46, 44], sira: .15, uc: [x - 6, y + 18, SZ + 3.4] })
    }
    { const s = surgu(1, 9.5, 21.6); this.ekle('surgu-2', [ag(s.ic, mN), ag(topla(s.dirsek, topuz([TX[1], (SY[1][0] + SY[1][1]) / 2, 41], [0, 0, 1])), mP)], { sok: [0, -20, 74], sira: .1, uc: [TX[1] + 4, SY[1][0] + 1, 42] }) }
    { // 3. sürgü: parmak halkası, durdurma vidası
      const s = surgu(2, 24, 76), x = 63, y = SY[2][0], hk = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU - PI / 2; hk.push([x + Math.cos(a) * 9.6, y + 17.6 + Math.sin(a) * 9.6, SZ]) }
      const halka = topla(tor(new Yol(hk), [[0, 1.45], [1e3, 1.45]].map(p => [Math.min(p[0], new Yol(hk).L), p[1]]), { dilim: 14 }), kol([[x - 7, y + 7, SZ], [x, y + 7.6, SZ], [x + 7, y + 7, SZ]], 3, .75, { ust: [0, 1, 0], n: 10 }))
      const dur = topla(tor(XE(SY[2][1] - 9.6, SZ), [[14, 0], [14, 1.1], [57.6, 1.1], [58, .7], [58, 0]], { dilim: 12 }), tirtil(XE(SY[2][1] - 9.6, SZ), 16, 19.4, 2.4, 20, .3), tor(XE(SY[2][1] - 9.6, SZ), [[16, 1], [16, 2.75]], { dilim: 40 }), tor(XE(SY[2][1] - 9.6, SZ), [[19.4, 2.75], [19.4, 1]], { dilim: 40 }), kol([[56, SY[2][1] - 6.4, SZ], [56, SY[2][1] - 10.8, SZ]], 1.9, 1.9, { ust: [1, 0, 0], n: 6 }))
      this.ekle('surgu-3', [ag(s.ic, mN), ag(topla(s.dirsek, halka, dur, dikme([72, SY[2][0], SZ], [72, SY[2][1], SZ], 6.6, 6.6, 1.7), topuz([92.5 + 1.6, (y + SY[2][1]) / 2, SZ], [1, 0, 0])), mP)], { sok: [86, -46, 52], sira: .15, uc: [x + 7, y + 25, SZ + 1.4] })
    }

    // --- kalak: 1. pistondan çıkar, geride döner, çana açılır
    const kR = Math.hypot(58, ZK) / 2, KY = this.KY = new Yol([V(TX[0] - 4, ALTT, 0), ...koseli([[-143, ALTT, 0], [-143 - kR, ALTT, 0], [-143 - kR, UST, ZK], [-143, UST, ZK]], kR - .001, 5), V(250, UST, ZK)]), kL = KY.L
    { // d: çan ağzından geriye uzaklık -> yarıçap
      const dd = [0, 2, 5, 9, 15, 24, 36, 50, 64, 80, 102, 127, 155, 205, 300, 400, 500, 620], lr = pchip(dd, [60.2, 57.2, 53.2, 48.6, 43, 36.3, 29.8, 24.4, 20.7, 17.6, 14.9, 13, 11.7, 10.3, 8.9, 7.8, 6.9, BT].map(Math.log)), kr = d => Math.exp(lr(Math.min(620, d)))
      const ds = []; for (let d = 1.2; d < 620; d += d < 12 ? 1.2 : d < 60 ? 3 : d < 160 ? 6 : 14) ds.push(d)
      const dis = ds.filter(d => kL - d > 26).reverse().map(d => [kL - d, kr(d)]), ic = ds.map(d => [kL - d, kr(d) - .55]).filter(p => p[0] > 13), et = 1.75, R0 = 60.2
      const kv2 = []; for (let i = 0; i <= 14; i++) { const a = lerp(205, -62, i / 14) * DER; kv2.push([kL + et * Math.cos(a), R0 - .15 + et * Math.sin(a)]) }
      const sB2 = kL - 170, g = tor(KY, [[0, BT], [12.6, BT], [12.8, 7.4], [13.4, 7.8], [15, 7.8], [15.6, 7.4], [15.8, BT], ...dis.filter(p => p[0] < sB2), [sB2, kr(kL - sB2)]], { dilim: 44, kirik: 40 }), can = tor(KY, [[sB2, kr(kL - sB2)], ...dis.filter(p => p[0] > sB2), ...kv2, ...ic.filter(p => p[0] > sB2)], { dilim: 132, kirik: 40 }), icT = tor(KY, [...ic.filter(p => p[0] <= sB2 + 14), [0, BI], [0, BT]], { dilim: 36 })
      oturt(g, TX[0], kovanB, [-1, 0, 0], false); oturt(icT, TX[0], kovanB, [-1, 0, 0], false)
      this.ekle('kalak', ag(topla(g, can, icT), mP), { sok: [108, 14, -150], sira: .3, uc: [205, UST + 24, ZK + 18] })
    }

    // --- su klapesi: dirseğin altında, yaylı kol, mantarlı kapak
    { const c = V(86, 0, ZA / 2), e = V(0, UST, ZA / 2).normalize(), yn = V(1, 0, 0), w = yn.clone().cross(e).normalize(), nk = (a, q, z = 0) => c.clone().addScaledVector(yn, Math.cos(a) * (yR + q)).addScaledVector(e, Math.sin(a) * (yR + q)).addScaledVector(w, z), yn2 = a => yn.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a)), A = -66 * DER, B = -38 * DER
      const o = eksen(nk(A, 0).toArray(), yn2(A).toArray()), meme = tor(o, [[6, 3.4], [7, 3.2], [7.4, 2.5], [9.2, 2.4], [9.2, 1.3], [6, 1.3], [6, 3.4]], { dilim: 22 }), kap = tor(o, [[9.7, 2.9], [9.7, 3.5], [11.6, 3.5], [12.1, 3], [12.3, 0]], { dilim: 24 }), mnt = tor(o, [[9.2, 0], [9.2, 2.8], [10.6, 2.8]], { dilim: 20 })
      const kolG = kol([nk(A - .02, 11.7), nk(A + .16, 12.3), nk(B - .1, 12.6), nk(B + .06, 12.7), nk(B + .3, 12.6), nk(B + .52, 14)], s => lerp(1.8, 3.4, smooth(.55, 1, s)), .75, { ust: yn2(B).toArray(), n: 22 })
      const pv = nk(B, 10.8), py = new Yol([pv.clone().addScaledVector(w, -4.4), pv.clone().addScaledVector(w, 4.4)]), pim = tor(py, [[-.6, 0], [-.6, 1.3], [.2, 1.3], [.2, .8], [8.6, .8], [8.6, 1.3], [9.4, 1.3], [9.4, 0]], { dilim: 14 }), yan = [-3.2, 3.2].map(z => kol([nk(B, 5.6, z), nk(B, 12.2, z)], 2.1, .55, { ust: w.toArray(), n: 6 }))
      const hy = []; for (let k = 0; k <= 60; k++) { const t = k / 60, q = t * 4 * TAU; hy.push(pv.clone().addScaledVector(w, lerp(-2.2, 2.2, t)).addScaledVector(yn2(B), Math.cos(q) * 1.6).addScaledVector(yn2(B + PI / 2), Math.sin(q) * 1.6)) } hy.push(nk(B - .1, 9.6, 2.2), nk(A + .2, 10.9, 1.2)); const yy = new Yol(hy)
      this.ekle('su-klapesi', [ag(topla(meme, kap, kolG, pim, yan), mP2), ag(mnt, mMantar), ag(tor(yy, [[0, .32], [yy.L, .32]], { dilim: 6 }), mYay)], { sok: [150, -58, 0], sira: .02, uc: nk(B + .3, 12.8).toArray() })
    }

    // --- parmaklık: ağız borusunun üstünde serçe parmak kancası
    { const x = -4; this.ekle('parmaklik', ag(topla(kol([[x + 12, UST + 7.2, ZA], [x, UST + 7.7, ZA], [x - 12, UST + 7.2, ZA]], s => lerp(1.4, 3.1, Math.sin(PI * clamp(s * .9 + .05))), .7, { ust: [0, 1, 0], n: 14 }), kol([[x + 7, UST + 7.8, ZA], [x - 1, UST + 8.6, ZA], [x - 8.4, UST + 12, ZA], [x - 11.4, UST + 19, ZA], [x - 8.6, UST + 26.4, ZA], [x - 1.4, UST + 29.8, ZA], [x + 5.4, UST + 28.6, ZA]], s => lerp(2.5, 3.2, s), .95, { yan: [0, 0, 1], n: 34, dilim: 14 })), mP), { sok: [-88, 84, 88], sira: .05, uc: [x - 10, UST + 22, ZA + 2.4] }) }

    // --- bağlantı: ağız borusu ile kalak arasındaki eğik çubuklar
    this.ekle('baglanti', ag(topla(dikme([-146, UST, ZA], [-96, UST, ZK], 5.9, 7.9, 1.6, true), dikme([34, UST, ZA], [84, UST, ZK], 7, 12, 1.6, true), dikme([TX[2] + 3, UST, ZA], [TX[2] + 3, UST, 6], 6.6, 3.4, 1.7), dikme([TX[0], UST, ZA], [TX[0], UST, 6], 5.8, 3.4, 1.7)), mP2), { sok: [122, 104, -75], sira: .2, uc: [60, UST + 1.6, 0] })
  }
  cal({ midi, tel, sure = .5 } = {}) {
    midi = midi ?? tel; if (midi == null) return
    let y = midi + 2; while (y < 54) y += 12; while (y > 88) y -= 12
    const p = TRPARMAK[y]; this._kalan = sure; this.piston.forEach((k, i) => k.h = p.includes(i + 1) ? 1 : 0)
  }
  guncelle(t, dt) {
    if (this._kalan > 0 && (this._kalan -= dt) <= 0) for (const p of this.piston) p.h = 0
    const e = 1 - Math.exp(-dt * 30)
    for (const p of this.piston) { if (p.b === p.h) continue; p.b += (p.h - p.b) * e; if (Math.abs(p.b - p.h) < .002) p.b = p.h; const d = -INIS * p.b; for (const m of p.ag) m.position.y = d; p.yay.scale.y = (22.5 + d) / 22.5 }
  }
  /** Havanın yolu: ağızlık, ağız borusu, akort sürgüsü, 3. 2. 1. piston, kalak. basili[i] doğruysa o pistonun sürgüsü de dolaşılır */
  havaYolu(basili = [false, false, false]) {
    const o = [], ekle = q => { for (const p of q) if (!o.length || o[o.length - 1].distanceTo(p) > .4) o.push(p) }
    for (let x = -256; x < -10; x += 3) o.push(V(x, UST, ZA))
    ekle(this.AK.noktalar(3)); for (const i of [2, 1, 0]) {
      if (basili[i]) { const s = new Yol(SURGU[i]()); ekle(gecit(i, 1)); ekle(s.noktalar(2.5, 5, s.L - 5)); ekle(gecit(i, 2)) } else ekle(gecit(i, 0))
      if (i) ekle([V(TX[i] - 12, -38, 0)])
    }
    ekle(this.KY.noktalar(3, 5)); o.push(V(258, UST, ZK)); return o
  }
}
/** Destek çubuğu: iki boru ekseni arasında, uçları boruya oturan tabanlı. ra, rb: uçlardaki boru yarıçapı */
function dikme(a, b, ra, rb, r = 1.7, egik = false) {
  a = V(...a); b = V(...b); const y = new Yol([a, b]), L = y.L
  // eğik çubukta boru yüzeyi çubuk ekseninde daha uzaktadır
  const d = b.clone().sub(a).normalize(), k = egik ? 1 / Math.hypot(d.y, d.z) : 1, s0 = ra * k - .3, s1 = L - rb * k + .3
  const kisa = s1 - s0 < 7
  const g = [tor(y, kisa ? [[s0, 0], [s0, 3], [s0 + .7, 2.8], [s0 + 1.1, r], [s1 - 1.1, r], [s1 - .7, 2.8], [s1, 3], [s1, 0]] : [[s0, 0], [s0, r * 1.9], [s0 + .8, r * 1.8], [s0 + 1.4, r], [s0 + 3.4, r], [s0 + 3.8, r + .7], [s0 + 5, r + .85], [s0 + 6.2, r + .7], [s0 + 6.6, r * .9], [s1 - 6.6, r * .9], [s1 - 6.2, r + .7], [s1 - 5, r + .85], [s1 - 3.8, r + .7], [s1 - 3.4, r], [s1 - 1.4, r], [s1 - .8, r * 1.8], [s1, r * 1.9], [s1, 0]], { dilim: 18, kirik: 40 })]
  return topla(g)
}
