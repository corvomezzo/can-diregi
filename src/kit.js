// Geometri takımı. Bütün ölçüler milimetre. Eksenler: x sağ-sol, y boy, z ön yüz (dinleyiciye bakan).
import * as THREE from 'three'
import Delaunator from 'delaunator'
import { mergeGeometries, toCreasedNormals, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---------- 2B eğriler ----------
/** Kübik Bezier parçaları: [[p0,c1,c2,p1], ...] -> nokta listesi */
export function bezier(parcalar, n = 24) {
  const out = []
  parcalar.forEach((s, k) => {
    if (s.length === 2) { if (!k) out.push([...s[0]]); out.push([...s[1]]); return }
    for (let i = k ? 1 : 0; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
      out.push([a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]])
    }
  })
  return out
}
/** Noktalardan geçen yumuşak eğri (Catmull-Rom). pts 2B ya da 3B olabilir, aynı türde döner. */
export function egri(pts, n = 60, kapali = false) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] || 0)), kapali, 'centripetal')
  const r = c.getSpacedPoints(n).map(p => pts[0].length > 2 ? [p.x, p.y, p.z] : [p.x, p.y])
  if (kapali) r.pop()
  return r
}
/** Kapalı çokgeni eşit aralıkla yeniden örnekler; keskin köşeleri korur */
export function ornekle(poly, adim, kose = 0.6) {
  const n = poly.length, out = []
  const L = i => Math.hypot(poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1])
  const sivri = i => {
    const a = poly[(i + n - 1) % n], b = poly[i], c = poly[(i + 1) % n]
    const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0])
    let d = Math.abs(t2 - t1); if (d > Math.PI) d = 2 * Math.PI - d
    return d > kose
  }
  let ks = []; for (let i = 0; i < n; i++) if (sivri(i)) ks.push(i)
  if (!ks.length) ks = [0]
  for (let k = 0; k < ks.length; k++) {
    const a = ks[k], b = ks[(k + 1) % ks.length]
    let idx = [a], i = a; do { i = (i + 1) % n; idx.push(i) } while (i !== b)
    let top = 0; for (let j = 0; j < idx.length - 1; j++) top += L(idx[j])
    const m = Math.max(1, Math.round(top / adim)), st = top / m
    let j = 0, acc = 0
    for (let q = 0; q < m; q++) {
      const h = q * st
      while (j < idx.length - 2 && acc + L(idx[j]) < h) { acc += L(idx[j]); j++ }
      const l = L(idx[j]) || 1, t = clamp((h - acc) / l), p = poly[idx[j]], r = poly[idx[j + 1]]
      out.push([lerp(p[0], r[0], t), lerp(p[1], r[1], t)])
    }
  }
  return out
}
export const alan = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1] } return a / 2 }
export const icinde = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }
/** Noktanın çokgen kenarına uzaklığı */
export function uzaklik(p, x, y) {
  let m = 1e18
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], ay = p[j][1], bx = p[i][0] - ax, by = p[i][1] - ay, l = bx * bx + by * by
    let t = l ? ((x - ax) * bx + (y - ay) * by) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = x - ax - t * bx, dy = y - ay - t * by, d = dx * dx + dy * dy
    if (d < m) m = d
  }
  return Math.sqrt(m)
}
/** Çokgeni içeri (d>0) ya da dışarı (d<0) kaydırır */
export function kaydir(poly, d) {
  const ccw = alan(poly) > 0 ? 1 : -1, n = poly.length
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n]
    let n1x = -(p[1] - a[1]), n1y = p[0] - a[0], n2x = -(b[1] - p[1]), n2y = b[0] - p[0]
    const l1 = Math.hypot(n1x, n1y) || 1, l2 = Math.hypot(n2x, n2y) || 1
    n1x /= l1; n1y /= l1; n2x /= l2; n2y /= l2
    let nx = n1x + n2x, ny = n1y + n2y; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
    const k = Math.min(1.8, 1 / Math.max(.35, nx * n1x + ny * n1y))
    return [p[0] + nx * d * ccw * k, p[1] + ny * d * ccw * k]
  })
}
/** Yarım hattı (x>=0, alttan üste) aynalayıp kapalı çokgen yapar */
export function aynala(yarim) {
  const sol = yarim.slice().reverse().filter(p => Math.abs(p[0]) > 1e-6).map(p => [-p[0], p[1]])
  return [...yarim, ...sol]
}
/** sdf(x,y)<0 bölgesinin sınırını çıkarır (yürüyen kareler). Kapalı çokgenler döner. */
export function kontur(sdf, [x0, y0, x1, y1], h) {
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), g = new Float32Array((nx + 1) * (ny + 1))
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) g[j * (nx + 1) + i] = sdf(x0 + i * h, y0 + j * h) || 1e-6
  const seg = new Map(), at = (i, j) => g[j * (nx + 1) + i]
  const ke = (i, j, d) => (j * (nx + 1) + i) * 2 + d, pt = new Map()
  const P = (i, j, d) => { const k = ke(i, j, d); if (!pt.has(k)) { const a = at(i, j), b = d ? at(i, j + 1) : at(i + 1, j), t = a / (a - b); pt.set(k, d ? [x0 + i * h, y0 + (j + t) * h] : [x0 + (i + t) * h, y0 + j * h]) } return k }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = at(i, j) < 0, b = at(i + 1, j) < 0, c = at(i + 1, j + 1) < 0, d = at(i, j + 1) < 0, m = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0)
    if (!m || m === 15) continue
    const A = () => P(i, j, 0), R = () => P(i + 1, j, 1), T = () => P(i, j + 1, 0), Lf = () => P(i, j, 1), s = (p, q) => seg.set(p, q)
    switch (m) { case 1: s(A(), Lf()); break; case 2: s(R(), A()); break; case 3: s(R(), Lf()); break; case 4: s(T(), R()); break; case 5: s(A(), Lf()); s(T(), R()); break; case 6: s(T(), A()); break; case 7: s(T(), Lf()); break; case 8: s(Lf(), T()); break; case 9: s(A(), T()); break; case 10: s(R(), A()); s(Lf(), T()); break; case 11: s(R(), T()); break; case 12: s(Lf(), R()); break; case 13: s(A(), R()); break; case 14: s(Lf(), A()); break }
  }
  const out = []
  while (seg.size) { const st = seg.keys().next().value, q = []; let k = st; while (seg.has(k)) { q.push(pt.get(k)); const n = seg.get(k); seg.delete(k); k = n } if (q.length > 5) out.push(q) }
  return out
}

