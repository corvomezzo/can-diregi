// Zemin: çalgı kutusunun kadife astarı. İki renk ve aralarındaki dikiş, kaydırmayla birlikte yürür.
const VS = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`
const FS = `precision highp float;varying vec2 v;uniform vec2 uR;uniform vec3 A,Ak,B,Bk;uniform float uDk,uKy,uT,uIs;uniform vec2 uI;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+9.)*.15+n(p*8.7)*.08;}
float kat(vec2 p){vec2 q=p+vec2(fb(p*.7+2.),fb(p*.7+9.))*1.5;return fb(vec2(q.x*.75+q.y*.55,q.y*.42-q.x*.25)*1.5);}
void main(){vec2 p=vec2(v.x*uR.x/uR.y,v.y);float sy=1.-uDk;sy+=(.012*sin(p.x*4.+uKy*6.)+.006*sin(p.x*11.+2.))*min(1.,22.*uDk*(1.-uDk));
 float b=step(v.y,sy);vec2 q=p*1.25+vec2(0.,-uKy)+b*7.;float e=.012;float k0=kat(q),kx=kat(q+vec2(e,0.)),ky=kat(q+vec2(0.,e));vec2 g=vec2(kx-k0,ky-k0)/e;
 float s=.60+dot(g,vec2(-.34,.44));float parl=pow(clamp(length(g)*.62,0.,1.),2.);
 float isk=exp(-dot((v-uI)*vec2(uR.x/uR.y,1.),(v-uI)*vec2(uR.x/uR.y,1.))*1.9);s+=isk*.42-.10;
 float hv=h(gl_FragCoord.xy)*.5+h(floor(gl_FragCoord.xy*.5))*.5;s+=(hv-.5)*.085;
 vec3 c1=mix(A,B,b),c2=mix(Ak,Bk,b);vec3 c=mix(c2,c1,clamp(s,0.,1.15));c+=c1*parl*.16+vec3(.03)*parl;
 float d=v.y-sy;if(uDk>0.001&&uDk<.999){c*=1.-.55*exp(-max(d,0.)*26.)*(1.-b);c+=c1*.35*b*exp(min(d,0.)*160.);}
 gl_FragColor=vec4(c,1.);}`
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
export class Kadife {
  constructor(cv) {
    this.cv = cv; const g = this.g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return
    const s = (t, k) => { const o = g.createShader(t); g.shaderSource(o, k); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o }, p = this.p = g.createProgram(); g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0); this.u = n => g.getUniformLocation(p, n); this.k = {}; for (const n of ['uR', 'A', 'Ak', 'B', 'Bk', 'uDk', 'uKy', 'uI']) this.k[n] = this.u(n)
  }
  boyut(w, h) { const o = Math.min(1, 1500 / Math.max(w, h)); this.cv.width = w * o; this.cv.height = h * o; this.son = '' }
  /** a, b: {renk, koyu}; dikis: 0 (yalnız a) .. 1 (yalnız b, alttan gelir) ; kay: kaydırma payı ; isik: [x,y] */
  ciz(a, b, dikis, kay, isik = [.5, .55]) {
    const g = this.g; if (!g) { this.cv.style.background = dikis > .5 ? b.renk : a.renk; return } const im = [a.renk, b.renk, dikis.toFixed(4), kay.toFixed(4), isik.map(v => v.toFixed(3))].join(); if (im === this.son) return; this.son = im
    g.viewport(0, 0, this.cv.width, this.cv.height); g.uniform2f(this.k.uR, this.cv.width, this.cv.height); g.uniform3fv(this.k.A, hex(a.renk)); g.uniform3fv(this.k.Ak, hex(a.koyu)); g.uniform3fv(this.k.B, hex(b.renk)); g.uniform3fv(this.k.Bk, hex(b.koyu)); g.uniform1f(this.k.uDk, 1 - dikis); g.uniform1f(this.k.uKy, kay); g.uniform2fv(this.k.uI, isik); g.drawArrays(g.TRIANGLES, 0, 3)
  }
}
