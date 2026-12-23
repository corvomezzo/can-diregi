# parça başına üçgen ve çizim çağrısı; ters yüz (hacim) ve NaN denetimi: python _lab/piyano-say.py [Piyano|Mekanizma]
import sys,os,glob
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
JS="""()=>{const o={},k=[];let T=0,D=0;for(const [id,p] of C.parcalar){let t=0,d=0;p.grup.traverse(m=>{if(!m.isMesh)return;const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);t+=n;d+=Array.isArray(m.material)?g.groups.length:1;
const P=g.attributes.position,I=g.index,N=g.attributes.normal;let nan=0,ters=0,c=I?I.count:P.count;const a=new THREE.Vector3(),b=a.clone(),e=a.clone(),q=a.clone();for(let i=0;i<P.count*3;i++)if(!isFinite(P.array[i])||!isFinite(N.array[i]))nan++;
for(let i=0;i<c;i+=3){const x=j=>I?I.getX(i+j):i+j;a.fromBufferAttribute(P,x(0));b.fromBufferAttribute(P,x(1)).sub(a);e.fromBufferAttribute(P,x(2)).sub(a);b.cross(e);let s=0;for(let j=0;j<3;j++)s+=b.dot(q.fromBufferAttribute(N,x(j)));if(s<0)ters++}
if(nan||ters>c/3*.01)k.push(id+' nan='+nan+' ters='+ters+'/'+(c/3))});o[id]=[Math.round(t),d];T+=t;D+=d}return {toplam:[Math.round(T),D],parca:o,sorun:k}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
    for k in (sys.argv[1:] or ['Piyano','Mekanizma']):
        pg=b.new_page(viewport={"width":400,"height":400}); pg.on("pageerror",lambda e:print("HATA",e)); pg.goto(f"http://localhost:5190/_lab/piyano-model.html?k={k}"); pg.wait_for_function("window.hazir",timeout=40000)
        r=pg.evaluate(JS); print(k,'toplam',r['toplam']); [print('  ',i,*v) for i,v in r['parca'].items()]; [print('  SORUN',s) for s in r['sorun']]; pg.close()
    b.close()
