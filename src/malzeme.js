// Malzemeler: ahşap türleri nesne uzayında hesaplanır (doku dosyası yok), damarlar modelle birlikte döner.
import * as THREE from 'three'

const GURULTU = /* glsl */`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n31(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){return n31(p)*.55+n31(p*2.03+7.)*.28+n31(p*4.1+13.)*.17;}
`
// her tür: vec3 ahsap(vec3 p, vec3 v) ; p = damar uzayı (y boy yönü, x enine), v = bakış yönü (aynı uzay)
const TUR = {
  ladin: /* glsl */`
vec3 ahsap(vec3 p,vec3 v,out float puruz){
 float ax=abs(p.x)+uKay; float w=(n31(vec3(ax*.012,p.y*.0035,p.z*.02))-.5)*16.+(n31(vec3(ax*.05,p.y*.012,1.))-.5)*2.;
 float c=(ax+w)/uAra*(1.+.25*sin(ax*.021+1.)); float r=fract(c); r=smoothstep(.15,.86,r)*(1.-smoothstep(.9,1.,r));
 float fw=clamp(fwidth(c)*1.8-.25,0.,1.); r=mix(r,.36,fw);
 float lif=n31(vec3(p.x*5.,p.y*.18,p.z*5.)); float ipek=smoothstep(.62,.9,n31(vec3(ax*.55,p.y*1.6,4.)))*(1.-fw)*max(0.,.4+v.y*.8);
 vec3 k=mix(uA,uB,r*.62+.10*n31(vec3(ax*.03,p.y*.01,2.))); k*=.93+.12*lif; k+=ipek*.05; puruz=.06*r; return k;}`,
  akcaagac: /* glsl */`
vec3 ahsap(vec3 p,vec3 v,out float puruz){
 p*=9./uAra; float uA9=9.; float s=p.x<0.?-1.:1.; float ax=abs(p.x)+uKay; float y=p.y+ax*uEgim+(n31(vec3(ax*.028,p.y*.018,3.))-.5)*uA9*2.4;
 float f=y/uA9+.55*n31(vec3(ax*.05,p.y*.035,9.)); float g=smoothstep(.12,.62,n31(vec3(ax*.02,p.y*.013,21.)));
 float faz=6.2832*f+3.4*(v.y+s*v.x*.4); float al=.5+.5*sin(faz); al=mix(al,al*al*(3.-2.*al),.6);
 float lif=n31(vec3(p.x*3.2,p.y*.10,p.z*3.2)); float yil=n31(vec3((ax+4.*n31(vec3(ax*.03,p.y*.006,5.)))*.35,p.y*.006,p.z*.1));
 float gz=smoothstep(.72,.95,n31(vec3(p.x*2.6,p.y*.35,p.z*2.6))); gz*=1.-smoothstep(.25,1.1,(fwidth(p.x)+fwidth(p.z))*2.6);
 vec3 k=mix(uB,uA,.30+uGuc*(al-.5)*g+.32*yil+.14*lif); k*=1.-gz*.10; puruz=(1.-al)*.05; return k;}`,
  abanoz: /* glsl */`
vec3 ahsap(vec3 p,vec3 v,out float puruz){
 float l=n31(vec3(p.x*1.6,p.y*.03,p.z*1.6)),d=n31(vec3(p.x*7.,p.y*.25,p.z*7.));
 float s=smoothstep(.55,.9,n31(vec3(p.x*.45+n31(vec3(p.y*.02)),p.y*.008,p.z*.45)));
 puruz=.12*d; return mix(uA,uB,.35*l+.45*s)*(.8+.35*d);}`,
  gulagaci: /* glsl */`
vec3 ahsap(vec3 p,vec3 v,out float puruz){
 float ax=abs(p.x)+uKay; float w=fbm3(vec3(ax*.03,p.y*.0045,p.z*.03))*26.; float c=(ax*.8+w)/uAra;
 float r=.5+.5*sin(c*6.2832); r=smoothstep(.25,.95,r); float ince=smoothstep(.6,.85,n31(vec3((ax+w)*.9,p.y*.01,p.z*.4)));
 float gz=smoothstep(.70,.86,n31(vec3(p.x*4.,p.y*.22,p.z*4.))); gz*=1.-smoothstep(.25,1.1,(fwidth(p.x)+fwidth(p.z))*4.);
 vec3 k=mix(uA,uB,clamp(r*.75+ince*.4,0.,1.)); k*=.88+.2*n31(vec3(p.x*.8,p.y*.05,p.z)); puruz=gz*.2; return k*(1.-gz*.35);}`,
}
const YON = { y: [1, 0, 0, 0, 1, 0, 0, 0, 1], x: [0, 1, 0, 1, 0, 0, 0, 0, 1], z: [1, 0, 0, 0, 0, 1, 0, 1, 0] }

