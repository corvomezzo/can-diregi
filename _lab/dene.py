# Etkileşim denemesi: python _lab/dene.py [grup]  (grup: ses, parca, yol, oyun, gezinme)
import sys,os,glob,json
from playwright.sync_api import sync_playwright
ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]; G=sys.argv[1]; HATA=[]
def ok(ad,k,ek=''): print(('TAMAM ' if k else 'KALDI ')+ad,str(ek)[:300]); 
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist","--mute-audio"]); cx=b.new_context(viewport={"width":1440,"height":900}); cx.route_web_socket('**/*',lambda ws:None); pg=cx.new_page()
    pg.on("pageerror",lambda e:HATA.append(str(e)[:300])); pg.on("console",lambda m:HATA.append(m.text[:300]) if m.type in('error','warning') else None)
    pg.goto(os.environ.get('U','http://localhost:5190/')); pg.wait_for_function("window.CD&&CD.hazir",timeout=50000); L=sys.argv[2].split(',') if len(sys.argv)>2 else ['keman','viyola','cello','kontrbas','gitar','piyano','flut','trompet']
    def git(i): pg.evaluate("h=>location.hash=h",i); pg.wait_for_function("i=>CD.mod==='atolye'&&CD.atolye.id===i",arg=i,timeout=8000)
    if G=='ses':
        pg.mouse.click(700,600); pg.evaluate("()=>{const c=CD.ses.baslat(),a=CD.an=c.createAnalyser();a.fftSize=4096;CD.ses.cikis.connect(a);CD.rms=()=>{const f=new Float32Array(4096);a.getFloatTimeDomainData(f);return Math.sqrt(f.reduce((s,x)=>s+x*x,0)/4096)}}")
        if pg.evaluate("location.hash"): pg.evaluate("location.hash=''"); pg.wait_for_timeout(300)
        for i in L:
            pg.evaluate("i=>{const e=document.querySelector('#s-'+i);scrollTo(0,e.offsetTop+(e.offsetHeight-innerHeight)*.12)}",i); pg.wait_for_timeout(900); d=pg.locator(f"[data-dinle={i}]"); d.click(); r=[]
            for _ in range(9): pg.wait_for_timeout(330); r.append(pg.evaluate("[CD.rms(),CD.serit.isik.size]"))
            t=d.inner_text(); d.click(); pg.wait_for_timeout(450); ok('dinle '+i,max(x[0] for x in r)>.008 and max(x[1] for x in r)>0 and t=='Durdur' and pg.evaluate("!CD.ses.calan"),[round(x[0],3) for x in r]+[t,'sonra',d.inner_text(),round(pg.evaluate("CD.rms()"),4)])
        x=pg.locator('#tuslar').bounding_box(); pg.mouse.click(x['x']+x['width']*.55,x['y']+38); pg.wait_for_timeout(300); ok('serit',pg.evaluate("CD.serit.isik.size>0||CD.rms()>.003"),pg.evaluate("[...CD.serit.isik.keys()]"))
    if G=='parca':
        for i in L:
            git(i); pg.wait_for_timeout(500); N=pg.evaluate("CD.atolye.liste"); kotu=[]
            for q in N:
                pg.evaluate("q=>CD.atolye.secim(q)",q); pg.wait_for_timeout(int(os.environ.get("PB","620"))); r=pg.evaluate("q=>{const a=CD.atolye,k=a.og.c.kutu(q),[x,y]=CD.motor.ekran(a.og,q),v=a.og.dis,p=k.merkez.clone();const u=(CD.motor.vh/a.P.b);return [Math.round(x),Math.round(y),Math.round(k.yari*2),Math.round(a.P.b),document.querySelector('#kart').getBoundingClientRect().top|0]}",q)
                if not(120<r[0]<1320 and 20<r[1]<850) or r[4]<330: kotu.append((q,r))
            eks=pg.evaluate("()=>{const v=CD.atolye.v.parcalar,l=CD.atolye.liste;return Object.keys(v).filter(x=>!l.includes(x))}"); ok(f'parca {i} {len(N)}',not kotu and not eks,(kotu,'modelde olmayan metin',eks))
    if G=='yol':
        for i in L:
            git(i); pg.wait_for_timeout(300); pg.click('#t-yol'); n=0
            while pg.evaluate("CD.atolye.mod")=='yol' and n<12: pg.wait_for_timeout(260); n+=1; pg.click('#kart [data-a="1"]')
            ok('yol '+i,n==pg.evaluate("CD.atolye.v.yol.length"),n)
    if G=='oyun':
        for i in L:
            git(i); pg.wait_for_timeout(1500); pg.click('#t-oyun'); pg.wait_for_timeout(200)
            for k in range(6): pg.evaluate("k=>{const a=CD.atolye;k%2?a.tahmin(a.soru[a.no]):(a.tahmin('yok'),a.tahmin(a.liste.find(x=>x!==a.soru[a.no])),a.tahmin(a.soru[a.no]))}",k); pg.wait_for_timeout(60); pg.click('#o-ileri'); pg.wait_for_timeout(60)
            ok('oyun '+i,'6 soruda 3 doğru' in pg.inner_text('#kart'),pg.inner_text('#kart h3')); pg.click('#o-cik')
    if G=='gezinme':
        pg.evaluate("()=>{const e=document.querySelector('#s-cello');scrollTo(0,e.offsetTop+100)}"); pg.wait_for_timeout(700); y=pg.evaluate("scrollY"); pg.click('[data-ac=cello]'); pg.wait_for_timeout(1200); ok('sahneden anatomiye',pg.evaluate("CD.mod==='atolye'&&CD.atolye.id==='cello'")); pg.click('#a-gec [data-g="1"]'); pg.wait_for_timeout(700); ok('sonraki',pg.evaluate("CD.atolye.id")=='kontrbas'); pg.click('#a-geri'); pg.wait_for_timeout(900); ok('geri',pg.evaluate("CD.mod==='akis'"),(y,pg.evaluate("scrollY"),pg.evaluate("location.href")))
        git('keman'); pg.wait_for_timeout(2500); t=pg.evaluate("()=>{const m=CD.motor,o=CD.atolye.og,[a,b]=o.c.telUc[1];const p=a.map((v,i)=>v+(b[i]-v)*.45);const g=o.c.parcalar.get('teller').grup.position;return m._px(o,p,g)}"); S="()=>{CD.kay=[];const o=CD.atolye.f.nota;CD.atolye.f.nota=(...a)=>{CD.kay.push(a);o(...a)}}"; pg.evaluate(S); pg.mouse.click(*t); pg.wait_for_timeout(300); ok('tel tiklama',len(pg.evaluate("CD.kay"))>0,pg.evaluate("CD.kay"))
        t=pg.evaluate("CD.motor.ekran(CD.atolye.og,'on-kapak')"); pg.mouse.click(t[0],t[1]); pg.wait_for_timeout(300); ok('parca tiklama',pg.evaluate("CD.atolye.sec")=='on-kapak',pg.evaluate("CD.atolye.sec")); pg.keyboard.press('Escape'); y0=pg.evaluate("CD.atolye.yon[0]"); pg.mouse.move(720,300); pg.mouse.down(); pg.mouse.move(900,330,steps=6); pg.mouse.up(); pg.wait_for_timeout(400); ok('cevirme',abs(pg.evaluate("CD.atolye.yon[0]")-y0)>20); pg.mouse.wheel(0,-500); pg.wait_for_timeout(300); ok('yaklasma',pg.evaluate("CD.atolye.yak")>1.5,pg.evaluate("CD.atolye.yak"))
        git('piyano'); pg.wait_for_timeout(2500); pg.evaluate("CD.kay=[]"); t=pg.evaluate("CD.motor.ekran(CD.atolye.og,'klavye')"); [pg.mouse.click(t[0]+dx,t[1]+dy) or pg.wait_for_timeout(150) for dx,dy in ((0,0),(-60,-14),(50,16))]; ok('piyano tusu',len(pg.evaluate("CD.kay"))>=2,(t,pg.evaluate("CD.kay"),pg.evaluate("CD.atolye.sec")))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(600); print('mod',pg.evaluate("CD.mod"))
    print('bellek',pg.evaluate("(()=>{const i=CD.motor.r.info;return {mb:Math.round(performance.memory.usedJSHeapSize/1e6),geo:i.memory.geometries,doku:i.memory.textures,prog:i.programs.length}})()"))
    print(G,'konsol hatasi:',len(HATA),HATA[:6]); b.close()
