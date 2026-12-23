// Alttaki 88 tuşluk şerit: çalgının ses aralığını gösterir, dokununca çalgıyı çalar.
import { notaAdi } from './veri.js'
const SIYAH = new Set([1, 3, 6, 8, 10])
export class Serit {
  constructor(cv, ad, cal) {
    this.cv = cv; this.ad = ad; this.x = cv.getContext('2d'); this.isik = new Map(); this.a = 55; this.b = 100; this.ha = 55; this.hb = 100; this.ink = '#fdf0d8'; this.koyu = '#0f2766'; this.renk = '#1b3f9c'; let son = null
    const nota = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = r.width / 52; if (y < r.height * .6) for (let m = 21; m <= 108; m++) if (SIYAH.has(m % 12) && Math.abs(x - this.yer(m) * w) < w * .36) return m; for (let m = 21; m <= 108; m++) if (!SIYAH.has(m % 12) && x >= this.yer(m) * w && x < (this.yer(m) + 1) * w) return m; return 108 }
    const bas = e => { const m = nota(e); if (m !== son) { son = m; cal(m) } }
    cv.addEventListener('pointerdown', e => { son = null; cv.setPointerCapture(e.pointerId); bas(e); e.preventDefault() }); cv.addEventListener('pointermove', e => { if (e.buttons) bas(e) }); cv.addEventListener('pointerup', () => { son = null })
  }
  yer(m) { let n = 0; for (let i = 21; i < m; i++) if (!SIYAH.has(i % 12)) n++; return n } // beyaz tuş cinsinden sol kenar (siyahta orta)
  boyut() { const d = Math.min(2, devicePixelRatio || 1), r = this.cv.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.x.setTransform(d, 0, 0, d, 0, 0); this.kir = 1 }
  calgi(c) { if (this.c === c) return; this.c = c; [this.ha, this.hb] = c.aralik; this.ink = c.murekkep; this.koyu = c.koyu; this.renk = c.renk; this.ad.innerHTML = `<span>${c.ad} ${notaAdi(c.aralik[0])} ile ${notaAdi(c.aralik[1])} arasında ses verir. </span>Şeride dokun, çal.`; this.kir = 1 }
  yak(m, sure) { this.isik.set(m, Math.max(.18, sure)); this.kir = 1 }
  ciz(dt) {
    const k = 1 - Math.exp(-dt * 6); if (Math.abs(this.a - this.ha) + Math.abs(this.b - this.hb) > .02) { this.a += (this.ha - this.a) * k; this.b += (this.hb - this.b) * k; this.kir = 1 }
    for (const [m, s] of this.isik) { this.kir = 1; s - dt <= 0 ? this.isik.delete(m) : this.isik.set(m, s - dt) } if (!this.kir) return; this.kir = 0
    const { x, w, h } = this, bw = w / 52; x.clearRect(0, 0, w, h); let i = 0; const say = m => Math.min(1, Math.max(0, m - this.a + 1)) * Math.min(1, Math.max(0, this.b - m + 1))
    for (let m = 21; m <= 108; m++) if (!SIYAH.has(m % 12)) { const a = say(m); x.globalAlpha = .2 + .8 * a; x.fillStyle = this.isik.has(m) ? '#ff9d2e' : this.ink === '#fdf0d8' ? this.ink : '#fff3da'; if (this.isik.has(m)) x.globalAlpha = 1; x.fillRect(i * bw + .5, 0, Math.max(1, bw - 1), h - 5); i++ }
    x.globalAlpha = 1; for (let m = 21; m <= 108; m++) if (SIYAH.has(m % 12)) { const c = this.yer(m) * bw; x.fillStyle = this.isik.has(m) ? '#ff9d2e' : this.koyu; x.fillRect(c - bw * .31, 0, bw * .62, (h - 5) * .6) }
  }
}
