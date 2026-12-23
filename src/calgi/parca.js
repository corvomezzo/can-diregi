// Çalgı iskeleti: adlandırılmış parçalar, sökülme yönleri ve hareketler tek biçimde tutulur.
import * as THREE from 'three'

export class Calgi {
  /** kok: sahneye eklenen grup (mm). parcalar: Map id -> parça */
  constructor(id) { this.id = id; this.kok = new THREE.Group(); this.kok.name = id; this.parcalar = new Map(); this.teller = []; this._t = 0 }
  /**
   * Parça ekler.
   * id: veri.js içindeki parça kimliği. ag: Mesh/Group listesi.
   * sok: [x,y,z] sökülünce gideceği yer farkı (mm). sira: 0..1, sökülmede kaçıncı sırada ayrılır.
   * ic: true ise içeride kalan parça (röntgende parlar). kabuk: true ise röntgende saydamlaşır.
   * uc: [x,y,z] etiket çizgisinin değeceği nokta (parça uzayı, mm)
   */
  ekle(id, ag, { sok = [0, 0, 0], sira = 0, ic = false, kabuk = false, uc = null } = {}) {
    const g = new THREE.Group(); g.name = id;[].concat(ag).forEach(m => g.add(m))
    g.traverse(o => { if (o.isMesh) { o.castShadow = !kabuk || true; o.receiveShadow = true; o.userData.parca = id } })
    const p = { id, grup: g, sok: new THREE.Vector3(...sok), sira, ic, kabuk, uc: uc && new THREE.Vector3(...uc) }
    this.parcalar.set(id, p); this.kok.add(g); return p
  }
  /** Sökme miktarı 0..1 */
  sok(t) {
    if (t === this._t) return; this._t = t
    for (const p of this.parcalar.values()) { const a = p.sira * .45, u = Math.min(1, Math.max(0, (t - a) / (1 - .45))), e = u * u * (3 - 2 * u); p.grup.position.copy(p.sok).multiplyScalar(e) }
  }
  /** Parçanın merkezi ve yarıçapı (kök uzayında, sökülmemiş halde) */
  kutu(id) {
    const p = this.parcalar.get(id); if (p._k) return p._k
    const b = new THREE.Box3(), q = p.grup.position.clone(); p.grup.position.set(0, 0, 0); p.grup.updateMatrixWorld(true)
    const inv = new THREE.Matrix4().copy(this.kok.matrixWorld).invert(), t = new THREE.Box3(), m4 = new THREE.Matrix4()
    this.kok.updateMatrixWorld(true); inv.copy(this.kok.matrixWorld).invert()
    p.grup.traverse(o => {
      if (!o.isMesh || !o.geometry) return
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i += Math.max(1, o.count >> 5)) { o.getMatrixAt(i, m4); t.copy(o.geometry.boundingBox).applyMatrix4(m4.premultiply(o.matrixWorld).premultiply(inv)); b.union(t) } } else b.union(t.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)))
    })
    p.grup.position.copy(q); p.grup.updateMatrixWorld(true)
    const r = p.uc || b.getCenter(new THREE.Vector3())
    return p._k = { merkez: b.getCenter(new THREE.Vector3()), yari: b.getSize(new THREE.Vector3()).length() / 2, uc: r.clone(), kutu: b }
  }
  /** Nota çalınca görüntü tepkisi. i: tel/tuş/perde sırası, sure sn, guc 0..1. Alt sınıflar doldurur. */
  cal(nota) { }
  /** Her karede. t: saniye, dt: fark */
  guncelle(t, dt) { }
}
export const ag = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...[].concat(o.s, o.s, o.s).slice(0, 3)); return m }

/** Titreşen tel: iki uç arasında gerilir, cal() ile titrer. Köşe gölgelendiricisinde hesaplanır. */
export function tel(yol, yari, mat, { kenar = 7, bolum = 48, serbest = [0, 1] } = {}) {
  // yol: [[x,y,z],...]; serbest: titreşen bölümün başlangıç ve bitiş oranı (uzunluk olarak)
  const pts = yol.map(p => new THREE.Vector3(...p)), L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); const T = L[L.length - 1]
  const k = new Set(L.map(l => +(l / T).toFixed(5))); for (let i = 0; i <= bolum; i++) k.add(+(serbest[0] + (serbest[1] - serbest[0]) * i / bolum).toFixed(5))
  const ts = [...k].sort((a, b) => a - b), at = t => { const l = t * T; let i = 0; while (i < L.length - 2 && L[i + 1] < l) i++; return pts[i].clone().lerp(pts[i + 1], (l - L[i]) / (L[i + 1] - L[i] || 1)) }
  const pos = [], nor = [], tt = [], idx = [], uv = [], n = ts.length
  for (let i = 0; i < n; i++) {
    const c = at(ts[i]), d = at(Math.min(1, ts[i] + .002)).sub(at(Math.max(0, ts[i] - .002))).normalize(), a = new THREE.Vector3(0, 0, 1); if (Math.abs(d.z) > .95) a.set(1, 0, 0); a.cross(d).normalize(); const b = d.clone().cross(a)
    for (let j = 0; j <= kenar; j++) { const q = j / kenar * Math.PI * 2, x = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); pos.push(c.x + x.x * yari, c.y + x.y * yari, c.z + x.z * yari); nor.push(x.x, x.y, x.z); tt.push(Math.min(1, Math.max(0, (ts[i] - serbest[0]) / (serbest[1] - serbest[0])))); uv.push(j / kenar, ts[i] * T) }
  }
  const m = kenar + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < kenar; j++) { const a = i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1)); g.setIndex(idx)
  // sarım yönü denetimi
  { const p = g.attributes.position.array, q = g.attributes.normal.array, I = g.index.array, a = I[0] * 3, b = I[1] * 3, c = I[2] * 3; const e = new THREE.Vector3(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]).cross(new THREE.Vector3(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2])); if (e.x * q[a] + e.y * q[a + 1] + e.z * q[a + 2] < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t } }
  mat = mat.clone(); const u = { uGen: { value: 0 }, uFz: { value: 0 }, uYn: { value: new THREE.Vector3(1, 0, 0) } }
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; uniform float uGen,uFz; uniform vec3 uYn;').replace('#include <begin_vertex>', `#include <begin_vertex>
 float zz=sin(aT*3.14159); transformed+=uYn*uGen*(zz*sin(uFz)+.35*sin(aT*6.28318)*sin(uFz*2.03+1.)+.15*sin(aT*9.42478)*sin(uFz*3.01));`) }
  mat.customProgramCacheKey = () => 'tel'
  const o = new THREE.Mesh(g, mat); o.castShadow = true; o.userData.tel = u; o.userData.telAn = { gen: 0, sure: 0, son: 0 }
  return o
}
/** Tellerin sönümünü yürütür. genlik mm */
export function telVur(o, genlik, sure, surekli = false) { const a = o.userData.telAn; a.g0 = genlik; a.kalan = sure; a.sure = sure; a.surekli = surekli }
export function telYurut(o, t, dt) { const a = o.userData.telAn, u = o.userData.tel; if (!a.kalan) { if (u.uGen.value) u.uGen.value = 0; return } a.kalan = Math.max(0, a.kalan - dt); const k = a.kalan / a.sure; u.uGen.value = a.g0 * (a.surekli ? Math.min(1, k * 6) * Math.min(1, (1 - k) * 12 + .15) : k * k); u.uFz.value = t * 131 }