// ---------- 3B yüzeyler ----------
function geo(pos, idx, ek = {}) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  for (const [k, [a, n]] of Object.entries(ek)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
  if (idx) g.setIndex(idx)
  return g
}
/**
 * Levha: dış hat + delikler + üst/alt yükseklik fonksiyonları. Kemerli göğüs, ses tahtası, döküm plaka, çenelik...
 * ust/alt: (x, y, d) => z ; d = dış kenara uzaklık. halka: kenardan içeri ek nokta halkaları (mm).
 * Özellikler: aKenar = dış kenara uzaklık, uv = (x, y)
 */
function _levha({ hat, delik = [], ust, alt, adim = 6, sinir = 2, delikSinir, halka = [], eps = .25 }) {
  hat = ornekle(hat, sinir); if (alan(hat) < 0) hat.reverse()
  delik = delik.map(d => { d = ornekle(d, delikSinir || sinir * .5); if (alan(d) > 0) d.reverse(); return d })
  const P = [], ilk = [0]
  for (const p of hat) P.push(p)
  for (const d of delik) { ilk.push(P.length); for (const p of d) P.push(p) }
  const nSinir = P.length, son = halka.length ? halka[halka.length - 1] : 0
  const dis = (x, y) => uzaklik(hat, x, y)
  const dDel = (x, y) => { let m = 1e9; for (const d of delik) { let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; if (!d.bb) { for (const q of d) { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[0]); by1 = Math.max(by1, q[1]) } d.bb = [bx0, by0, bx1, by1] } const b = d.bb; if (x < b[0] - adim || x > b[2] + adim || y < b[1] - adim || y > b[3] + adim) continue; m = Math.min(m, icinde(d, x, y) ? -1 : uzaklik(d, x, y)) } return m }
  for (const h of halka) { const r = kaydir(hat, h), st = h < sinir * 3.6 ? 1 : Math.max(1, Math.round(Math.min(adim, h * .9 + sinir) / sinir)); for (let i = 0; i < r.length; i += st) { const [x, y] = r[i]; if (icinde(hat, x, y) && dis(x, y) > h * .93 && dDel(x, y) > sinir * .5) P.push([x, y]) } }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (const p of hat) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]) }
  const hy = adim * .866; let r = 0
  for (let y = y0 + hy * .5; y < y1; y += hy, r++) for (let x = x0 + (r & 1 ? adim * .5 : 0); x < x1; x += adim) if (icinde(hat, x, y) && dis(x, y) > son + adim * .45 && dDel(x, y) > adim * .4) P.push([x, y])
  const D = Delaunator.from(P).triangles, tri = []
  for (let i = 0; i < D.length; i += 3) {
    const a = P[D[i]], b = P[D[i + 1]], c = P[D[i + 2]], cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-5) continue
    if (!icinde(hat, cx, cy) || delik.some(d => icinde(d, cx, cy))) continue
    const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
    tri.push(D[i], s ? D[i + 1] : D[i + 2], s ? D[i + 2] : D[i + 1])
  }
  const N = P.length, pos = [], nor = [], uv = [], ke = [], idx = [], d0 = P.map((p, i) => i < hat.length ? 0 : dis(p[0], p[1]))
  const Z = f => (x, y) => f(x, y, dis(x, y))
  for (const [f, yon] of [[ust, 1], [alt, -1]]) {
    const F = Z(f), e = eps
    for (let i = 0; i < N; i++) {
      let [x, y] = P[i]; const z = f(x, y, d0[i]); pos.push(x, y, z)
      // kenar noktasında türevi içeriden al
      let nx, ny; const a = F(x - e, y), b = F(x + e, y), c = F(x, y - e), d = F(x, y + e)
      nx = -(b - a) / (2 * e); ny = -(d - c) / (2 * e)
      const l = Math.hypot(nx, ny, 1); nor.push(yon * nx / l, yon * ny / l, yon / l); uv.push(x, y); ke.push(d0[i])
    }
  }
  for (let i = 0; i < tri.length; i += 3) { idx.push(tri[i], tri[i + 1], tri[i + 2]); idx.push(N + tri[i], N + tri[i + 2], N + tri[i + 1]) }
  // yan duvarlar (kendi normalleriyle)
  const halkalar = [hat, ...delik]
  halkalar.forEach((h, k) => {
    const n = h.length, b = pos.length / 3, il = ilk[k]
    for (let i = 0; i < n; i++) {
      const a = h[(i + n - 1) % n], c = h[(i + 1) % n], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1
      const zt = pos[(il + i) * 3 + 2], zb = pos[(N + il + i) * 3 + 2]
      pos.push(h[i][0], h[i][1], zt, h[i][0], h[i][1], zb); for (let q = 0; q < 2; q++) { nor.push(ty / l, -tx / l, 0); uv.push(h[i][0], h[i][1]); ke.push(k ? 40 : 0) }
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(b + i * 2, b + i * 2 + 1, b + j * 2, b + j * 2, b + i * 2 + 1, b + j * 2 + 1) }
  })
  return geo(pos, idx, { normal: [nor, 3], uv: [uv, 2], aKenar: [ke, 1] })
}
/**
 * Kesitleri birbirine bağlar. kesitler: [[ [x,y,z], ... ], ...] hepsi aynı nokta sayısında.
 * kapali: kesit halkası kapalı mı; kapak: uçlar kapansın mı; kirik: bu açıdan (derece) keskin kenarlar yumuşatılmaz
 */
