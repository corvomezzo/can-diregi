// Stüdyo ışığı: yumuşak kutulardan üretilen yansıma ortamı + ana ışık. Kumaş rengi alttan yansır.
import * as THREE from 'three'
const onb = new Map()
export function ortam(renderer, renk) {
  const k = '' + renk; if (onb.has(k)) return onb.get(k)
  const s = new THREE.Scene(), c = new THREE.Color(renk), kutu = (w, h, x, y, z, i, r = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  const g = new THREE.SphereGeometry(20, 32, 16), a = new Float32Array(g.attributes.position.count * 3), P = g.attributes.position
  for (let i = 0; i < P.count; i++) { const t = P.getY(i) / 20, q = c.clone().multiplyScalar(t < 0 ? .75 + .35 * t : .55 + .2 * t); q.lerp(new THREE.Color('#fff').multiplyScalar(.32), .35); q.toArray(a, i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  kutu(9, 5, -7, 9, 7, 7.5, '#fff4e2'); kutu(3, 11, 11, 2, 4, 5.5, '#eaf2ff'); kutu(2, 12, -12, 1, -3, 4.5, '#fff'); kutu(10, 2, 2, 10, -7, 6, '#fff'); kutu(4, 4, 4, -9, 6, 1.2, '#fff'); kutu(1.2, 9, 5, 3, 12, 3.2, '#fff')
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .025).texture; p.dispose(); onb.set(k, t); return t
}
