# geometri denetimi: ters yuz, bozuk normal, ucgen sayisi, kurulum suresi, cal() davranisi
import glob,os,json
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
JS="""()=>{const out=[],yer=[];let top=0;for(const [id,p] of C.parcalar)p.grup.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index?g.index.array:[...Array(P.length/3).keys()];let v=0,ters=0,nan=0,dej=0;
for(let i=0;i<P.length;i++)if(!isFinite(P[i])||!isFinite(N[i]))nan++;
for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],wx=P[c]-P[a],wy=P[c+1]-P[a+1],wz=P[c+2]-P[a+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,l=Math.hypot(nx,ny,nz);if(l<1e-7){dej++;continue}
const d=(nx*(N[a]+N[b]+N[c])+ny*(N[a+1]+N[b+1]+N[c+1])+nz*(N[a+2]+N[b+2]+N[c+2]))/l;if(d<0){ters++;if(id==='teller')yer.push([P[a],P[a+1],P[a+2]].map(v=>+v.toFixed(1)).join())}v+=(P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]))/6}
const n=I.length/3*(o.isInstancedMesh?o.count:1);top+=n;out.push([id,o.material.type.slice(4,8)+(o.material.userData.tur||''),n,'hacim',Math.round(v),'ters',ters,'nan',nan,'dej',dej].join(' '))});
const r=[40,44,45,52,64,76,30].map(m=>[m,C.cal({midi:m,sure:.5})]);const g1=C.teller.map(t=>t.userData.telAn.kalan);for(let i=0;i<20;i++)C.guncelle(i/60,1/60);const g2=C.teller.map(t=>+t.userData.tel.uGen.value.toFixed(3));for(let i=0;i<300;i++)C.guncelle(i/60,1/60);const g3=C.teller.map(t=>t.userData.tel.uGen.value);
return {out,top,yer,cal:r,g1,g2,g3,uc:Object.fromEntries([...C.parcalar].map(([k,p])=>[k,p.uc.toArray().map(v=>+v.toFixed(1))])),telUc:C.telUc.map(a=>a.map(b=>b.map(v=>+v.toFixed(1)))),no:C.teller.map(t=>t.userData.telNo)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]); pg=b.new_page()
    pg.on("console",lambda m:print(m.text[:600]) if 'vite' not in m.text else None); pg.on("pageerror",lambda e:print("HATA",str(e)[:600]))
    pg.goto("http://localhost:5190/_lab/model.html?m=gitar&k=Gitar&c=gitar"); pg.wait_for_function("window.hazir",timeout=40000); r=pg.evaluate(JS)
    print("\n".join(r.pop('out'))); [print(k,json.dumps(v)) for k,v in r.items()]; b.close()
