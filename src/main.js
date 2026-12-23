import { Motor } from './motor.js'
import { Kadife } from './kadife.js'
import { Ses } from './ses.js'
import { Serit } from './serit.js'
import { Akis } from './akis.js'
import { Atolye } from './atolye.js'
import { CALGI, SIRA } from './veri.js'
import { KADRO } from './kadro.js'

const $ = s => document.querySelector(s), kok = document.documentElement, bekle = $('#bekle'), mobil = matchMedia('(pointer:coarse)').matches || innerWidth < 820, az = matchMedia('(prefers-reduced-motion:reduce)').matches
const ses = new Ses(), kadife = new Kadife($('#kadife')); let motor
try { motor = new Motor($('#sahne'), { mobil }) } catch (e) { console.error(e); bekle.innerHTML = 'Bu tarayıcıda 3D açılamadı. Güncel bir tarayıcıyla dener misin?'; throw e }
let mod = 'akis', simdi = 'keman', geri = null, fare = [0, 0], yf = [0, 0], calanEl = null, kareler = 0

const serit = new Serit($('#tuslar'), $('#serit-ad'), m => notaCal(m))
const akis = new Akis($('#akis'), motor, { ac: id => { location.hash = id }, dinle: ezgi })
const atolye = new Atolye($('#atolye'), motor, { nota: notaCal, dinle: id => ezgi(id), durdur: () => ses.durdur(), kapat: () => { if (history.state === null && location.hash) history.back(); else location.hash = '' }, gec: id => { gecis = true; location.replace('#' + id) } })
let gecis = false

function notaCal(m, tel, sure = 1.3) { const o = motor.oge.get(simdi); if (ses.calan) ses.durdur(); ses.nota(simdi, m, { sure }).catch(e => console.warn(e)); serit.yak(m, sure * .5); if (o && o.hazir) o.c.cal({ midi: m, sure, tel }) }
function ezgi(id, el) {
  if (ses.calan === id) return ses.durdur(); ses.durdur(); simdi = id; const e = CALGI[id].ezgi, o = () => motor.oge.get(id); akis.caliyor = true; calanEl = el; const yz = el && el.querySelector('span'), eski = yz && yz.textContent; if (yz) yz.textContent = 'Durdur'; atolye.calDurum(true)
  const bit = () => { akis.caliyor = false; if (yz) yz.textContent = eski; atolye.calDurum(false) }
  ses.ezgi(id, e, (m, s) => { serit.yak(m, s); const q = o(); if (q && q.hazir) q.c.cal({ midi: m, sure: s }) }, bit).catch(x => { console.warn(x); bit() })
}
$('#sesac').onclick = e => { const b = e.currentTarget, a = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', a); b.setAttribute('aria-label', a ? 'Ses açık' : 'Ses kapalı'); ses.baslat(); ses.ac(a) }
$('#menu').innerHTML = SIRA.map(i => `<a href="#s-${i}" data-s="${i}">${CALGI[i].ad}</a>`).join('')
$('#menu').onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const s = $('#s-' + a.dataset.s); scrollTo({ top: s.offsetTop + innerHeight * .12, behavior: az ? 'auto' : 'smooth' }) }
$('#ad').onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: az ? 'auto' : 'smooth' }) }

