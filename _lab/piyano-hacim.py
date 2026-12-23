# kopuk her kabuğun işaretli hacmi: eksi çıkan kabuk ters yüzlüdür. açık (kapanmayan) kabuklar ayrıca sayılır
import os,glob
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
JS="""()=>{const out=[];for(const [id,p] of C.parcalar)p.grup.traverse(m=>{if(!m.isMesh||m.geometry.type==='PlaneGeometry')return;const g=m.geometry,P=g.attributes.position.array,I=g.index?g.index.array:[...Array(P.length/3).keys()],K=new Map(),v=new Int32Array(P.length/3);let n=0;for(let i=0;i<v.length;i++){const k=Math.round(P[i*3]*100)+','+Math.round(P[i*3+1]*100)+','+Math.round(P[i*3+2]*100);let q=K.get(k);if(q===undefined)K.set(k,q=n++);v[i]=q}
const u=Int32Array.from({length:n},(_,i)=>i),f=a=>{while(u[a]!==a)a=u[a]=u[u[a]];return a};for(let i=0;i<I.length;i+=3){u[f(v[I[i]])]=f(v[I[i+1]]);u[f(v[I[i+1]])]=f(v[I[i+2]])}
const c=new Map(),kn=new Map();for(let i=0;i<I.length;i+=3){const r=f(v[I[i]]);let o=c.get(r);if(!o)c.set(r,o={h:0,n:0,b:[1e9,1e9,1e9,-1e9,-1e9,-1e9],ac:0});const a=I[i]*3,b=I[i+1]*3,d=I[i+2]*3,ox=P[v.indexOf?a:a];const X=[P[a]-P[I[0]*3],P[a+1]-P[I[0]*3+1],P[a+2]-P[I[0]*3+2]],Y=[P[b]-P[I[0]*3],P[b+1]-P[I[0]*3+1],P[b+2]-P[I[0]*3+2]],Z=[P[d]-P[I[0]*3],P[d+1]-P[I[0]*3+1],P[d+2]-P[I[0]*3+2]];o.h+=(X[0]*(Y[1]*Z[2]-Y[2]*Z[1])-X[1]*(Y[0]*Z[2]-Y[2]*Z[0])+X[2]*(Y[0]*Z[1]-Y[1]*Z[0]))/6;o.n++;for(const q of [a,b,d])for(let j=0;j<3;j++){o.b[j]=Math.min(o.b[j],P[q+j]);o.b[j+3]=Math.max(o.b[j+3],P[q+j])}
for(const [s,t] of [[I[i],I[i+1]],[I[i+1],I[i+2]],[I[i+2],I[i]]]){const x=v[s],y=v[t];if(x===y)continue;const k=Math.min(x,y)+'_'+Math.max(x,y);kn.set(k,(kn.get(k)||0)+(x<y?1:-1));}}
for(const [k,s] of kn)if(s)c.get(f(+k.split('_')[0])).ac++;
for(const o of c.values())if(o.h<-.5||(o.ac&&o.n>3))out.push(id+(m.isInstancedMesh?' [ornek]':'')+(o.h<-.5?' TERS':' acik')+' hacim='+o.h.toFixed(0)+' ucgen='+o.n+' acikKenar='+o.ac+' kutu='+o.b.map(x=>Math.round(x)).join(','))});return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
    for k in ('Piyano','Mekanizma'):
        pg=b.new_page(viewport={"width":300,"height":300}); pg.on("pageerror",lambda e:print("HATA",e)); pg.goto(f"http://localhost:5190/_lab/piyano-model.html?k={k}"); pg.wait_for_function("window.hazir",timeout=40000)
        r=pg.evaluate(JS); print(k,len(r)); [print('  ',x) for x in r if not x.startswith('teller acik') and not x.startswith('m-tel acik')][:90]; pg.close()
    b.close()
