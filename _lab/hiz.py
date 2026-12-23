import sys,os,glob
from playwright.sync_api import sync_playwright
W,H=int(os.environ.get('W',1440)),int(os.environ.get('H',900)); ex=sorted(glob.glob(os.path.expanduser("~/AppData/Local/ms-playwright/chromium-*/chrome-win*/chrome.exe")))[-1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,headless=os.environ.get('HL','1')=='1',args=["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]); cx=b.new_context(viewport={"width":W,"height":H}); cx.route_web_socket('**/*', lambda ws: None); pg=cx.new_page(); pg.goto(os.environ.get('U','http://localhost:5190/')); pg.wait_for_function("window.CD&&CD.hazir",timeout=40000)
    print(pg.evaluate("(()=>{const g=CD.motor.r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()"))
    for h in sys.argv[1:]:
        if h.startswith('a='): pg.evaluate("h=>location.hash=h",h[2:])
        else: n,v=h.split(':'); pg.evaluate("([n,v])=>{location.hash='';const e=document.querySelector('#s-'+n);scrollTo(0,e.offsetTop+(e.offsetHeight-innerHeight)*v)}",[n,float(v)])
        pg.wait_for_timeout(900)
        r=pg.evaluate("""async()=>{const m=CD.motor,o=m.ciz.bind(m);let js=0,n=0;m.ciz=d=>{const a=performance.now();o(d);js+=performance.now()-a;n++};const t=performance.now();let k=0,mx=0,son=t;await new Promise(ok=>{const f=()=>{const s=performance.now();mx=Math.max(mx,s-son);son=s;k++;s-t>2500?ok():requestAnimationFrame(f)};requestAnimationFrame(f)});delete m.ciz;const i=m.r.info.render;const g=m.r.getContext();const px=new Uint8Array(4);const a=performance.now();for(let q=0;q<5;q++){m.ciz(.016);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)}return {fps:Math.round(k/2.5),enUzun:Math.round(mx),jsMs:+(js/n).toFixed(1),gpuliMs:+((performance.now()-a)/5).toFixed(1),cizim:i.calls,ucgen:i.triangles,dpr:m.dpr}}""")
        print(h,r)
    b.close()