// --- atölyeye giriş çıkış (adres: #keman gibi)
async function yon() {
  const id = decodeURIComponent(location.hash.slice(1)); if (CALGI[id]) {
    if (mod === 'atolye' && atolye.id === id) return; ses.durdur(); const o = motor.oge.get(id); if (!o || !o.hazir) { bekle.style.opacity = 1; bekle.lastChild.textContent = CALGI[id].ad + ' kuruluyor' } const g = await motor.getir(id); bekle.style.opacity = 0; if (decodeURIComponent(location.hash.slice(1)) !== id) return
    if (mod === 'atolye') atolye.kapat(); const P = !gecis && g.P && g.dis.visible ? g.P : null; gecis = false; mod = 'atolye'; simdi = id; document.body.classList.add('atolyede'); document.body.classList.remove('sonda', 'gecis'); atolye.ac(g, P); renkler(CALGI[id]); ses.ctx && ses.yukle(id).catch(() => { })
  } else if (mod === 'atolye') { ses.durdur(); geri = atolye.kapat(); mod = 'akis'; document.body.classList.remove('atolyede'); const s = akis.sah.find(q => q.id === geri.id), y = scrollY; if (s && (y < s.T - innerHeight * .4 || y > s.T + s.Hh - innerHeight * .6) && !(geri.id === 'keman' && y < s.T)) { scrollTo(0, s.T + innerHeight * .1); akis.y = scrollY } }
}
addEventListener('hashchange', yon)
let ur = ''; function ustRenk(c) { if (ur === c.renk) return; ur = c.renk; const s = $('#ust').style; s.setProperty('--renk', c.renk); s.setProperty('--ink', c.murekkep) }
let rk = ''; function renkler(c) { if (rk === c.renk) return; rk = c.renk; const s = kok.style; s.setProperty('--renk', c.renk); s.setProperty('--koyu', c.koyu); s.setProperty('--ink', c.murekkep); s.setProperty('--zit', c.murekkep === '#fdf0d8' ? c.koyu : '#fff3da'); $('meta[name=theme-color]').content = c.renk; if (c.aralik) serit.calgi(c); motor.isikRengi(c.renk) }

// --- final dizisi
let diziOk = 0
function diziKur() {
  if (diziOk || SIRA.some(i => !motor.oge.get(i)?.hazir)) return; diziOk = 1; const ir = motor._ir; motor.isikRengi('#8f8577'); const d = akis.dizi, L = SIRA.map(id => { const o = motor.oge.get(id), r = id === 'piyano' ? [10, -34, 0] : id === 'flut' ? [0, 24, -90] : id === 'trompet' ? [6, -16, 0] : [0, -16, 0], yk = { o: o.orta.toArray(), e: [0, 0], b: 1000, r, sok: 0 }; o.c.kapakAc && o.c.kapakAc(1); motor.hal(o); motor.poz(o, yk); o.dis.updateMatrixWorld(true); const q = o.dis.quaternion, b = o.kutu, v = o.orta.clone(); let x = 0, y = 0; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(o.orta).applyQuaternion(q); x = Math.max(x, Math.abs(v.x)); y = Math.max(y, Math.abs(v.y)) } o.dis.visible = false; return { id, w: x * 2 * 1.06, h: y * 2 * 1.05, yk } })
  const yan = Math.min(1, innerWidth / 1400); for (const e of L) { const k = Math.min(1.1, 1500 / e.h, 1500 / e.w) * (mobil ? .55 : .8), o = motor.oge.get(e.id); motor.hal(o, i => i.startsWith('yay') ? 0 : 1); const s = o.hal; const ys = [...o.hal].filter(([i]) => i.startsWith('yay')); ys.forEach(([, h]) => h.p.grup.visible = false); const c = kirp(motor.foto(o, { ...e.yk, b: e.h }, Math.max(24, Math.round(e.w * k)), Math.round(e.h * k)), e); const b = document.createElement('button'); b.dataset.ac = e.id; b.setAttribute('aria-label', CALGI[e.id].ad + ' anatomisini aç'); c.style.width = '56px'; b.append(c); b.insertAdjacentHTML('beforeend', `<span>${CALGI[e.id].ad}<small>${CALGI[e.id].boy}</small></span>`); b._mm = [e.w, e.h]; d.append(b) } motor.isikRengi(ir); diziOlc()
}
/** Saydam kenarları atar, e.w ve e.h'yi gerçek görünen milimetreye çevirir */
function kirp(c, e) { const x = c.getContext('2d'), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data; let a = w, b = 0, u = h, v = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { a = Math.min(a, i); b = Math.max(b, i); u = Math.min(u, j); v = Math.max(v, j) } const k = document.createElement('canvas'); k.width = b - a + 1; k.height = v - u + 1; k.getContext('2d').drawImage(c, -a, -u); e.w *= k.width / w; e.h *= k.height / h; return k }
function diziOlc() { const d = akis.dizi, B = [...d.children]; if (!B.length) return; const W = d.clientWidth, dar = innerWidth < 821 || innerWidth / innerHeight < 1, top = B.reduce((a, b) => a + b._mm[0], 0), s = dar ? Math.min(W * .94 / Math.max(...B.map(b => b._mm[0])), .16) : Math.min((W - 8 * 26) / top, (innerHeight * .5) / Math.max(...B.map(b => b._mm[1]))); for (const b of B) { b.firstChild.style.width = b._mm[0] * s + 'px'; b.style.minWidth = dar ? '64px' : '56px' } akis.boyut() }

