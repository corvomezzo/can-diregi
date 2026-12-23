// Hangi çalgı hangi dosyadan kurulur
const D = import.meta.glob(['./calgi/yayli.js', './calgi/gitar.js', './calgi/piyano.js', './calgi/ufleme.js'])
const al = (dosya, sinif, ad) => async () => { const y = D[`./calgi/${dosya}.js`]; if (!y) throw Error('model dosyasi yok: ' + dosya); const m = await y(); return () => new m[sinif](ad) }
export const KADRO = {
  keman: al('yayli', 'Yayli', 'keman'), viyola: al('yayli', 'Yayli', 'viyola'), cello: al('yayli', 'Yayli', 'cello'), kontrbas: al('yayli', 'Yayli', 'kontrbas'),
  gitar: al('gitar', 'Gitar', 'gitar'), piyano: al('piyano', 'Piyano', 'piyano'), mekanizma: al('piyano', 'Mekanizma', 'mekanizma'),
  flut: al('ufleme', 'Flut', 'flut'), trompet: al('ufleme', 'Trompet', 'trompet'),
}