function _kesitler(K, { kapali = true, kapak = true, kirik = 40, dongu = false, uvBoy = null } = {}) {
  const m = K[0].length, n = K.length, pos = [], idx = [], uv = []; let boy = 0
  for (let i = 0; i < n; i++) {
    if (i) boy += Math.hypot(K[i][0][0] - K[i - 1][0][0], K[i][0][1] - K[i - 1][0][1], K[i][0][2] - K[i - 1][0][2])
    let c = 0
    for (let j = 0; j < m; j++) { const p = K[i][j]; if (j) c += Math.hypot(p[0] - K[i][j - 1][0], p[1] - K[i][j - 1][1], p[2] - K[i][j - 1][2]); pos.push(p[0], p[1], p[2]); uv.push(c, uvBoy ? uvBoy(i) : boy) }
  }
  const M = kapali ? m : m - 1, Nn = dongu ? n : n - 1
  for (let i = 0; i < Nn; i++) for (let j = 0; j < M; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = ((i + 1) % n) * m + j, d = ((i + 1) % n) * m + (j + 1) % m; idx.push(a, b, c, b, d, c) }
  if (kapak && !dongu && kapali) for (const u of [0, n - 1]) {
    const K0 = K[u]
    // kapağı düzlemine izdüşürüp üçgenle
    const c = V(), nn = V(); for (let j = 0; j < m; j++) { const a = K0[j], b = K0[(j + 1) % m]; nn.x += (a[1] - b[1]) * (a[2] + b[2]); nn.y += (a[2] - b[2]) * (a[0] + b[0]); nn.z += (a[0] - b[0]) * (a[1] + b[1]); c.x += a[0]; c.y += a[1]; c.z += a[2] }
    if (nn.length() < 1e-9) continue
    nn.normalize(); const ux = Math.abs(nn.x) < .9 ? V(1, 0, 0) : V(0, 1, 0); ux.cross(nn).normalize(); const uy = nn.clone().cross(ux)
    const q = K0.map(p => new THREE.Vector2(p[0] * ux.x + p[1] * ux.y + p[2] * ux.z, p[0] * uy.x + p[1] * uy.y + p[2] * uy.z))
    const b = pos.length / 3; K0.forEach(p => { pos.push(...p); uv.push(0, 0) })
    for (const t of THREE.ShapeUtils.triangulateShape(q, [])) u ? idx.push(b + t[0], b + t[1], b + t[2]) : idx.push(b + t[0], b + t[2], b + t[1])
  }
  let g = geo(pos, idx, { uv: [uv, 2] })
  // yön denetimi: hacim eksi çıkarsa çevir
  let vol = 0; const A = g.index.array
  for (let i = 0; i < A.length; i += 3) { const a = A[i] * 3, b = A[i + 1] * 3, c = A[i + 2] * 3; vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]) }
  if (vol < 0) for (let i = 0; i < A.length; i += 3) { const t = A[i + 1]; A[i + 1] = A[i + 2]; A[i + 2] = t }
  return kirikli(g, kirik)
}
/** Keskin kenarı koruyan normal hesabı */
export function kirikli(g, derece = 40) {
  const uv = g.attributes.uv; g = toCreasedNormals(g, derece * Math.PI / 180)
  return mergeVertices(g, 1e-3)
}
/** 3B yol boyunca yuvarlak boru. yari: sayı ya da t=>yarıçap */
function _boru(yol, yari, { kenar = 10, n = null, kapali = false, duz = false, uc = true } = {}) {
  const pts = yol.map(p => p.isVector3 ? p : V(...p)), c = duz ? new THREE.CurvePath() : new THREE.CatmullRomCurve3(pts, kapali, 'centripetal')
  if (duz) for (let i = 0; i < pts.length - 1; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1]))
  n = n || Math.max(1, (pts.length - 1) * (duz ? 1 : 8)); const R = typeof yari === 'function' ? yari : () => yari
  const pos = [], nor = [], idx = [], uv = [], L = c.getLength()
  const Q = [], T = []; for (let i = 0; i <= n; i++) { Q.push(duz ? pts[Math.min(i, pts.length - 1)] : c.getPointAt(i / n)); }
  for (let i = 0; i <= n; i++) T.push(kapali ? c.getTangentAt(i / n) : Q[Math.min(n, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize())
  let nr = Math.abs(T[0].y) < .9 ? V(0, 1, 0) : V(1, 0, 0); nr.cross(T[0]).normalize()
  for (let i = 0; i <= n; i++) {
    if (i) { const ax = T[i - 1].clone().cross(T[i]), s = ax.length(); if (s > 1e-7) nr.applyAxisAngle(ax.normalize(), Math.atan2(s, T[i - 1].dot(T[i]))); nr.addScaledVector(T[i], -nr.dot(T[i])).normalize() }
    const bi = T[i].clone().cross(nr), r = R(i / n), r2 = (R(Math.min(1, (i + 1) / n)) - R(Math.max(0, (i - 1) / n))) / (2 * L / n)
    for (let j = 0; j <= kenar; j++) { const a = j / kenar * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), x = nr.x * cs + bi.x * sn, y = nr.y * cs + bi.y * sn, z = nr.z * cs + bi.z * sn; pos.push(Q[i].x + x * r, Q[i].y + y * r, Q[i].z + z * r); const v = V(x - T[i].x * r2, y - T[i].y * r2, z - T[i].z * r2).normalize(); nor.push(v.x, v.y, v.z); uv.push(j / kenar * 2 * Math.PI * r, i / n * L) }
  }
  const m = kenar + 1; for (let i = 0; i < n; i++) for (let j = 0; j < kenar; j++) { const a = i * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m) }
  if (uc && !kapali) for (const u of [0, n]) { const b = pos.length / 3, s = u ? 1 : -1; pos.push(Q[u].x, Q[u].y, Q[u].z); nor.push(T[u].x * s, T[u].y * s, T[u].z * s); uv.push(0, 0); for (let j = 0; j <= kenar; j++) { const k = (u * m + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); nor.push(T[u].x * s, T[u].y * s, T[u].z * s); uv.push(0, 0) } for (let j = 0; j < kenar; j++) u ? idx.push(b, b + 1 + j, b + 2 + j) : idx.push(b, b + 2 + j, b + 1 + j) }
  return geo(pos, idx, { normal: [nor, 3], uv: [uv, 2] })
}
/** Torna: profil [[yarıçap, boy], ...] y ekseni çevresinde. eksen: 'x'|'y'|'z' */
function _torna(profil, { eksen = 'y', dilim = 32, kirik = 35 } = {}) {
  let g = new THREE.LatheGeometry(profil.map(p => new THREE.Vector2(Math.max(p[0], 0), p[1])), dilim)
  g.deleteAttribute('normal'); g = kirikli(g, kirik)
  if (eksen === 'x') g.rotateZ(-Math.PI / 2); if (eksen === 'z') g.rotateX(Math.PI / 2)
  return g
}
function _kutu(w, h, d, r = 0, x = 0, y = 0, z = 0, seg = 3) { const g = r ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return r ? mergeVertices(g) : g }
function _silindir(r, h, eksen = 'y', x = 0, y = 0, z = 0, dilim = 24, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, h, dilim); if (eksen === 'x') g.rotateZ(-Math.PI / 2); if (eksen === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return g }
function _kure(r, x = 0, y = 0, z = 0, n = 20) { const g = new THREE.SphereGeometry(r, n, Math.ceil(n * .7)); g.translate(x, y, z); return g }
/** Düz hattı derinliğe uzatır (z yönünde). hat: [[x,y]], delik: çokgenler */
function _uzat(hat, derinlik, { delik = [], pah = 0, pahSeg = 2, kirik = 35 } = {}) {
  const s = new THREE.Shape(hat.map(p => new THREE.Vector2(...p))); s.holes = delik.map(d => new THREE.Path(d.map(p => new THREE.Vector2(...p))))
  let g = new THREE.ExtrudeGeometry(s, { depth: derinlik - 2 * pah, bevelEnabled: pah > 0, bevelSize: pah, bevelOffset: -pah, bevelThickness: pah, bevelSegments: pahSeg, curveSegments: 12, steps: 1 }); g.translate(0, 0, pah)
  g.deleteAttribute('normal'); return kirikli(g, kirik)
}
/** Birkaç geometriyi tek parçada toplar (özellikleri eşitler) */
function _birlestir(...gs) {
  gs = gs.flat().filter(Boolean).map(g => { g = g.index ? g : mergeVertices(g); const o = new THREE.BufferGeometry(); o.setIndex(g.index); for (const k of ['position', 'normal', 'uv', 'aKenar']) { const a = g.attributes[k]; if (a) o.setAttribute(k, a); else if (k === 'normal') { g.computeVertexNormals(); o.setAttribute(k, g.attributes.normal) } else if (k !== 'position') { const n = k === 'uv' ? 2 : 1; o.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * n).fill(k === 'aKenar' ? 60 : 0), n)) } } return o })
  return gs.length === 1 ? gs[0] : mergeGeometries(gs, false)
}
/** Kesit halkası yardımcıları: elips ve D profili */
export const elips = (cx, cy, rx, ry, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] })
export { THREE }