function boyut() { const w = innerWidth, h = innerHeight; if (motor.w === w && mobil && Math.abs(motor.h - h) < 130) return; motor.boyut(w, h); kadife.boyut(w, h); serit.boyut(); akis.boyut(); diziOlc() }
addEventListener('resize', boyut); document.fonts.ready.then(() => { akis.boyut() }); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') fare = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1] }, { passive: true })
boyut(); renkler(CALGI.keman)

let son = performance.now(), ort = 16, ayar = 0
function kare(n) {
  requestAnimationFrame(kare); if (document.hidden) { son = n; return } const dt = Math.min(.05, (n - son) / 1000); son = n; if (az) fare = [0, 0]; yf = yf.map((v, i) => v + (fare[i] - v) * (1 - Math.exp(-dt * 4))); ses.yurut()
  if (geri) { geri.t -= dt * 1.5; if (geri.t <= 0) geri = null } let ciz = true
  if (mod === 'atolye') { atolye.yurut(dt); const c = CALGI[atolye.id]; kadife.ciz(c, c, 0, motor.oge.get(atolye.id).P.r[1] / 900, [.5, .55]) }
  else { const d = akis.yurut(dt, az ? 0 : motor.t, yf, geri); kadife.ciz(d.a, d.b, d.dikis, d.kay, [.62, .56]); renkler(d.alt); ustRenk(d.ust); document.body.classList.toggle('gecis', d.gecis); if (!ses.calan) simdi = d.son ? 'piyano' : d.id; document.body.classList.toggle('sonda', d.son); const hz = d.son || motor.oge.get(d.id)?.hazir; if (hz !== hzr) { hzr = hz; bekle.style.opacity = hz ? 0 : 1; if (!hz) bekle.lastChild.textContent = CALGI[d.id].ad + ' kuruluyor' } for (const a of $('#menu').children) a.toggleAttribute('aria-current', !d.son && a.dataset.s === d.sahne.id); ciz = !d.bos }
  if (ciz) motor.ciz(dt); else if (motor._temiz !== kareler - 1) { motor.r.clear() } if (!ciz) motor._temiz = kareler; serit.ciz(dt); kareler++
  // yavaş cihazda çözünürlüğü düşür
  ort += (dt * 1000 - ort) * .04; if (kareler - ayar > 120 && ort > 30 && motor.dpr > 1 && hepsiHazir) { motor.dpr = Math.max(1, motor.dpr - .35); motor.boyut(innerWidth, innerHeight); ayar = kareler }
}
let hepsiHazir = false, hzr = true
addEventListener('pointerdown', () => ses.baslat(), { once: true })
// sahnede çalgının kendisine tıklamak da anatomisini açar
const altta = e => { for (const o of motor.oge.values()) if (o.hazir && o.dis.visible && CALGI[o.id === 'mekanizma' ? 'piyano' : o.id] && motor.sec(o, e.clientX, e.clientY)) return o.id === 'mekanizma' ? 'piyano' : o.id }
let hv = 0; $('#akis').addEventListener('click', e => { if (mod !== 'akis' || e.target.closest('button,a')) return; const id = altta(e); if (id) location.hash = id })
$('#akis').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.timeStamp - hv < 120) return; hv = e.timeStamp; $('#akis').style.cursor = !e.target.closest('button,a') && altta(e) ? 'pointer' : '' })
motor.getir('keman').then(() => { bekle.style.opacity = 0; requestAnimationFrame(kare); yon(); (async () => { const kalan = ['viyola', 'cello', 'kontrbas', 'gitar', 'piyano', 'mekanizma', 'flut', 'trompet'].map(id => motor.getir(id).catch(e => console.warn('atlandi', id, e))); for (const s of kalan) await s; hepsiHazir = true; diziKur() })() })
window.CD = { motor, akis, atolye, ses, serit, KADRO, get mod() { return mod }, get hazir() { return hepsiHazir } }
