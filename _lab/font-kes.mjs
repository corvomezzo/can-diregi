// Roboto Serif'i sitede geçen harflere indirger
import subset from 'subset-font'; import fs from 'fs'
const d = 'node_modules/@fontsource-variable/roboto-serif/files/roboto-serif-', A = ' !"%&\'()*+,-./0123456789:;=?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz·×°½ÇÖÜâçéèöü–‘’“”…→←↑↓₺', B = 'ğĞışŞİ'
const r = async (a, h, o) => { const b = await subset(fs.readFileSync(d + a), h, { targetFormat: 'woff2', variationAxes: { GRAD: undefined } }); fs.writeFileSync('public/font/' + o, b); console.log(o, b.length) }
fs.mkdirSync('public/font', { recursive: true })
await r('latin-standard-normal.woff2', A, 'rs-latin.woff2'); await r('latin-ext-standard-normal.woff2', B, 'rs-ek.woff2')
