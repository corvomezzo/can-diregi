// 3D sahne: tek kamera, duruşla (poz) yönetilen çalgılar, gölge, röntgen ve vurgu.
import * as THREE from 'three'
import { ortam } from './isik.js'
import { KADRO } from './kadro.js'
import { oynat } from './kit.js'
import { CALGI } from './veri.js'

const D = 12, FOV = 24, RAD = Math.PI / 180
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), v2 = new THREE.Vector3()

export class Motor {
  constructor(cv, { mobil }) {
    this.mobil = mobil; const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
    this.dpr = Math.min(devicePixelRatio || 1, mobil ? 2 : 2); const s = this.s = new THREE.Scene(); s.environmentIntensity = .9; this.k = new THREE.PerspectiveCamera(FOV, 1, .15, 90); this.k.position.z = D; this.vh = 2 * D * Math.tan(FOV / 2 * RAD)
    const L = this.L = new THREE.DirectionalLight('#fff1dc', 2.5); L.position.set(-4.6, 6.4, 9); L.castShadow = true; L.shadow.mapSize.setScalar(mobil ? 1536 : 3072); L.shadow.bias = -.0006; L.shadow.normalBias = .012; L.shadow.radius = 3.5; s.add(L, L.target); const L2 = new THREE.DirectionalLight('#dfe9ff', .7); L2.position.set(7, 1.5, -3); s.add(L2)
    this.golge = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .36 })); this.golge.receiveShadow = true; this.golge.position.z = -3; s.add(this.golge)
    this.oge = new Map(); this.bek = new Map(); this._no = 0; this.ray = new THREE.Raycaster(); this.t = 0
    this.isci = []; const say = Math.min(mobil ? 2 : 3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)); try { for (let i = 0; i < say; i++) { const w = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const b = this.bek.get(e.data.no); if (b) { this.bek.delete(e.data.no); b(e.data) } }; w.onerror = e => { console.warn('isci calismadi', e.message); this.isci = []; for (const b of this.bek.values()) b({}); this.bek.clear() }; this.isci.push(w) } } catch { this.isci = [] }
  }
  boyut(w, h) { this.w = w; this.h = h; this.asp = w / h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.k.aspect = this.asp; this.k.updateProjectionMatrix(); const c = this.L.shadow.camera, q = this.vh * .5 * 1.25, y = q * Math.max(1, this.asp); c.left = -y; c.right = y; c.top = q; c.bottom = -q; c.near = 1; c.far = 34; c.updateProjectionMatrix() }
  getir(id) {
    if (this.oge.has(id)) return this.oge.get(id).soz
    const o = { id, hazir: false }; this.oge.set(id, o); this._kuyruk = this._kuyruk || Promise.resolve()
    let is = null; if (this.isci.length) { const no = ++this._no; is = new Promise(ok => { this.bek.set(no, ok); this.isci[no % this.isci.length].postMessage({ no, id }) }) }
    o.soz = this._kuyruk.then(async () => {
      const kur = await KADRO[id](); let k = null; if (is) { const c = await is; if (c.hata) console.warn('isci', id, c.hata); k = c.k }
      const t0 = performance.now(), c = k ? oynat(k, kur) : kur(); o.ms = performance.now() - t0; this._hazirla(o, c); try { await this.r.compileAsync(o.dis, this.k, this.s)
        // saydam hal ayrı gölgelendirici ister: şimdiden derle ki kaydırırken takılmasın
        const M = [...o.hal.values()].flatMap(h => [...h.m.keys()]).filter(m => !m.transparent); for (const m of M) { m.transparent = true; m.needsUpdate = true } await this.r.compileAsync(o.dis, this.k, this.s); for (const m of M) { m.transparent = false; m.needsUpdate = true } } catch (e) { console.warn(e) } o.dis.visible = false; o.hazir = true; return o
    }); this._kuyruk = o.soz.catch(e => { console.error('kurulamadi', id, e) }); return o.soz
  }
  _hazirla(o, c) {
    o.c = c; const g = o.dis = new THREE.Group(); g.add(c.kok); this.s.add(g); const gor = new Set(); o.hal = new Map()
    for (const [id, p] of c.parcalar) {
      const m = new Map(); p.grup.traverse(q => { if (!q.isMesh) return; q.userData.golge = q.castShadow; const cev = a => { if (gor.has(a) && !m.has(a) && !q.userData.tel) { const b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; m.set(b, { t: b.transparent, o: b.opacity, d: b.depthWrite, e: b.emissive && b.emissive.clone(), ei: b.emissiveIntensity }); return b } if (!m.has(a)) { gor.add(a); m.set(a, { t: a.transparent, o: a.opacity, d: a.depthWrite, e: a.emissive && a.emissive.clone(), ei: a.emissiveIntensity }) } return a }; q.material = Array.isArray(q.material) ? q.material.map(cev) : cev(q.material) })
      o.hal.set(id, { p, m, op: 1, h: 1, pr: 0, ph: 0 })
    }
    c.kok.updateMatrixWorld(true); const b = o.kutu = new THREE.Box3(); for (const id of c.parcalar.keys()) if (!id.startsWith('yay')) b.union(c.kutu(id).kutu); o.orta = b.getCenter(new THREE.Vector3()); o.boy = b.getSize(new THREE.Vector3())
  }
  /** P: {o:[mm], e:[-1..1,-1..1], b: ekran yüksekliğine sığan mm, r:[x,y,z] derece, sok} */
  poz(o, P) {
    const g = o.dis; g.visible = true; g.position.set(P.e[0] * this.vh * this.asp / 2, P.e[1] * this.vh / 2, 0); g.quaternion.setFromAxisAngle(Z, P.r[2] * RAD).multiply(qa.setFromAxisAngle(X, P.r[0] * RAD)).multiply(qb.setFromAxisAngle(Y, P.r[1] * RAD)); g.scale.setScalar(this.vh / P.b); o.c.kok.position.set(-P.o[0], -P.o[1], -P.o[2]); if (P.sok !== undefined) o.c.sok(P.sok); o.P = P
  }
  /** Parça görünürlüğü. f(id, parca) => hedef saydamlık 0..1 ; pf => parlama 0..1 */
  hal(o, f, pf) { for (const [id, h] of o.hal) { h.h = f ? f(id, h.p) : 1; h.ph = pf ? pf(id, h.p) : 0 } }
  _halYurut(o, dt) {
    const a = 1 - Math.exp(-dt * 9); for (const h of o.hal.values()) {
      if (Math.abs(h.op - h.h) > .002) h.op += (h.h - h.op) * a; else h.op = h.h; if (Math.abs(h.pr - h.ph) > .002) h.pr += (h.ph - h.pr) * a; else h.pr = h.ph
      const im = h.op.toFixed(3) + '|' + (h.pr ? (h.pr * (.75 + .25 * Math.sin(this.t * 4.2))).toFixed(3) : 0); if (im === h.im) continue; h.im = im; const dolu = h.op > .985; h.p.grup.visible = h.op > .012
      for (const [m, b] of h.m) { const t = b.t || !dolu; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true } m.depthWrite = dolu ? b.d : false; m.opacity = b.o * h.op; if (b.e) { if (h.pr) { m.emissive.set('#ffb45e'); m.emissiveIntensity = h.pr * (.75 + .25 * Math.sin(this.t * 4.2)) * .55 } else { m.emissive.copy(b.e); m.emissiveIntensity = b.ei } } }
      const gl = h.op > .5; if (gl !== h.gl) { h.gl = gl; h.p.grup.traverse(q => { if (q.isMesh) q.castShadow = gl && q.userData.golge }) }
    }
  }
  /** Parça noktasının ekran karşılığı (piksel) */
  ekran(o, id, hedef = v2) { const p = o.c.parcalar.get(id), k = o.c.kutu(id); if (p.uc) p.grup.localToWorld(hedef.copy(p.uc)); else { hedef.copy(k.uc).add(p.grup.position); o.c.kok.localToWorld(hedef) } hedef.project(this.k); return [(hedef.x * .5 + .5) * this.w, (-hedef.y * .5 + .5) * this.h, hedef.z] }
  /** Fare altındaki parça. hayalet parçalar atlanır */
  sec(o, x, y) {
    this.ray.setFromCamera({ x: x / this.w * 2 - 1, y: -(y / this.h) * 2 + 1 }, this.k); const l = []; for (const h of o.hal.values()) if (h.p.grup.visible && h.h > .5) l.push(h.p.grup); const k = this.ray.intersectObjects(l, true); if (!k.length) return null; let i = k[0]
    // ince teller zor tıklanır: çok yakındaki teli öne al
    const tl = o.hal.get('teller'); if (tl && tl.h > .5 && i.object.userData.parca !== 'teller' && o.c.telUc) { const e = this.telYakin(o, x, y); if (e) i = { ...i, ...e } } return i
  }
  telYakin(o, x, y, esik = 9) { let m = esik, r = null; o.c.telUc.forEach(([a, b], i) => { const p = o.c.parcalar.get('teller').grup.position, A = this._px(o, a, p), B = this._px(o, b, p), dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / l)), d = Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy); if (d < m) { m = d; r = { object: o.c.teller[i], tel: i } } }); return r }
  _px(o, p, ek) { v.set(p[0] + ek.x, p[1] + ek.y, p[2] + ek.z); o.c.kok.localToWorld(v).project(this.k); return [(v.x * .5 + .5) * this.w, (-v.y * .5 + .5) * this.h] }
  /** Borunun içinden akan ışık */
  yol(o, basili) {
    if (o.yolMesh) { o.c.kok.remove(o.yolMesh); o.yolMesh.geometry.dispose() } if (!basili) { o.yolMesh = null; return }
    const p = o.c.havaYolu(basili), c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); const g = new THREE.TubeGeometry(c, Math.min(900, p.length * 3), 3.4, 8), u = o.yolU ||= { uT: { value: 0 }, uC: { value: 1 }, uR: { value: new THREE.Color('#fff3d6') } }; o.yolBoy = c.getLength()
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float uT,uC;uniform vec3 uR;void main(){if(q.x>uC)discard;float d=fract(q.x*9.-uT*1.3);float a=.62+.38*smoothstep(.55,1.,d);float uc=smoothstep(.03,0.,uC-q.x)*step(uC,.995);gl_FragColor=vec4(mix(uR*.96,vec3(1.),uc),a);}' })
    o.yolMesh = new THREE.Mesh(g, m); o.yolMesh.renderOrder = 20; o.c.kok.add(o.yolMesh)
  }
  isikRengi(renk) { if (this._ir === renk) return; this._ir = renk; this.s.environment = ortam(this.r, renk) }
  ciz(dt) {
    this.t += dt; let zm = 0; for (const o of this.oge.values()) { if (!o.hazir || !o.dis.visible) continue; o.c.guncelle(this.t, dt); this._halYurut(o, dt); if (o.yolU) o.yolU.uT.value = this.t
      const b = o.kutu, e = o.c.kok.position, s = o.dis.scale.x; let m = 1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).add(e).applyQuaternion(o.dis.quaternion); m = Math.min(m, v.z * s) } zm = Math.min(zm, m) }
    const h = Math.max(-26, zm - .22); this.golge.position.z += (h - this.golge.position.z) * (1 - Math.exp(-dt * 8)); this.r.render(this.s, this.k)
  }
  gizle() { for (const o of this.oge.values()) if (o.dis) o.dis.visible = false }
  /** Bir çalgının tek karelik fotoğrafı (sıralama sahnesi için). Kamera oranı geçici olarak değişir. */
  foto(o, P, w, h) {
    const vis = [...this.oge.values()].filter(q => q.dis).map(q => [q, q.dis.visible]); for (const [q] of vis) q.dis.visible = false
    const an = this.golge.visible, eP = o.P, a = this.asp, zy = o.yolMesh && o.yolMesh.visible; this.golge.visible = false; this.asp = this.k.aspect = w / h; this.k.updateProjectionMatrix(); this.r.setPixelRatio(1); this.r.setSize(w, h, false); if (zy) o.yolMesh.visible = false
    const es = [...o.hal.values()].map(q => [q, q.h, q.ph, q.op, q.pr]); for (const [q] of es) { q.h = q.op = 1; q.ph = q.pr = 0; q.im = null } this.poz(o, P); this._halYurut(o, .1); this.r.render(this.s, this.k)
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.r.domElement, 0, 0)
    for (const [q, x, y, z, t] of es) { q.h = x; q.ph = y; q.op = z; q.pr = t; q.im = null } this.golge.visible = an; if (zy) o.yolMesh.visible = true; this.asp = this.k.aspect = a; this.k.updateProjectionMatrix(); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); if (eP) this.poz(o, eP); for (const [q, x] of vis) q.dis.visible = x; return c
  }
}
export { CALGI }