/**
 * Ahşap. tur: ladin | akcaagac | abanoz | gulagaci
 * a: açık renk, b: koyu damar rengi, ara: damar/alev aralığı (mm), yon: boy yönü ('x'|'y'|'z'), uv: damar uv'den okunsun (kavisli yanlık)
 * vernik: [kenar rengi, kenar genişliği mm, güç] ; filato: kenardan uzaklık (mm) ; cila: clearcoat 0..1
 */
export function ahsap(tur, { a, b, ara = 1.2, yon = 'y', uv = false, vernik = null, filato = 0, filatoEn = 1.3, cila = .9, puruz = .42, egim = .22, guc = .9, kay = 0, parlak = .12, yipranma = 0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: puruz, metalness: 0, clearcoat: cila, clearcoatRoughness: parlak, side: THREE.FrontSide })
  const u = {
    uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uAra: { value: ara }, uKay: { value: kay }, uEgim: { value: egim }, uGuc: { value: guc },
    uYon: { value: new THREE.Matrix3().set(...YON[yon]) }, uVk: { value: new THREE.Color(vernik ? vernik[0] : '#fff') }, uV: { value: new THREE.Vector2(vernik ? vernik[1] : 1, vernik ? vernik[2] : 0) }, uF: { value: new THREE.Vector2(filato, filatoEn) }, uYip: { value: yipranma },
  }
  m.userData.u = u; m.userData.tur = tur
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aKenar; varying vec3 vNp; varying vec3 vBk; varying float vKn; varying vec2 vUu;`).replace('#include <project_vertex>', `#include <project_vertex>
 vNp=position; vKn=aKenar; vUu=uv;
 #ifdef USE_INSTANCING
 vNp+=vec3(instanceMatrix[3].x*3.1,instanceMatrix[3].y*1.7,instanceMatrix[3].z*2.3);
 #endif
 vec3 wP=(modelMatrix*vec4(transformed,1.)).xyz; vBk=normalize(transpose(mat3(modelMatrix))*(cameraPosition-wP));`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vNp; varying vec3 vBk; varying float vKn; varying vec2 vUu;
uniform vec3 uA,uB,uVk; uniform float uAra,uKay,uEgim,uGuc; uniform mat3 uYon; uniform vec2 uV,uF; uniform float uYip;
${GURULTU}${TUR[tur]}
float gPur;`).replace('#include <color_fragment>', `#include <color_fragment>
 vec3 np=uYon*vNp; ${uv ? 'np=vec3(vUu.x,vUu.y,0.);' : ''}
 vec3 ah=ahsap(np,uYon*vBk,gPur);
 if(uV.y>0.){ float kk=1.-smoothstep(0.,uV.x,vKn+(n31(vNp*.03)-.5)*uV.x*.5); ah=mix(ah,ah*uVk,kk*uV.y); }
 if(uYip>0.){ float y1=fbm3(vNp*.018*uYip+3.), y2=n31(vNp*.07*uYip+9.); ah*=mix(vec3(.74,.60,.50),vec3(1.10,1.08,1.04),smoothstep(.25,.75,y1*.75+y2*.25)); }
 if(uF.x>0.){ float d=vKn-uF.x, w=uF.y, aa=max(fwidth(d),.05); float dis=1.-smoothstep(w*.5-aa,w*.5+aa,abs(d)), ic=1.-smoothstep(w*.17-aa,w*.17+aa,abs(d)); vec3 fr=mix(vec3(.018,.012,.01),vec3(.62,.45,.25),ic); ah=mix(ah,fr,dis*.92); }
 diffuseColor.rgb*=ah;`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+gPur,.03,1.);`)
  }
  m.customProgramCacheKey = () => 'ahsap-' + tur + (uv ? '-uv' : '')
  m.clone = () => { const c = ahsap(tur, { a, b, ara, yon, uv, vernik, filato, filatoEn, cila, puruz, egim, guc, kay, parlak, yipranma }); return c }
  return m
}

const fiz = o => new THREE.MeshPhysicalMaterial(o)
/** Hazır malzemeler. Hepsi fonksiyon: her çağrı yeni malzeme verir. */
export const M = {
  ladin: (o = {}) => ahsap('ladin', { a: '#e9bf7c', b: '#a86a2c', ara: 1.15, ...o }),
  akcaagac: (o = {}) => ahsap('akcaagac', { a: '#e0a25a', b: '#8e4d1c', ara: 9, ...o }),
  abanoz: (o = {}) => ahsap('abanoz', { a: '#0d0a09', b: '#2a1c14', cila: .25, puruz: .38, parlak: .35, ...o }),
  gulagaci: (o = {}) => ahsap('gulagaci', { a: '#6b3420', b: '#1f0d09', ara: 9, ...o }),
  maun: (o = {}) => ahsap('gulagaci', { a: '#9a5a34', b: '#6a3519', ara: 14, ...o }),
  hamLadin: (o = {}) => ahsap('ladin', { a: '#ecd3a4', b: '#c39a5e', ara: 1.3, cila: 0, puruz: .8, ...o }),
  hamAkcaagac: (o = {}) => ahsap('akcaagac', { a: '#e8cfa4', b: '#c29a66', ara: 9, cila: 0, puruz: .78, guc: .5, ...o }),
  pirinc: (o = {}) => fiz({ color: '#e8b04a', metalness: 1, roughness: .16, clearcoat: .7, clearcoatRoughness: .06, ...o }),
  altinPlaka: (o = {}) => fiz({ color: '#c8963e', metalness: .85, roughness: .38, ...o }),
  gumus: (o = {}) => fiz({ color: '#eceae6', metalness: 1, roughness: .13, ...o }),
  nikel: (o = {}) => fiz({ color: '#cfcac0', metalness: 1, roughness: .22, ...o }),
  celik: (o = {}) => fiz({ color: '#b9bcc0', metalness: 1, roughness: .28, ...o }),
  bakir: (o = {}) => fiz({ color: '#c77245', metalness: 1, roughness: .32, ...o }),
  lake: (o = {}) => fiz({ color: '#070708', metalness: 0, roughness: .22, clearcoat: 1, clearcoatRoughness: .025, ...o }),
  kemik: (o = {}) => fiz({ color: '#efe6cf', roughness: .38, clearcoat: .3, clearcoatRoughness: .3, ...o }),
  fildisi: (o = {}) => fiz({ color: '#f4efe2', roughness: .22, clearcoat: .8, clearcoatRoughness: .1, ...o }),
  kece: (renk = '#b3202b', o = {}) => fiz({ color: renk, roughness: 1, sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(renk).lerp(new THREE.Color('#fff'), .35), ...o }),
  naylon: (o = {}) => fiz({ color: '#f5f0e2', roughness: .18, transmission: 0, transparent: true, opacity: .82, clearcoat: 1, ...o }),
  sarimTel: (o = {}) => fiz({ color: '#c9c3b4', metalness: 1, roughness: .36, ...o }),
  kil: (o = {}) => fiz({ color: '#f1e8d2', roughness: .55, sheen: .6, sheenColor: new THREE.Color('#fff'), side: THREE.DoubleSide, ...o }),
  sedef: (o = {}) => fiz({ color: '#dfe6e2', roughness: .18, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, clearcoat: 1, ...o }),
  kaucuk: (o = {}) => fiz({ color: '#121212', roughness: .7, ...o }),
  deri: (renk = '#3a1d10', o = {}) => fiz({ color: renk, roughness: .72, ...o }),
}
