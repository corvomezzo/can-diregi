# Siteyi gezer: python _lab/site.py onek "y=0" "s=keman:0.5" "a=keman" "a=keman;js=..." ; W,H,M(mobil) ortam değişkenleri
import sys,os,glob,time
from playwright.sync_api import sync_playwright
W,H=int(os.environ.get('W',1440)),int(os.environ.get('H',900)); M=os.environ.get('M'); U=os.environ.get('U','http://localhost:5190/'); ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]; BE=int(os.environ.get('BE',1400))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"]); cx=b.new_context(viewport={"width":W,"height":H},device_scale_factor=2 if M else 1,has_touch=bool(M),is_mobile=bool(M)); cx.route_web_socket('**/*', lambda ws: None); pg=cx.new_page(); fs=[]
    pg.on("console",lambda m:print("K:",m.text.encode('ascii','replace').decode()[:220]) if 'vite' not in m.text and 'atlandi' not in m.text and 'isci' not in m.text else None); pg.on("pageerror",lambda e:print("HATA",str(e).encode('ascii','replace').decode()[:900]))
    t=time.time(); pg.goto(U); pg.wait_for_function("window.CD&&CD.motor.oge.get('keman')?.hazir",timeout=30000); print('keman hazir',round(time.time()-t,1)); 
    if os.environ.get('HEP','1')=='1':
        try: pg.wait_for_function("CD.hazir",timeout=45000)
        except Exception: print('dizi kurulmadi', pg.evaluate("[...CD.motor.oge.values()].map(o=>o.id+':'+o.hazir).join()"))
        print('hepsi hazir',round(time.time()-t,1), pg.evaluate("[...CD.motor.oge.values()].map(o=>o.id+' '+Math.round(o.ms)).join(', ')"))
    for i,q in enumerate(sys.argv[2:]):
        d=dict(x.split('=',1) for x in q.split(';;')); 
        if 'a' in d: pg.evaluate("h=>location.hash=h",d['a'])
        else: pg.evaluate("()=>{if(location.hash)location.hash=''}")
        if 's' in d: n,v=d['s'].split(':'); pg.evaluate("([n,v])=>{const e=document.querySelector('#s-'+n)||document.querySelector('#'+n);scrollTo(0,e.offsetTop+(e.offsetHeight-innerHeight)*v)}",[n,float(v)])
        if 'y' in d: pg.evaluate("y=>scrollTo(0,y<0?1e9:y)",float(d['y']))
        pg.wait_for_timeout(BE)
        if 'js' in d: r=pg.evaluate(d['js']); print(i,r) if r is not None else None; pg.wait_for_timeout(int(d.get('w',900)))
        o=f"{sys.argv[1]}-{i}.png"; pg.screenshot(path=o); fs.append(o)
    b.close()
if len(fs)>1:
    from PIL import Image
    im=[Image.open(f) for f in fs]; w,h=im[0].size; k=float(os.environ.get('K',.6)); c=min(len(im),int(os.environ.get('C',3))); r=-(-len(im)//c); S=Image.new('RGB',(int(c*w*k),int(r*h*k)))
    for i,m in enumerate(im): S.paste(m.resize((int(w*k),int(h*k))),(int((i%c)*w*k),int((i//c)*h*k)))
    S.save(sys.argv[1]+'.png')
else: os.replace(fs[0],sys.argv[1]+'.png')