// ---------- işçi (worker) kaydı ----------
// Ağır geometri işçide bir kez kurulup kaydedilir; ana iş parçacığı aynı kurucuyu çalıştırırken hazır geometriyi sırayla alır.
let mod = 0, kayit = [], sira = 0 // 0: düz, 1: kaydet, 2: oynat
const OZ = ['position', 'normal', 'uv', 'aKenar']
const sar = f => (...a) => {
  if (mod === 2) { const k = kayit[sira++]; if (k) { const g = new THREE.BufferGeometry(); for (const n of OZ) if (k[n]) g.setAttribute(n, new THREE.BufferAttribute(k[n], k[n + 'N'])); if (k.i) g.setIndex(new THREE.BufferAttribute(k.i, 1)); return g } }
  const g = f(...a)
  if (mod === 1) { const k = {}; for (const n of OZ) { const t = g.attributes[n]; if (t) { k[n] = t.array.slice(); k[n + 'N'] = t.itemSize } } if (g.index) k.i = g.index.array.slice(); kayit.push(k) }
  return g
}
export function kaydet(f) { mod = 1; kayit = []; try { f() } finally { mod = 0 } return kayit }
export function oynat(k, f) { mod = 2; kayit = k; sira = 0; try { return f() } finally { mod = 0; kayit = [] } }
export const levha = sar(_levha), kesitler = sar(_kesitler), boru = sar(_boru), torna = sar(_torna), kutu = sar(_kutu), silindir = sar(_silindir), kure = sar(_kure), uzat = sar(_uzat), birlestir = sar(_birlestir)
