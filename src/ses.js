// Gerçek kayıtlardan çalan küçük ses motoru (örnekler: VSCO 2 CE ve FreePats, ikisi de CC0)
import harita from './ses-haritasi.json'
const VURMA = new Set(['gitar', 'piyano'])
export class Ses {
  constructor() { this.tampon = new Map(); this.canli = new Set(); this.acik = true; this.dinleyen = new Set(); this.olay = [] }
  baslat() {
    if (!this.ctx) {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
      this.cikis = c.createGain(); this.cikis.gain.value = .95; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; this.cikis.connect(k).connect(c.destination)
      const ir = c.createBuffer(2, c.sampleRate * 1.9, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) - y) * (.65 * Math.exp(-t * 1.6) + .06); d[i] = y * Math.exp(-t * 3.4) * (t < .012 ? t / .012 : 1) } }
      const v = c.createConvolver(); v.buffer = ir; const w = c.createGain(); w.gain.value = .32; this.oda = c.createGain(); this.oda.connect(v).connect(w).connect(this.cikis); this.oda.connect(this.cikis)
    }
    if (this.ctx.state !== 'running') this.ctx.resume(); return this.ctx
  }
  ac(b) { this.acik = b; if (this.cikis) this.cikis.gain.setTargetAtTime(b ? .95 : 0, this.ctx.currentTime, .04) }
  yukle(id) {
    const c = this.baslat(); return Promise.all(harita[id].map(([m, sapma]) => {
      const a = id + m; if (!this.tampon.has(a)) this.tampon.set(a, fetch(`./ses/${id}-${m}.mp3`).then(r => { if (!r.ok) throw Error('ses yok ' + a); return r.arrayBuffer() }).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(b => { const o = { b, m: m + sapma / 100 }; this.tampon.set(a, o); return o }).catch(e => { this.tampon.delete(a); throw e })); return this.tampon.get(a)
    }))
  }
  /** Tek nota. ne: başlama zamanı (ctx saati) */
  async nota(id, midi, { sure = 1.4, guc = 1, ne = 0 } = {}) { const o = await this.yukle(id); return this._cal(id, o, midi, sure, guc, Math.max(ne, this.ctx.currentTime + .005)) }
  _cal(id, liste, midi, sure, guc, ne) {
    let s = liste[0]; for (const o of liste) if (Math.abs(o.m - midi) < Math.abs(s.m - midi)) s = o
    const c = this.ctx, k = c.createBufferSource(), g = c.createGain(), vur = VURMA.has(id), bir = vur ? .3 : .11; k.buffer = s.b; k.playbackRate.value = 2 ** ((midi - s.m) / 12)
    const son = Math.min(ne + sure, ne + s.b.duration / k.playbackRate.value - bir - .02); g.gain.setValueAtTime(0, ne); g.gain.linearRampToValueAtTime(guc, ne + (vur ? .004 : .035)); g.gain.setValueAtTime(guc, Math.max(ne + .05, son)); g.gain.exponentialRampToValueAtTime(.001, Math.max(ne + .06, son) + bir)
    k.connect(g).connect(this.oda); k.start(ne, 0); k.stop(son + bir + .05); const h = { k, g }; this.canli.add(h); k.onended = () => this.canli.delete(h); return h
  }
  /** Ezgiyi baştan sona çalar. gorsel(midi, sure): her nota duyulduğu anda çağrılır */
  async ezgi(id, e, gorsel, bitti) {
    this.durdur(); const no = this._no = (this._no || 0) + 1; this.gorsel = gorsel; this.bitti = bitti; this.calan = id; this.bit = Infinity; this.baslat(); const l = await this.yukle(id); if (no !== this._no) return; const b = 60 / e.hiz; let t = this.ctx.currentTime + .75, i = 0; this.olay = []
    for (const [m, s] of e.notalar) { for (const x of [].concat(m)) { const v = Array.isArray(m) && x !== Math.max(...m) ? .55 : .92; this._cal(id, l, x, s * b * (e.uzat || 1) * (VURMA.has(id) ? 1.25 : 1.0), v * (i % 4 ? .92 : 1), t); this.olay.push({ t, m: x, s: s * b * .96 }) } t += s * b; i++ }
    this.bit = t
  }
  durdur() { this._no = (this._no || 0) + 1; for (const h of this.canli) { try { h.g.gain.cancelScheduledValues(0); h.g.gain.setTargetAtTime(0, this.ctx.currentTime, .03); h.k.stop(this.ctx.currentTime + .15) } catch { } } this.canli.clear(); this.olay = []; const b = this.bitti; this.bitti = this.gorsel = null; this.calan = null; b && b() }
  yurut() { if (!this.calan) return; const t = this.ctx.currentTime + .02; while (this.olay.length && this.olay[0].t <= t) { const o = this.olay.shift(); this.gorsel && this.gorsel(o.m, o.s) } if (t > this.bit + .5) { const b = this.bitti; this.calan = this.bitti = this.gorsel = null; b && b() } }
}
