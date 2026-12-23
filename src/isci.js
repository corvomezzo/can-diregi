// Geometri işçisi: çalgıyı kurar, üretilen geometrileri ana iş parçacığına yollar.
const tuval = () => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(2, 2) : { getContext: () => new Proxy({}, { get: () => () => ({ width: 1, addColorStop() { } }), set: () => true }) }
globalThis.document ||= { createElement: tuval, createElementNS: (_, t) => tuval() }
globalThis.window ||= globalThis
onmessage = async ({ data: { no, id } }) => {
  try {
    const [{ KADRO }, { kaydet }] = await Promise.all([import('./kadro.js'), import('./kit.js')])
    const kur = await KADRO[id](), k = kaydet(kur), t = []
    for (const g of k) for (const v of Object.values(g)) if (v.buffer) t.push(v.buffer)
    postMessage({ no, k }, t)
  } catch (e) { postMessage({ no, hata: String(e && e.stack || e) }) }
}
