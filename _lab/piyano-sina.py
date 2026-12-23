# işlev sınaması: notaBul 88 tuş, dönüş, hız, sökme, Mekanizma çarpışma sayıları
import os,glob,json
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
P="""()=>{const r={},rc=new THREE.Raycaster(),kok=C.kok;kok.updateMatrixWorld(true);let ok=0,yan=[];
const beyaz=t=>!t.siyah;for(const t of C.tuslar){const x=(t.siyah?t.x:t.x+11.8)*.01,z=(1055-(t.siyah?130:65))*.01;rc.set(new THREE.Vector3(x,12,z),new THREE.Vector3(0,-1,0));const k=rc.intersectObjects([C.parcalar.get('klavye').grup],true)[0],m=C.notaBul(k);if(m===21+t.n)ok++;else yan.push([21+t.n,m])}
r.notaBul=ok;r.yanlis=yan;r.bos=[C.notaBul(null),C.notaBul({object:C._sap,instanceId:3})];
r.siyah=C.tuslar.filter(t=>t.siyah).length;r.beyaz=C.tuslar.filter(beyaz).length;
const al=()=>{const o=[];C.kok.traverse(m=>{if(m.isInstancedMesh)o.push(...m.instanceMatrix.array)});return o},a=al();
for(let m=21;m<=108;m++)C.cal({midi:m,sure:1});let t0=performance.now(),n=0,mx=0;for(let i=0;i<120;i++){const q=performance.now();C.guncelle(i/60,1/60);mx=Math.max(mx,performance.now()-q);n++}
r.kare88_ms=(performance.now()-t0)/n;r.enUzun_ms=mx;const b=al();let f=0;for(let i=0;i<a.length;i++)f=Math.max(f,Math.abs(a[i]-b[i]));r.donusFarki=f;r.etkin=C._etkin.size;
// aynı notaya art arda basış
C.cal({midi:60,sure:.5});for(let i=0;i<10;i++)C.guncelle(i/60,1/60);C.cal({midi:60,sure:.3});let ds=[];for(let i=0;i<14;i++){C.guncelle(i/60,1/60);ds.push(+C._hal[39].d.toFixed(1))}r.tekrar=ds;for(let i=0;i<600;i++)C.guncelle(i/60,1/60);r.telSifir=C.uTel.uG.value.every(v=>v===0);
r.midiYok=[C.cal({midi:20}),C.cal({midi:109})];
let g=0;t0=performance.now();for(let i=0;i<1000;i++)C.guncelle(i/60,1/60);r.bosKare_us=(performance.now()-t0);
r.boy=C.tuslar.slice(0,1).map(t=>t.x);return r}"""
M="""()=>{const o=[];let onc=null,atla=0;for(let i=0;i<=40;i++){const k=C.bas(i/40);if(onc)atla=Math.max(atla,Math.abs(k.th-onc.th));onc={...k};if(i%4===0||i===22)o.push([i/40,(k.tk*240).toFixed(1),k.tw.toFixed(3),k.psi.toFixed(3),k.tr.toFixed(3),k.th.toFixed(3),k.kaldir.toFixed(2)].join(' '))}
C.cal({sure:.5});let s=0;for(let i=0;i<150;i++){C.guncelle(i/60,1/60);s=Math.max(s,C.uTel.uG.value[0])}return {satir:o,telEnCok:s,bitti:!C._oyn,son:C._k}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])
    for k,j in (('Piyano',P),('Mekanizma',M)):
        pg=b.new_page(viewport={"width":400,"height":400}); pg.on("pageerror",lambda e:print("HATA",e)); pg.goto(f"http://localhost:5190/_lab/piyano-model.html?k={k}"); pg.wait_for_function("window.hazir",timeout=40000)
        r=pg.evaluate(j); print(k); [print('  ',a,v) if a!='satir' else [print('   ',x) for x in v] for a,v in r.items()]; pg.close()
    b.close()
